const express = require('express');
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/roles');
const { calculateInvoiceTotals, determinePaymentStatus, generateInvoiceNumber } = require('../utils/invoice');

const router = express.Router();

// Helper: Get full job details with costs and stock
async function getJobForInvoice(jobId) {
  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .select(`
      *,
      clients:client_id (name, phone, address),
      vehicles:vehicle_id (plate_number, brand, model, color, manufacture_year, mileage)
    `)
    .eq('id', jobId)
    .single();

  if (jobError || !job) {
    return { error: 'Job not found' };
  }

  // Get job costs
  const { data: costs } = await supabase
    .from('job_costs')
    .select('*')
    .eq('job_id', jobId)
    .single();

  // Get job stock with item names (includes accountant override columns if present)
  const { data: stock } = await supabase
    .from('job_stock')
    .select(`
      *,
      stock_items:stock_item_id (name)
    `)
    .eq('job_id', jobId);

  // Map stock items with names
  const stockWithNames = (stock || []).map(item => ({
    ...item,
    item_name: item.stock_items?.name || item.item_name || 'Unknown Item',
  }));

  return {
    ...job,
    client_name: job.clients?.name,
    client_phone: job.clients?.phone,
    client_address: job.clients?.address,
    plate_number: job.vehicles?.plate_number,
    brand: job.vehicles?.brand,
    model: job.vehicles?.model,
    color: job.vehicles?.color,
    manufacture_year: job.vehicles?.manufacture_year,
    mileage: job.vehicles?.mileage,
    costs: costs || {
      labour_hours: 0,
      labour_hourly_rate: 0,
      outside_costs: 0,
      various_costs: 0,
    },
    stock: stockWithNames || [],
  };
}

// PATCH /jobs/:jobId/costs - Update job costs (Manager primary, Accountant can edit)
router.patch('/jobs/:jobId/costs', requireAuth, requireRole(ROLES.MANAGER, ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    // Check job status - must be before INVOICED
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('status')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (['INVOICED', 'PARTIALLY_PAID', 'PAID'].includes(job.status)) {
      return res.status(400).json({ error: 'Job costs cannot be edited after invoicing' });
    }

    const { labourCalculationMode, labourHours, labourHourlyRate, labourFixedAmount, outsideCosts, outsideCostDescription } = req.body;

    // Handle labour calculation mode (hourly vs fixed)
    let labourHoursNum = 0;
    let labourHourlyRateNum = 0;

    if (labourCalculationMode === 'fixed') {
      // Fixed rate: store amount as rate, hours = 1
      const fixedAmount = parseFloat(labourFixedAmount) || 0;
      if (fixedAmount < 0) {
        return res.status(400).json({ error: 'Fixed labor amount must be >= 0' });
      }
      labourHoursNum = 1;
      labourHourlyRateNum = fixedAmount;
    } else {
      // Hourly rate: use hours × rate
      labourHoursNum = parseFloat(labourHours) || 0;
      labourHourlyRateNum = parseFloat(labourHourlyRate) || 0;
      if (labourHoursNum < 0 || labourHourlyRateNum < 0) {
        return res.status(400).json({ error: 'Labor hours and hourly rate must be >= 0' });
      }
    }

    const outsideCostsNum = parseFloat(outsideCosts) || 0;

    if (outsideCostsNum < 0) {
      return res.status(400).json({ error: 'Outside costs must be >= 0' });
    }

    // Upsert job costs (various_costs removed, outside_cost_description added)
    const { data: costs, error: costsError } = await supabase
      .from('job_costs')
      .upsert({
        job_id: jobId,
        labour_hours: labourHoursNum,
        labour_hourly_rate: labourHourlyRateNum,
        outside_costs: outsideCostsNum,
        outside_cost_description: outsideCostDescription?.trim() || null,
      }, {
        onConflict: 'job_id',
      })
      .select()
      .single();

    if (costsError) {
      return res.status(400).json({ error: costsError.message });
    }

    res.json(costs);
  } catch (err) {
    console.error('Update costs error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /jobs/:jobId/stock-pricing - Update Accountant price overrides for issued items
router.patch('/jobs/:jobId/stock-pricing', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const { lines } = req.body || {};
    if (!Array.isArray(lines) || lines.length === 0) {
      return res.status(400).json({ error: 'lines array is required' });
    }

    // Check job status - must be before INVOICED
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('status')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (['INVOICED', 'PARTIALLY_PAID', 'PAID'].includes(job.status)) {
      return res.status(400).json({ error: 'Pricing overrides cannot be edited after invoicing' });
    }

    const updatedLines = [];

    for (const line of lines) {
      const jobStockId = parseInt(line.jobStockId, 10);
      if (isNaN(jobStockId)) {
        return res.status(400).json({ error: 'Invalid jobStockId in lines' });
      }

      const hasOverride = line.accountantUnitPrice !== null && line.accountantUnitPrice !== undefined;
      const accountantUnitPriceNum = hasOverride ? parseFloat(line.accountantUnitPrice) : null;

      if (hasOverride && isNaN(accountantUnitPriceNum)) {
        return res.status(400).json({ error: 'accountantUnitPrice must be a valid number or null' });
      }
      if (hasOverride && accountantUnitPriceNum < 0) {
        return res.status(400).json({ error: 'accountantUnitPrice must be >= 0' });
      }

      const { data: stockLine, error: stockError } = await supabase
        .from('job_stock')
        .select('*')
        .eq('id', jobStockId)
        .eq('job_id', jobId)
        .single();

      if (stockError || !stockLine) {
        return res.status(404).json({ error: `Issued item ${jobStockId} not found for this job` });
      }

      const quantity = parseInt(stockLine.quantity, 10) || 0;
      const accountantLineTotal =
        hasOverride && quantity > 0
          ? parseFloat((accountantUnitPriceNum * quantity).toFixed(2))
          : null;

      const { data: updated, error: updateError } = await supabase
        .from('job_stock')
        .update({
          accountant_unit_price: accountantUnitPriceNum,
          accountant_line_total: accountantLineTotal,
        })
        .eq('id', jobStockId)
        .select('*')
        .single();

      if (updateError) {
        return res.status(400).json({ error: updateError.message });
      }

      updatedLines.push(updated);
    }

    res.json({ lines: updatedLines });
  } catch (err) {
    console.error('Update stock pricing error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /jobs/:jobId/invoice - Generate invoice (Real from issued items, or Estimated from quotation)
router.post('/jobs/:jobId/invoice', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const invoiceType = (req.body?.invoiceType || req.body?.invoice_type || 'REAL').toUpperCase();
    if (!['REAL', 'ESTIMATE'].includes(invoiceType)) {
      return res.status(400).json({ error: 'invoiceType must be REAL or ESTIMATE' });
    }

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:POST/jobs/:jobId/invoice:entry',message:'Generate invoice request',data:{jobId,invoiceType},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'INV-ENTRY'})}).catch(()=>{});
    // #endregion

    // Check if invoice of this type already exists
    const { data: existingOfType } = await supabase
      .from('invoices')
      .select('id')
      .eq('job_id', jobId)
      .eq('invoice_type', invoiceType)
      .single();

    if (existingOfType) {
      return res.status(400).json({ error: `${invoiceType === 'ESTIMATE' ? 'Estimated' : 'Real'} invoice already exists for this job` });
    }

    // Get job details
    const jobData = await getJobForInvoice(jobId);
    if (jobData.error) {
      return res.status(404).json({ error: jobData.error });
    }

    // Check job status
    if (jobData.status !== 'STOCK_CONFIRMED') {
      return res.status(400).json({ 
        error: `Cannot generate invoice: Job status is '${jobData.status}'. Status must be 'STOCK_CONFIRMED'. Please ensure the Storekeeper has marked the job as DONE.` 
      });
    }

    let subtotal = 0;

    if (invoiceType === 'ESTIMATE') {
      // Use quotation data for Estimated invoice
      const { data: quotation, error: qErr } = await supabase
        .from('quotations')
        .select('subtotal, labour_total, external_total, vat_amount, grand_total')
        .eq('job_id', jobId)
        .single();
      if (qErr || !quotation) {
        return res.status(400).json({ 
          error: 'Cannot generate Estimated invoice: No quotation found for this job. The Manager must create and save a quotation before an estimated invoice can be generated.' 
        });
      }
      subtotal = parseFloat(quotation.subtotal || 0) + parseFloat(quotation.labour_total || 0) + parseFloat(quotation.external_total || 0);
    } else {
      // Real invoice: use issued items + costs
      (jobData.stock || []).forEach(item => {
        const quantity = parseInt(item.quantity, 10) || 0;
        const baseUnitPrice = parseFloat(item.unit_price) || 0;
        const overrideUnitPrice =
          item.accountant_unit_price !== null && item.accountant_unit_price !== undefined
            ? parseFloat(item.accountant_unit_price)
            : null;
        const effectiveUnitPrice = overrideUnitPrice !== null ? overrideUnitPrice : baseUnitPrice;
        const overrideLineTotal =
          item.accountant_line_total !== null && item.accountant_line_total !== undefined
            ? parseFloat(item.accountant_line_total)
            : null;
        const lineTotal =
          overrideLineTotal !== null ? overrideLineTotal : effectiveUnitPrice * quantity;
        subtotal += lineTotal;
      });
      const labourTotal = parseFloat(jobData.costs.labour_hours || 0) * parseFloat(jobData.costs.labour_hourly_rate || 0);
      subtotal += labourTotal + parseFloat(jobData.costs.outside_costs || 0) + parseFloat(jobData.costs.various_costs || 0);
    }

    const totals = calculateInvoiceTotals(subtotal);

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:POST/jobs/:jobId/invoice:totals',message:'Calculated invoice totals',data:{jobId,invoiceType,subtotal,totals},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'INV-TOTALS'})}).catch(()=>{});
    // #endregion

    // Generate invoice number (get next sequence)
    const { data: lastInvoice } = await supabase
      .from('invoices')
      .select('invoice_number')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    let sequence = 1;
    if (lastInvoice) {
      const match = lastInvoice.invoice_number.match(/INV-\d{4}-\d{2}-(\d{4})/);
      if (match) {
        sequence = parseInt(match[1], 10) + 1;
      }
    }
    const invoiceNumber = generateInvoiceNumber(sequence);
    const invoiceDate = new Date().toISOString().split('T')[0];
    const insertPayload = {
      invoice_number: invoiceNumber,
      job_id: jobId,
      invoice_date: invoiceDate,
      subtotal: totals.subtotal,
      vat_rate: totals.vatRate,
      vat_amount: totals.vatAmount,
      grand_total: totals.grandTotal,
      amount_paid: 0,
      balance_due: totals.grandTotal,
      payment_status: 'UNPAID',
      confirmed_at: new Date().toISOString(),
      invoice_type: invoiceType,
    };

    // Insert invoice without active_for_payment so creation never fails when column is missing.
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .insert(insertPayload)
      .select()
      .single();

    if (invoiceError) {
      console.error('Invoice creation database error:', invoiceError);
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:POST/jobs/:jobId/invoice:db-error',message:'Invoice creation database error',data:{jobId,invoiceType,error:invoiceError.message},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'INV-DB'})}).catch(()=>{});
      // #endregion
      return res.status(400).json({
        error: `Failed to create invoice: ${invoiceError.message}. Run migrations/invoice_selection.sql in Supabase SQL Editor if the error mentions active_for_payment.`,
      });
    }

    // Mark this invoice active for payment only if the column exists (no-op if column missing)
    const unsetOthers = await supabase.from('invoices').update({ active_for_payment: false }).eq('job_id', jobId);
    if (!unsetOthers.error || unsetOthers.error.code !== 'PGRST204') {
      await supabase.from('invoices').update({ active_for_payment: true }).eq('id', invoice.id);
    }

    // Update job status to INVOICED
    const { data: jobUpdateData, error: jobUpdateError } = await supabase
      .from('jobs')
      .update({ status: 'INVOICED' })
      .eq('id', jobId)
      .select('id, status')
      .single();

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:238',message:'Invoice created, job status sync',data:{jobId,invoiceId:invoice.id,invoicePaymentStatus:'UNPAID',jobStatusUpdateSuccess:!jobUpdateError,jobStatusUpdateError:jobUpdateError?.message,newJobStatus:jobUpdateData?.status},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion

    if (jobUpdateError) {
      console.error(`CRITICAL: Failed to sync job status to INVOICED for job ${jobId} after invoice creation:`, jobUpdateError);
    }

    res.status(201).json(invoice);
  } catch (err) {
    console.error('Generate invoice error:', err);
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:POST/jobs/:jobId/invoice:catch',message:'Generate invoice unhandled error',data:{errorMessage:err.message,stack:err.stack?.split('\n').slice(0,3).join('\n')},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'INV-CATCH'})}).catch(()=>{});
    // #endregion
    res.status(500).json({ 
      error: `Failed to generate invoice: ${err.message || 'Internal server error'}. Please contact support if this persists.` 
    });
  }
});

// GET /invoices - List invoices
router.get('/invoices', requireAuth, async (req, res) => {
  try {
    let query = supabase
      .from('invoices')
      .select(`
        *,
        jobs:job_id (
          status,
          clients:client_id (name, phone, address),
          vehicles:vehicle_id (plate_number)
        )
      `)
      .order('created_at', { ascending: false });

    if (req.query.jobId) {
      query = query.eq('job_id', parseInt(req.query.jobId, 10));
    }

    const { data: invoices, error } = await query;

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Project fields based on role (include invoice_type and active_for_payment for selection)
    const projected = invoices.map(inv => {
      const base = {
        id: inv.id,
        invoice_number: inv.invoice_number,
        invoice_date: inv.invoice_date,
        payment_status: inv.payment_status,
        job_id: inv.job_id,
        client_name: inv.jobs?.clients?.name,
        client_phone: inv.jobs?.clients?.phone ?? null,
        client_address: inv.jobs?.clients?.address ?? null,
        plate_number: inv.jobs?.vehicles?.plate_number,
        invoice_type: inv.invoice_type || 'REAL',
        active_for_payment: inv.active_for_payment !== false,
      };

      if (req.session.role === 'ACCOUNTANT') {
        base.subtotal = inv.subtotal;
        base.vat_amount = inv.vat_amount;
        base.grand_total = inv.grand_total;
        base.amount_paid = inv.amount_paid;
        base.balance_due = inv.balance_due;
      }

      return base;
    });

    res.json(projected);
  } catch (err) {
    console.error('List invoices error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /invoices/:invoiceId - Get invoice detail
router.get('/invoices/:invoiceId', requireAuth, async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.invoiceId, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }

    const { data: invoice, error } = await supabase
      .from('invoices')
      .select(`
        *,
        jobs:job_id (
          *,
          clients:client_id (*),
          vehicles:vehicle_id (*)
        )
      `)
      .eq('id', invoiceId)
      .single();

    if (error || !invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Get job stock and costs
    const jobData = await getJobForInvoice(invoice.job_id);

    const response = {
      invoice,
      job: jobData,
    };

    // Hide prices for non-accountants
    if (req.session.role !== 'ACCOUNTANT') {
      delete response.invoice.subtotal;
      delete response.invoice.vat_amount;
      delete response.invoice.grand_total;
      delete response.invoice.amount_paid;
      delete response.invoice.balance_due;
    }

    res.json(response);
  } catch (err) {
    console.error('Get invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /invoices/:invoiceId/payment - Update payment
router.patch('/invoices/:invoiceId/payment', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.invoiceId, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }

    const { data: invoice, error: fetchError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoiceId)
      .single();

    if (fetchError || !invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const { amountPaid } = req.body;
    let amountPaidNum = parseFloat(amountPaid) || 0;

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:376',message:'Payment update request',data:{invoiceId,invoiceJobId:invoice.job_id,currentAmountPaid:invoice.amount_paid,requestedAmountPaid:amountPaidNum,currentPaymentStatus:invoice.payment_status},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
    // #endregion

    if (amountPaidNum < 0) {
      return res.status(400).json({ error: 'Amount paid must be >= 0' });
    }
    // Cap to grand_total: amount paid cannot exceed the invoice total
    amountPaidNum = Math.min(amountPaidNum, invoice.grand_total);
    // Do not allow decreasing payment; status changes are forward-only and must stay aligned
    if (amountPaidNum < invoice.amount_paid) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:385',message:'BLOCKED: Payment decrease attempt',data:{invoiceId,invoiceJobId:invoice.job_id,currentAmountPaid:invoice.amount_paid,requestedAmountPaid:amountPaidNum},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      return res.status(400).json({ error: 'Amount paid cannot be decreased; payment can only be increased.' });
    }

    const balanceDue = invoice.grand_total - amountPaidNum;
    const paymentStatus = determinePaymentStatus(amountPaidNum, invoice.grand_total);

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:390',message:'Calculated payment status',data:{invoiceId,invoiceJobId:invoice.job_id,amountPaidNum,balanceDue,paymentStatus},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
    // #endregion

    // Update invoice (only payment fields)
    const { data: updated, error: updateError } = await supabase
      .from('invoices')
      .update({
        amount_paid: amountPaidNum,
        balance_due: balanceDue >= 0 ? balanceDue : 0,
        payment_status: paymentStatus,
      })
      .eq('id', invoiceId)
      .select()
      .single();

    if (updateError) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:404',message:'Invoice update failed',data:{invoiceId,invoiceJobId:invoice.job_id,error:updateError.message},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      return res.status(400).json({ error: updateError.message });
    }

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:408',message:'Invoice updated successfully, syncing job status',data:{invoiceId,invoiceJobId:invoice.job_id,paymentStatus,updatedAmountPaid:updated.amount_paid},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
    // #endregion

    // Only sync job status when this is the active invoice for the job
    let jobStatusUpdateResult = null;
    const isActive = invoice.active_for_payment !== false;
    if (isActive && paymentStatus === 'PAID') {
      const { data: jobUpdateData, error: jobUpdateError } = await supabase
        .from('jobs')
        .update({ status: 'PAID' })
        .eq('id', invoice.job_id)
        .select('id, status')
        .single();
      jobStatusUpdateResult = { success: !jobUpdateError, error: jobUpdateError?.message, data: jobUpdateData };
    } else if (isActive && paymentStatus === 'PARTIALLY_PAID') {
      const { data: jobUpdateData, error: jobUpdateError } = await supabase
        .from('jobs')
        .update({ status: 'PARTIALLY_PAID' })
        .eq('id', invoice.job_id)
        .select('id, status')
        .single();
      jobStatusUpdateResult = { success: !jobUpdateError, error: jobUpdateError?.message, data: jobUpdateData };
    } else if (isActive && paymentStatus === 'UNPAID') {
      // Ensure job status is INVOICED when payment status is UNPAID
      const { data: jobUpdateData, error: jobUpdateError } = await supabase
        .from('jobs')
        .update({ status: 'INVOICED' })
        .eq('id', invoice.job_id)
        .select('id, status')
        .single();
      jobStatusUpdateResult = { success: !jobUpdateError, error: jobUpdateError?.message, data: jobUpdateData };
    }

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:425',message:'Job status sync result',data:{invoiceId,invoiceJobId:invoice.job_id,paymentStatus,jobStatusUpdateSuccess:jobStatusUpdateResult?.success,jobStatusUpdateError:jobStatusUpdateResult?.error,newJobStatus:jobStatusUpdateResult?.data?.status},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
    // #endregion

    if (jobStatusUpdateResult && !jobStatusUpdateResult.success) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c916a461-fee9-4192-a796-b322fb0fed24',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'accountant.js:428',message:'CRITICAL: Job status sync failed after invoice update',data:{invoiceId,invoiceJobId:invoice.job_id,paymentStatus,jobStatusUpdateError:jobStatusUpdateResult.error},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      console.error(`CRITICAL: Failed to sync job status for job ${invoice.job_id} after payment update:`, jobStatusUpdateResult.error);
    }

    res.json(updated);
  } catch (err) {
    console.error('Update payment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /invoices/:invoiceId/select-for-payment - Set this invoice as active for payment (only one per job)
router.patch('/invoices/:invoiceId/select-for-payment', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.invoiceId, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }

    const { data: invoice, error: fetchError } = await supabase
      .from('invoices')
      .select('id, job_id, active_for_payment, amount_paid, grand_total, payment_status')
      .eq('id', invoiceId)
      .single();

    if (fetchError || !invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Unset active on other invoices for this job
    await supabase
      .from('invoices')
      .update({ active_for_payment: false })
      .eq('job_id', invoice.job_id);

    // Set this invoice as active
    const { data: updated, error: updateError } = await supabase
      .from('invoices')
      .update({ active_for_payment: true })
      .eq('id', invoiceId)
      .select()
      .single();

    if (updateError) {
      return res.status(400).json({ error: updateError.message });
    }

    // Sync job payment status from the newly-active invoice.
    // IMPORTANT: We do not allow moving job status backward (locked workflow).
    const derivedPaymentStatus = determinePaymentStatus(updated.amount_paid || 0, updated.grand_total || 0);
    const targetJobStatus =
      derivedPaymentStatus === 'PAID'
        ? 'PAID'
        : derivedPaymentStatus === 'PARTIALLY_PAID'
        ? 'PARTIALLY_PAID'
        : 'INVOICED';

    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('id, status')
      .eq('id', updated.job_id)
      .single();

    if (jobError || !job) {
      return res.status(404).json({ error: 'Job not found for invoice' });
    }

    const statusOrder = {
      OPEN: 1,
      INSPECTED: 2,
      AWAITING_STOCK: 3,
      STOCK_CONFIRMED: 4,
      INVOICED: 5,
      PARTIALLY_PAID: 6,
      PAID: 7,
    };

    const currentRank = statusOrder[job.status] || 0;
    const targetRank = statusOrder[targetJobStatus] || 0;
    if (targetRank < currentRank) {
      return res.status(400).json({
        error: `Cannot select this invoice for payment because it would move job status backward (${job.status} → ${targetJobStatus}). Locked workflow prevents reopening.`,
      });
    }

    if (targetJobStatus !== job.status) {
      await supabase
        .from('jobs')
        .update({ status: targetJobStatus })
        .eq('id', updated.job_id);
    }

    res.json(updated);
  } catch (err) {
    console.error('Select for payment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /jobs/:jobId/details - Get full job details with stock and costs (Manager and Accountant)
router.get('/jobs/:jobId/details', requireAuth, requireRole(ROLES.MANAGER, ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const jobData = await getJobForInvoice(jobId);
    if (jobData.error) {
      return res.status(404).json({ error: jobData.error });
    }

    res.json(jobData);
  } catch (err) {
    console.error('Get job details error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /invoices/:invoiceId/print - Get printable invoice HTML (J.A.C design, A4, grouped by category)
router.get('/invoices/:invoiceId/print', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const invoiceId = parseInt(req.params.invoiceId, 10);
    if (isNaN(invoiceId)) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }

    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoiceId)
      .single();

    if (invoiceError || !invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const jobData = await getJobForInvoice(invoice.job_id);
    if (jobData.error) {
      return res.status(404).json({ error: jobData.error });
    }

    const { data: costs } = await supabase
      .from('job_costs')
      .select('*')
      .eq('job_id', invoice.job_id)
      .single();

    const spareParts = jobData.stock.filter(item => item.source === 'STOCK');
    const outsideItems = jobData.stock.filter(item => item.source === 'OUTSIDE');
    const labourHours = costs?.labour_hours || 0;
    const labourRate = costs?.labour_hourly_rate || 0;
    const labourTotal = labourHours * labourRate;
    const outsideCosts = parseFloat(costs?.outside_costs || 0);
    const variousCosts = parseFloat(costs?.various_costs || 0);

    const partsTotal = spareParts.reduce((sum, i) => sum + Number(i.unit_price || 0) * parseInt(i.quantity || 0, 10), 0);
    const outsideItemsTotal = outsideItems.reduce((sum, i) => sum + Number(i.unit_price || 0) * parseInt(i.quantity || 0, 10), 0);
    const outsideTotal = outsideItemsTotal + outsideCosts;

    const escapeHtml = (s) => (s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const invoiceDate = new Date(invoice.invoice_date);
    const dateStr = invoiceDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const paymentStatus = (invoice.payment_status || 'UNPAID').replace(/_/g, ' ');
    const vehicleLine = [jobData.brand, jobData.model].filter(Boolean).join(' ') || '—';
    const yearStr = jobData.manufacture_year || '—';

    const tableRows = [];
    if (partsTotal > 0) {
      tableRows.push(`<tr><td>Parts &amp; Materials</td><td class="num">1</td><td class="num">${fmt(partsTotal)}</td><td class="num">${fmt(partsTotal)}</td></tr>`);
    }
    if (labourTotal > 0) {
      tableRows.push(`<tr><td>Labor</td><td class="num">1</td><td class="num">${fmt(labourTotal)}</td><td class="num">${fmt(labourTotal)}</td></tr>`);
    }
    if (outsideTotal > 0) {
      tableRows.push(`<tr><td>Outside Services</td><td class="num">1</td><td class="num">${fmt(outsideTotal)}</td><td class="num">${fmt(outsideTotal)}</td></tr>`);
    }
    if (variousCosts > 0) {
      tableRows.push(`<tr><td>Other</td><td class="num">1</td><td class="num">${fmt(variousCosts)}</td><td class="num">${fmt(variousCosts)}</td></tr>`);
    }

    const html = `<!DOCTYPE html>
<!-- INVOICE v2: J.A.C design, A4, grouped by category -->
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice ${escapeHtml(invoice.invoice_number)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 0; color: #1a1a1a; background: #fff; font-size: 14px; line-height: 1.4; }
    .page { max-width: 210mm; margin: 0 auto; padding: 18mm; }
    .inv-header { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
    .inv-header img { max-width: 260px; height: auto; flex-shrink: 0; }
    .inv-title { text-align: center; font-size: 22px; font-weight: bold; text-transform: uppercase; color: #1a1a1a; margin: 0 0 4px 0; }
    .inv-meta { text-align: center; font-size: 12px; color: #555; margin-bottom: 20px; }
    .bill-row { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 16px; }
    .bill-to { flex: 1; }
    .bill-to .name { font-weight: bold; margin-bottom: 4px; }
    .bill-to .line { font-size: 13px; color: #333; }
    .inv-info { text-align: right; }
    .inv-info .line { font-size: 13px; }
    .inv-info .job-id { font-weight: bold; }
    .divider { border-top: 1px solid #ccc; margin: 16px 0; }
    .vehicle-box { background: #f5f5f5; border: 1px solid #e0e0e0; padding: 12px 14px; margin-bottom: 16px; font-size: 13px; }
    .vehicle-box strong { display: block; margin-bottom: 6px; font-size: 12px; text-transform: uppercase; color: #444; }
    .inv-table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 13px; }
    .inv-table th, .inv-table td { padding: 10px 12px; text-align: left; border: 1px solid #ddd; }
    .inv-table th { background: #1e3a5f; color: #fff; font-weight: bold; }
    .inv-table .num { text-align: right; }
    .inv-table tbody tr:nth-child(even) { background: #fafafa; }
    .totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 16px; }
    .totals { width: 280px; }
    .totals tr td { padding: 6px 10px; font-size: 13px; }
    .totals .lab { text-align: right; font-weight: bold; padding-right: 12px; }
    .totals .val { text-align: right; }
    .totals .grand { background: #1e3a5f; color: #fff; font-weight: bold; }
    .totals .grand .lab { color: #fff; }
    .totals .grand .val { color: #fff; }
    .payment-box { background: #e8f4fc; border: 1px solid #b8dff0; padding: 14px 18px; margin-bottom: 16px; display: flex; flex-wrap: wrap; gap: 16px 24px; }
    .payment-box .item { font-size: 14px; }
    .payment-box .item strong { margin-right: 6px; }
    .payment-box .paid { color: #0d6b0d; font-weight: bold; }
    .payment-box .due { color: #c00; font-weight: bold; }
    .notes-sec { margin-bottom: 16px; }
    .notes-sec strong { display: block; margin-bottom: 4px; font-size: 13px; }
    .notes-sec .text { font-size: 13px; color: #444; }
    .bank-row { display: flex; gap: 32px; margin-bottom: 20px; font-size: 13px; }
    .bank-block, .momo-block { flex: 1; }
    .bank-block strong, .momo-block strong { display: block; margin-bottom: 4px; }
    .footer { text-align: center; font-size: 13px; color: #555; }
    .footer .thanks { font-weight: bold; margin-bottom: 4px; }
    .footer .email { color: #1a6b1a; }
    .footer .owner { margin-top: 8px; }
    .no-print { margin-top: 24px; text-align: center; }
    .no-print button { padding: 10px 24px; font-size: 16px; cursor: pointer; background: #1e3a5f; color: #fff; border: none; border-radius: 4px; }
    .no-print button:hover { background: #2a4a7a; }
    @media print { .no-print { display: none !important; } body { padding: 0; } .page { padding: 0; max-width: none; } }
  </style>
</head>
<body>
  <div class="page">
    <header class="inv-header">
      <img src="/logos/logo+text.png" alt="J.A.C Junior Auto Clinique Ltd" />
    </header>
    <h1 class="inv-title">Invoice</h1>
    <p class="inv-meta">TIN: 10732005 | Kigali, Rwanda</p>

    <div class="bill-row">
      <div class="bill-to">
        <div class="name">BILL TO:</div>
        <div class="line">${escapeHtml(jobData.client_name || '—')}</div>
        <div class="line">${escapeHtml(jobData.client_address || '—')}</div>
        <div class="line">${escapeHtml(jobData.client_phone || '—')}</div>
      </div>
      <div class="inv-info">
        <div class="line">Invoice #: ${escapeHtml(invoice.invoice_number)}</div>
        <div class="line">Invoice Date: ${dateStr}</div>
        <div class="line job-id">Job ID: ${invoice.job_id}</div>
      </div>
    </div>

    <div class="divider"></div>

    <div class="vehicle-box">
      <strong>Vehicle Information</strong>
      Plate Number: ${escapeHtml(jobData.plate_number || '—')} &nbsp;&nbsp; Brand/Model: ${escapeHtml(vehicleLine)} &nbsp;&nbsp; Year: ${escapeHtml(String(yearStr))}
    </div>

    <table class="inv-table">
      <thead>
        <tr>
          <th>Description</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price (RWF)</th>
          <th class="num">Amount (RWF)</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows.join('')}
      </tbody>
    </table>

    <div class="totals-wrap">
      <table class="totals">
        <tr><td class="lab">Subtotal</td><td class="val">${fmt(invoice.subtotal)} RWF</td></tr>
        <tr><td class="lab">VAT (${invoice.vat_rate || 18}%)</td><td class="val">${fmt(invoice.vat_amount)} RWF</td></tr>
        <tr class="grand"><td class="lab">Grand Total</td><td class="val">${fmt(invoice.grand_total)} RWF</td></tr>
      </table>
    </div>

    <div class="payment-box">
      <span class="item">Amount Paid: <span class="paid">${fmt(invoice.amount_paid)} RWF</span></span>
      <span class="item">Balance Due: <span class="due">${fmt(invoice.balance_due)} RWF</span></span>
      <span class="item">Payment Status: ${escapeHtml(paymentStatus)}</span>
    </div>

    <div class="notes-sec">
      <strong>NOTES:</strong>
      <div class="text">—</div>
    </div>

    <div class="bank-row">
      <div class="bank-block">
        <strong>Bank Details:</strong>
        Bank of Kigali<br>Account: 0123-456-7289<br>Swift: BKGRAA
      </div>
      <div class="momo-block">
        <strong>Mobile Money:</strong>
        MTN: 0788 XXX XXX<br>Airtel: 0733 XXX XXX
      </div>
    </div>

    <div class="footer">
      <div class="thanks">Thank you for your business!</div>
      <div>For any inquiries, please contact us at <span class="email">info@juniorautoclinic.rw</span></div>
      <div class="owner">Owner: HAKIZIMANA Jean Paul</div>
    </div>

    <div class="no-print">
      <button type="button" onclick="window.print()">Print Invoice</button>
    </div>
  </div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.send(html);
  } catch (err) {
    console.error('Print invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /accountant-edits - Log override
router.post('/accountant-edits', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const { jobId, entityName, entityId, fieldName, oldValue, newValue, reason } = req.body;

    if (!entityName || !entityName.trim() || !fieldName || !fieldName.trim()) {
      return res.status(400).json({ error: 'entityName and fieldName are required' });
    }

    const { data: edit, error } = await supabase
      .from('accountant_edits')
      .insert({
        accountant_user_id: req.session.userId,
        job_id: jobId || null,
        entity_name: entityName.trim(),
        entity_id: entityId || null,
        field_name: fieldName.trim(),
        old_value: oldValue || null,
        new_value: newValue || null,
        reason: reason?.trim() || null,
      })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(201).json(edit);
  } catch (err) {
    console.error('Log accountant edit error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /history - Get history with filters
router.get('/history', requireAuth, async (req, res) => {
  try {
    // Get jobs with all related data
    let query = supabase
      .from('jobs')
      .select(`
        id,
        status,
        created_at,
        updated_at,
        problem_description,
        work_to_be_performed,
        team_name,
        expected_release_date,
        outside_work_description,
        outside_work_price,
        quotation,
        clients:client_id (name, phone, address),
        vehicles:vehicle_id (plate_number, brand, model, color, manufacture_year, mileage),
        job_stock (*),
        job_costs (*),
        invoices (*)
      `)
      .order('created_at', { ascending: false });

    // Filters
    if (req.query.month) {
      // Format: YYYY-MM
      const [year, month] = req.query.month.split('-');
      const startDate = `${year}-${month}-01`;
      const endDate = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];
      query = query.gte('created_at', startDate).lte('created_at', `${endDate}T23:59:59`);
    }

    if (req.query.status) {
      query = query.eq('status', req.query.status);
    }

    if (req.query.plate) {
      // Filter will be done in memory for nested fields
    }

    const { data: jobs, error } = await query;

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Process and filter results
    let results = jobs.map(job => {
      const flat = {
        id: job.id,
        status: job.status,
        created_at: job.created_at,
        updated_at: job.updated_at,
        client_name: job.clients?.name,
        client_phone: job.clients?.phone,
        client_address: job.clients?.address,
        plate_number: job.vehicles?.plate_number,
        brand: job.vehicles?.brand,
        model: job.vehicles?.model,
        color: job.vehicles?.color,
        manufacture_year: job.vehicles?.manufacture_year,
        mileage: job.vehicles?.mileage,
        problem_description: job.problem_description,
        work_to_be_performed: job.work_to_be_performed,
        team_name: job.team_name,
        expected_release_date: job.expected_release_date,
        outside_work_description: job.outside_work_description,
        outside_work_price: req.session.role === 'ACCOUNTANT' ? job.outside_work_price : null,
        quotation: job.quotation,
        stock: job.job_stock || [],
        costs: job.job_costs || null,
        invoice: job.invoices?.[0] || null,
      };

      // Hide prices for non-accountants
      if (req.session.role !== 'ACCOUNTANT' && flat.invoice) {
        delete flat.invoice.subtotal;
        delete flat.invoice.vat_amount;
        delete flat.invoice.grand_total;
        delete flat.invoice.amount_paid;
        delete flat.invoice.balance_due;
      }

      return flat;
    });

    // Filter by plate if provided
    if (req.query.plate) {
      const plateLower = req.query.plate.toLowerCase();
      results = results.filter(job => 
        job.plate_number?.toLowerCase().includes(plateLower)
      );
    }

    // Filter outside items if toggle is off
    if (req.query.excludeOutside === 'true') {
      results = results.map(job => ({
        ...job,
        stock: job.stock.filter(item => item.source !== 'OUTSIDE'),
      }));
    }

    res.json(results);
  } catch (err) {
    console.error('Get history error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /history/export - Export history
router.post('/history/export', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const { format, filters } = req.body; // format: 'excel' | 'pdf'

    if (!['excel', 'pdf'].includes(format)) {
      return res.status(400).json({ error: 'Format must be excel or pdf' });
    }

    // Get history data (same as GET /history but with all columns)
    // For now, return JSON - frontend will handle Excel/PDF generation
    res.json({
      message: 'Export endpoint - frontend will generate file',
      format,
      filters,
      note: 'Use client-side library (e.g., xlsx, jsPDF) to generate files from history data',
    });
  } catch (err) {
    console.error('Export history error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /repair-status-sync - Repair status desync between jobs and invoices
router.post('/repair-status-sync', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const { jobId } = req.body;
    
    if (jobId) {
      // Repair specific job
      const { data: job } = await supabase
        .from('jobs')
        .select('id, status')
        .eq('id', jobId)
        .single();
      
      if (!job) {
        return res.status(404).json({ error: 'Job not found' });
      }

      const { data: invoice } = await supabase
        .from('invoices')
        .select('*')
        .eq('job_id', jobId)
        .single();

      if (!invoice) {
        return res.status(404).json({ error: 'No invoice found for this job' });
      }

      // Determine correct job status from invoice payment status
      let correctJobStatus = 'INVOICED';
      if (invoice.payment_status === 'PAID') {
        correctJobStatus = 'PAID';
      } else if (invoice.payment_status === 'PARTIALLY_PAID') {
        correctJobStatus = 'PARTIALLY_PAID';
      }

      if (job.status !== correctJobStatus) {
        await supabase
          .from('jobs')
          .update({ status: correctJobStatus })
          .eq('id', jobId);
        
        return res.json({ 
          message: `Repaired: Job ${jobId} status updated from ${job.status} to ${correctJobStatus}`,
          jobId,
          oldStatus: job.status,
          newStatus: correctJobStatus,
          invoicePaymentStatus: invoice.payment_status
        });
      }

      return res.json({ message: 'Job status already in sync', jobId, status: job.status });
    } else {
      // Repair all jobs with invoices
      const { data: invoices } = await supabase
        .from('invoices')
        .select(`
          *,
          jobs:job_id (
            id,
            status
          )
        `);

      const repairs = [];
      for (const inv of invoices || []) {
        const job = inv.jobs;
        if (!job) continue;

        let correctJobStatus = 'INVOICED';
        if (inv.payment_status === 'PAID') {
          correctJobStatus = 'PAID';
        } else if (inv.payment_status === 'PARTIALLY_PAID') {
          correctJobStatus = 'PARTIALLY_PAID';
        }

        if (job.status !== correctJobStatus) {
          await supabase
            .from('jobs')
            .update({ status: correctJobStatus })
            .eq('id', job.id);
          
          repairs.push({ jobId: job.id, oldStatus: job.status, newStatus: correctJobStatus });
        }
      }

      return res.json({ 
        message: `Repaired ${repairs.length} job(s)`,
        repairs 
      });
    }
  } catch (err) {
    console.error('Repair status sync error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /history - Monthly deletion with validation
router.delete('/history', requireAuth, requireRole(ROLES.ACCOUNTANT), async (req, res) => {
  try {
    // Check for unpaid/partially paid jobs
    const { data: unpaidJobs, error: unpaidError } = await supabase
      .from('jobs')
      .select('id, status')
      .in('status', ['INVOICED', 'PARTIALLY_PAID']);

    if (unpaidJobs && unpaidJobs.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete: unpaid or partially paid jobs exist',
        count: unpaidJobs.length,
      });
    }

    // Check last deletion date (stored in accountant_edits or separate table)
    // For now, we'll use a simple approach: check last deletion via accountant_edits
    const { data: lastDeletion } = await supabase
      .from('accountant_edits')
      .select('created_at')
      .eq('entity_name', 'SYSTEM')
      .eq('field_name', 'MONTHLY_DELETION')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (lastDeletion) {
      const lastDeletionDate = new Date(lastDeletion.created_at);
      const twoMonthsAgo = new Date();
      twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

      if (lastDeletionDate > twoMonthsAgo) {
        return res.status(400).json({ 
          error: 'Deletion allowed only once every 2 months. Last deletion was less than 2 months ago.',
        });
      }
    }

    const { confirm } = req.body;
    if (!confirm) {
      return res.status(400).json({ error: 'Deletion requires explicit confirmation' });
    }

    // Log deletion in accountant_edits
    await supabase
      .from('accountant_edits')
      .insert({
        accountant_user_id: req.session.userId,
        entity_name: 'SYSTEM',
        entity_id: 0,
        field_name: 'MONTHLY_DELETION',
        old_value: 'DATA_EXISTS',
        new_value: 'DELETED',
        reason: 'Monthly manual deletion',
      });

    // Delete all jobs and related data (cascade should handle related tables)
    // Note: In production, you might want to archive instead of delete
    const { error: deleteError } = await supabase
      .from('jobs')
      .delete()
      .neq('id', 0); // Delete all

    if (deleteError) {
      return res.status(400).json({ error: deleteError.message });
    }

    res.json({ message: 'History deleted successfully' });
  } catch (err) {
    console.error('Delete history error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
