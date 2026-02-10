const express = require('express');
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/roles');

const router = express.Router();

async function assertJobQuotationEditable(jobId) {
  const { data: job, error } = await supabase
    .from('jobs')
    .select('inspection_done_at')
    .eq('id', jobId)
    .single();

  if (error || !job) {
    throw new Error('Job not found');
  }
  if (job.inspection_done_at) {
    throw new Error('Inspection & quotation are locked for this job (DONE already submitted)');
  }
}

// Helper: load or create DRAFT quotation for a job
async function getOrCreateDraftQuotation(jobId, userId) {
  // Try existing quotation
  const { data: existing, error: fetchError } = await supabase
    .from('quotations')
    .select('*')
    .eq('job_id', jobId)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') {
    // PGRST116 = No rows found
    throw new Error(fetchError.message);
  }

  if (existing) {
    return existing;
  }

  // Create new DRAFT quotation
  const { data: created, error: createError } = await supabase
    .from('quotations')
    .insert({
      job_id: jobId,
      status: 'DRAFT',
      notes: null,
      labour_total: 0,
      external_total: 0,
      subtotal: 0,
      vat_amount: 0,
      grand_total: 0,
      created_by: userId,
    })
    .select('*')
    .single();

  if (createError) {
    throw new Error(createError.message);
  }

  return created;
}

async function recalculateTotals(quotationId) {
  const { data: items, error } = await supabase
    .from('quotation_items')
    .select('*')
    .eq('quotation_id', quotationId);

  if (error) {
    throw new Error(error.message);
  }

  let itemsSubtotal = 0;
  let labourTotal = 0;
  let externalTotal = 0;

  (items || []).forEach((item) => {
    const lineTotal = Number(item.quantity || 0) * Number(item.unit_price || 0);
    itemsSubtotal += lineTotal;

    if (item.type === 'LABOR') {
      labourTotal += lineTotal;
    } else if (item.type === 'EXTERNAL') {
      externalTotal += lineTotal;
    }
  });

  const vatRate = 0.18;
  const vatAmount = Math.round(itemsSubtotal * vatRate * 100) / 100;
  const grandTotal = Math.round((itemsSubtotal + vatAmount) * 100) / 100;

  const { error: updateError } = await supabase
    .from('quotations')
    .update({
      subtotal: itemsSubtotal,
      labour_total: labourTotal,
      external_total: externalTotal,
      vat_amount: vatAmount,
      grand_total: grandTotal,
    })
    .eq('id', quotationId);

  if (updateError) {
    throw new Error(updateError.message);
  }
}

// GET /jobs/:jobId/quotation - fetch quotation + items
router.get('/jobs/:jobId/quotation', requireAuth, requireRole(ROLES.MANAGER, ROLES.STOREKEEPER, ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const { data: quotation } = await supabase
      .from('quotations')
      .select('*')
      .eq('job_id', jobId)
      .single();

    if (!quotation) {
      // No quotation yet; return empty structure
      return res.json({
        quotation: null,
        items: [],
      });
    }

    const { data: items, error: itemsError } = await supabase
      .from('quotation_items')
      .select('*')
      .eq('quotation_id', quotation.id)
      .order('id', { ascending: true });

    if (itemsError) {
      return res.status(400).json({ error: itemsError.message });
    }

    res.json({
      quotation,
      items: items || [],
    });
  } catch (err) {
    console.error('Get quotation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /jobs/:jobId/quotation - create or update quotation header (Manager only)
router.post('/jobs/:jobId/quotation', requireAuth, requireRole(ROLES.MANAGER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthenticated' });
    }

    try {
      await assertJobQuotationEditable(jobId);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    const quotation = await getOrCreateDraftQuotation(jobId, userId);

    if (quotation.status === 'FINAL') {
      return res.status(400).json({ error: 'Quotation is FINAL and cannot be edited' });
    }

    const { notes, status } = req.body;

    const { data: updated, error: updateError } = await supabase
      .from('quotations')
      .update({
        notes: notes !== undefined ? (notes?.trim() || null) : quotation.notes,
        // Optional lock transition to FINAL via API, DB trigger will enforce immutability afterwards
        status: status === 'FINAL' ? 'FINAL' : quotation.status,
      })
      .eq('id', quotation.id)
      .select('*')
      .single();

    if (updateError) {
      return res.status(400).json({ error: updateError.message });
    }

    const { data: items } = await supabase
      .from('quotation_items')
      .select('*')
      .eq('quotation_id', quotation.id)
      .order('id', { ascending: true });

    res.json({
      quotation: updated,
      items: items || [],
    });
  } catch (err) {
    console.error('Upsert quotation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /quotations/:id/items - add item
router.post('/quotations/:id/items', requireAuth, requireRole(ROLES.MANAGER), async (req, res) => {
  try {
    const quotationId = parseInt(req.params.id, 10);
    if (isNaN(quotationId)) {
      return res.status(400).json({ error: 'Invalid quotation ID' });
    }

    const { data: quotation, error: qError } = await supabase
      .from('quotations')
      .select('*')
      .eq('id', quotationId)
      .single();

    if (qError || !quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    try {
      await assertJobQuotationEditable(quotation.job_id);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    if (quotation.status === 'FINAL') {
      return res.status(400).json({ error: 'Quotation is FINAL and cannot be edited' });
    }

    const { stockItemId, type, description, quantity, unitPrice } = req.body;

    if (!type || !['STOCK', 'LABOR', 'EXTERNAL'].includes(type)) {
      return res.status(400).json({ error: 'type must be STOCK, LABOR, or EXTERNAL' });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({ error: 'description is required' });
    }

    const qtyNum = Number(quantity || 1);
    const priceNum = Number(unitPrice || 0);

    if (qtyNum <= 0) {
      return res.status(400).json({ error: 'quantity must be > 0' });
    }
    if (priceNum < 0) {
      return res.status(400).json({ error: 'unitPrice must be >= 0' });
    }

    const lineTotal = Math.round(qtyNum * priceNum * 100) / 100;

    const { data: item, error: insertError } = await supabase
      .from('quotation_items')
      .insert({
        quotation_id: quotationId,
        stock_item_id: type === 'STOCK' ? stockItemId || null : null,
        type,
        description: description.trim(),
        quantity: qtyNum,
        unit_price: priceNum,
        line_total: lineTotal,
      })
      .select('*')
      .single();

    if (insertError) {
      return res.status(400).json({ error: insertError.message });
    }

    await recalculateTotals(quotationId);

    res.status(201).json(item);
  } catch (err) {
    console.error('Add quotation item error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /quotations/:id/items/:itemId - edit item
router.patch('/quotations/:id/items/:itemId', requireAuth, requireRole(ROLES.MANAGER), async (req, res) => {
  try {
    const quotationId = parseInt(req.params.id, 10);
    const itemId = parseInt(req.params.itemId, 10);
    if (isNaN(quotationId) || isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    const { data: quotation, error: qError } = await supabase
      .from('quotations')
      .select('*')
      .eq('id', quotationId)
      .single();

    if (qError || !quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    try {
      await assertJobQuotationEditable(quotation.job_id);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    if (quotation.status === 'FINAL') {
      return res.status(400).json({ error: 'Quotation is FINAL and cannot be edited' });
    }

    const { type, description, quantity, unitPrice } = req.body;

    const updates = {};

    if (type !== undefined) {
      if (!['STOCK', 'LABOR', 'EXTERNAL'].includes(type)) {
        return res.status(400).json({ error: 'type must be STOCK, LABOR, or EXTERNAL' });
      }
      updates.type = type;
    }

    if (description !== undefined) {
      if (!description || !description.trim()) {
        return res.status(400).json({ error: 'description is required' });
      }
      updates.description = description.trim();
    }

    if (quantity !== undefined) {
      const qtyNum = Number(quantity);
      if (qtyNum <= 0) {
        return res.status(400).json({ error: 'quantity must be > 0' });
      }
      updates.quantity = qtyNum;
    }

    if (unitPrice !== undefined) {
      const priceNum = Number(unitPrice);
      if (priceNum < 0) {
        return res.status(400).json({ error: 'unitPrice must be >= 0' });
      }
      updates.unit_price = priceNum;
    }

    // Fetch current item to recalc line_total
    const { data: currentItem, error: itemError } = await supabase
      .from('quotation_items')
      .select('*')
      .eq('id', itemId)
      .eq('quotation_id', quotationId)
      .single();

    if (itemError || !currentItem) {
      return res.status(404).json({ error: 'Quotation item not found' });
    }

    const newQty = updates.quantity !== undefined ? updates.quantity : currentItem.quantity;
    const newPrice = updates.unit_price !== undefined ? updates.unit_price : currentItem.unit_price;
    updates.line_total = Math.round(Number(newQty) * Number(newPrice) * 100) / 100;

    const { data: updated, error: updateError } = await supabase
      .from('quotation_items')
      .update(updates)
      .eq('id', itemId)
      .eq('quotation_id', quotationId)
      .select('*')
      .single();

    if (updateError) {
      return res.status(400).json({ error: updateError.message });
    }

    await recalculateTotals(quotationId);

    res.json(updated);
  } catch (err) {
    console.error('Update quotation item error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /quotations/:id/items/:itemId - delete item
router.delete('/quotations/:id/items/:itemId', requireAuth, requireRole(ROLES.MANAGER), async (req, res) => {
  try {
    const quotationId = parseInt(req.params.id, 10);
    const itemId = parseInt(req.params.itemId, 10);
    if (isNaN(quotationId) || isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    const { data: quotation, error: qError } = await supabase
      .from('quotations')
      .select('*')
      .eq('id', quotationId)
      .single();

    if (qError || !quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    try {
      await assertJobQuotationEditable(quotation.job_id);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    if (quotation.status === 'FINAL') {
      return res.status(400).json({ error: 'Quotation is FINAL and cannot be edited' });
    }

    const { error: deleteError } = await supabase
      .from('quotation_items')
      .delete()
      .eq('id', itemId)
      .eq('quotation_id', quotationId);

    if (deleteError) {
      return res.status(400).json({ error: deleteError.message });
    }

    await recalculateTotals(quotationId);

    res.status(204).send();
  } catch (err) {
    console.error('Delete quotation item error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /quotations/:id/estimated-invoice - HTML Estimated Invoice (no DB writes)
router.get('/quotations/:id/estimated-invoice', requireAuth, requireRole(ROLES.MANAGER, ROLES.STOREKEEPER, ROLES.ACCOUNTANT), async (req, res) => {
  try {
    const quotationId = parseInt(req.params.id, 10);
    if (isNaN(quotationId)) {
      return res.status(400).json({ error: 'Invalid quotation ID' });
    }

    const { data: quotation, error: qError } = await supabase
      .from('quotations')
      .select('*')
      .eq('id', quotationId)
      .single();

    if (qError || !quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    // Load job + client + vehicle for header
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select(`
        *,
        clients:client_id (name, phone, address),
        vehicles:vehicle_id (plate_number, brand, model, color, manufacture_year)
      `)
      .eq('id', quotation.job_id)
      .single();

    if (jobError || !job) {
      return res.status(404).json({ error: 'Job not found for quotation' });
    }

    const { data: items, error: itemsError } = await supabase
      .from('quotation_items')
      .select('*')
      .eq('quotation_id', quotationId)
      .order('id', { ascending: true });

    if (itemsError) {
      return res.status(400).json({ error: itemsError.message });
    }

    const escapeHtml = (s) => (s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const fmt = (n) =>
      Number(n || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    const rows = (items || []).map((item) => {
      return `
        <tr>
          <td>${escapeHtml(item.description)}</td>
          <td class="num">${fmt(item.quantity)}</td>
          <td class="num">${fmt(item.unit_price)}</td>
          <td class="num">${fmt(item.line_total)}</td>
        </tr>
      `;
    });

    const vehicleLine = [job.vehicles?.brand, job.vehicles?.model]
      .filter(Boolean)
      .join(' ') || '—';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Estimated Invoice - Job #${quotation.job_id}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 0; color: #1a1a1a; background: #fff; font-size: 14px; line-height: 1.4; }
    .page { max-width: 210mm; margin: 0 auto; padding: 18mm; position: relative; }
    .header { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
    .header img { max-width: 260px; height: auto; flex-shrink: 0; }
    .title { text-align: center; font-size: 22px; font-weight: bold; text-transform: uppercase; margin: 0 0 4px 0; }
    .subtitle { text-align: center; font-size: 12px; color: #555; margin-bottom: 20px; }
    .watermark {
      position: absolute;
      top: 40%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-size: 60px;
      font-weight: bold;
      color: rgba(200, 0, 0, 0.08);
      text-transform: uppercase;
      pointer-events: none;
      user-select: none;
    }
    .row { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 16px; }
    .bill-to { flex: 1; }
    .bill-to .label { font-size: 12px; font-weight: bold; margin-bottom: 4px; }
    .bill-to .line { font-size: 13px; color: #333; }
    .info { text-align: right; font-size: 13px; }
    .info .line { margin-bottom: 2px; }
    .vehicle { background: #f5f5f5; border: 1px solid #e0e0e0; padding: 10px 12px; margin-bottom: 16px; font-size: 13px; }
    .vehicle strong { display: block; margin-bottom: 4px; font-size: 12px; text-transform: uppercase; color: #444; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 13px; }
    th, td { padding: 8px 10px; border: 1px solid #ddd; }
    th { background: #1e3a5f; color: #fff; text-align: left; }
    .num { text-align: right; }
    .totals { max-width: 280px; margin-left: auto; font-size: 13px; }
    .totals td { padding: 6px 10px; }
    .totals .label { text-align: right; font-weight: bold; padding-right: 12px; }
    .totals .grand { background: #1e3a5f; color: #fff; }
    .notes { font-size: 13px; color: #444; margin-top: 12px; }
    .notes strong { display: block; margin-bottom: 4px; }
    .no-print { margin-top: 24px; text-align: center; }
    .no-print button { padding: 10px 24px; font-size: 16px; cursor: pointer; background: #1e3a5f; color: #fff; border: none; border-radius: 4px; }
    .no-print button:hover { background: #2a4a7a; }
    @media print { .no-print { display: none !important; } body { padding: 0; } .page { padding: 0; max-width: none; } .watermark { font-size: 80px; } }
  </style>
</head>
<body>
  <div class="page">
    <div class="watermark">ESTIMATED</div>
    <header class="header">
      <img src="/logos/logo+text.png" alt="J.A.C Junior Auto Clinique Ltd" />
    </header>
    <h1 class="title">Estimated Invoice</h1>
    <p class="subtitle">This is a non-binding estimate based on the current quotation. Final invoice may differ.</p>

    <div class="row">
      <div class="bill-to">
        <div class="label">ESTIMATE FOR:</div>
        <div class="line">${escapeHtml(job.clients?.name || '')}</div>
        <div class="line">${escapeHtml(job.clients?.address || '')}</div>
        <div class="line">${escapeHtml(job.clients?.phone || '')}</div>
      </div>
      <div class="info">
        <div class="line">Quotation ID: ${quotation.id}</div>
        <div class="line">Job ID: ${quotation.job_id}</div>
        <div class="line">Status: ${escapeHtml(quotation.status)}</div>
      </div>
    </div>

    <div class="vehicle">
      <strong>Vehicle Information</strong>
      Plate: ${escapeHtml(job.vehicles?.plate_number || '—')} &nbsp;&nbsp;
      Brand/Model: ${escapeHtml(vehicleLine)} &nbsp;&nbsp;
      Year: ${escapeHtml(String(job.vehicles?.manufacture_year || '—'))}
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price (RWF)</th>
          <th class="num">Line Total (RWF)</th>
        </tr>
      </thead>
      <tbody>
        ${rows.join('')}
      </tbody>
    </table>

    <table class="totals">
      <tr>
        <td class="label">Subtotal</td>
        <td class="num">${fmt(quotation.subtotal)}</td>
      </tr>
      <tr>
        <td class="label">VAT (18%)</td>
        <td class="num">${fmt(quotation.vat_amount)}</td>
      </tr>
      <tr class="grand">
        <td class="label">Estimated Total</td>
        <td class="num">${fmt(quotation.grand_total)}</td>
      </tr>
    </table>

    <div class="no-print">
      <button type="button" onclick="window.print()">Print Estimated Invoice</button>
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
    console.error('Estimated invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

