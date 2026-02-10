const express = require('express');
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validateJobCreation, projectJobFields } = require('../utils/validation');
const { ROLES } = require('../config/roles');

const router = express.Router();

// Helper: Get job with client and vehicle data
async function getJobWithDetails(jobId) {
  const { data: job, error } = await supabase
    .from('jobs')
    .select(`
      *,
      clients:client_id (
        id,
        name,
        phone,
        address
      ),
      vehicles:vehicle_id (
        id,
        plate_number,
        brand,
        model,
        color,
        manufacture_year,
        mileage,
        engine_number_or_type,
        chassis_number
      )
    `)
    .eq('id', jobId)
    .single();

  if (error || !job) {
    return { error: 'Job not found' };
  }

  // Flatten the response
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
    engine_number_or_type: job.vehicles?.engine_number_or_type,
    chassis_number: job.vehicles?.chassis_number,
  };
}

// POST /jobs - Create job
router.post('/', requireAuth, requireRole(ROLES.RECEPTIONIST, ROLES.MANAGER), async (req, res) => {
  try {
    const errors = validateJobCreation(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(', ') });
    }

    const { clientId, vehicleId } = req.body;
    let client;
    let vehicle;

    // If a vehicleId is provided, always trust the vehicle's client_id (1 vehicle – 1 client)
    if (vehicleId) {
      const vehicleIdInt = parseInt(vehicleId, 10);
      if (isNaN(vehicleIdInt)) {
        return res.status(400).json({ error: 'Invalid vehicle ID' });
      }

      const { data: existingVehicle, error: vehicleFetchError } = await supabase
        .from('vehicles')
        .select('id, client_id')
        .eq('id', vehicleIdInt)
        .single();

      if (vehicleFetchError || !existingVehicle) {
        return res.status(404).json({ error: 'Vehicle not found' });
      }

      vehicle = existingVehicle;

      const { data: existingClient, error: clientFetchError } = await supabase
        .from('clients')
        .select('id')
        .eq('id', existingVehicle.client_id)
        .single();

      if (clientFetchError || !existingClient) {
        return res.status(404).json({ error: 'Client linked to vehicle not found' });
      }

      client = existingClient;
    } else {
      // No vehicleId provided – we may have a clientId (existing client) or need to find/create by phone
      if (clientId) {
        const clientIdInt = parseInt(clientId, 10);
        if (isNaN(clientIdInt)) {
          return res.status(400).json({ error: 'Invalid client ID' });
        }

        const { data: existingClient, error: clientFetchError } = await supabase
          .from('clients')
          .select('id')
          .eq('id', clientIdInt)
          .single();

        if (clientFetchError || !existingClient) {
          return res.status(404).json({ error: 'Client not found' });
        }

        client = existingClient;
      } else {
        // Backward-compatible path: find-or-create client by phone
        let { data: existingClient } = await supabase
          .from('clients')
          .select('id')
          .eq('phone', req.body.clientPhone.trim())
          .single();

        if (!existingClient) {
          const { data: newClient, error: clientError } = await supabase
            .from('clients')
            .insert({
              name: req.body.clientName.trim(),
              phone: req.body.clientPhone.trim(),
              address: req.body.clientAddress?.trim() || null,
            })
            .select()
            .single();

          if (clientError) {
            return res
              .status(400)
              .json({ error: 'Failed to create client: ' + clientError.message });
          }
          existingClient = newClient;
        }

        client = existingClient;
      }

      // At this point we have a client (either existing or newly created).
      // We now need a vehicle, enforcing 1 vehicle – 1 client by plate number.
      const normalizedPlate = req.body.plateNumber.trim().toUpperCase();

      const { data: existingVehicleByPlate, error: vehicleByPlateError } = await supabase
        .from('vehicles')
        .select('id, client_id')
        .eq('plate_number', normalizedPlate)
        .single();

      if (vehicleByPlateError && vehicleByPlateError.code !== 'PGRST116') {
        // PGRST116 = no rows found
        return res.status(400).json({ error: vehicleByPlateError.message });
      }

      if (existingVehicleByPlate) {
        if (existingVehicleByPlate.client_id !== client.id) {
          return res.status(400).json({
            error:
              'This vehicle plate already belongs to another client and cannot be reassigned.',
          });
        }

        vehicle = existingVehicleByPlate;
      } else {
        const { data: newVehicle, error: vehicleError } = await supabase
          .from('vehicles')
          .insert({
            client_id: client.id,
            plate_number: normalizedPlate,
            brand: req.body.brand.trim(),
            model: req.body.model.trim(),
            color: req.body.color.trim(),
            manufacture_year: parseInt(req.body.manufactureYear),
            mileage: parseInt(req.body.mileage),
            engine_number_or_type: req.body.engineNumberOrType.trim(),
            chassis_number: req.body.chassisNumber.trim(),
          })
          .select()
          .single();

        if (vehicleError) {
          if (vehicleError.code === '23505') {
            return res
              .status(400)
              .json({ error: 'A vehicle with this plate number already exists.' });
          }
          return res
            .status(400)
            .json({ error: 'Failed to create vehicle: ' + vehicleError.message });
        }

        vehicle = newVehicle;
      }
    }

    // Map accessories from request (if provided - receptionist ownership)
    const accessories =
      req.session.role === ROLES.RECEPTIONIST ? req.body.accessories || {} : {};

    // Create job
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .insert({
        client_id: client.id,
        vehicle_id: vehicle.id,
        problem_description: req.body.problemDescription.trim(),
        acc_spare_wheel: !!accessories.spareWheel,
        acc_jack: !!accessories.jack,
        acc_wheel_spanner: !!accessories.wheelSpanner,
        acc_radio: !!accessories.radio,
        acc_side_mirrors: !!accessories.sideMirrors,
        acc_headrests: !!accessories.headrests,
        acc_toolkit: !!accessories.toolkit,
        acc_first_aid_kit: !!accessories.firstAidKit,
        acc_number_plates: !!accessories.numberPlates,
        accessories_notes: accessories.notes?.trim() || null,
        status: 'OPEN',
      })
      .select()
      .single();

    if (jobError) {
      return res.status(400).json({ error: 'Failed to create job: ' + jobError.message });
    }

    // Get full job details
    const fullJob = await getJobWithDetails(job.id);
    if (fullJob.error) {
      return res.status(500).json({ error: fullJob.error });
    }

    res.status(201).json(projectJobFields(fullJob, req.session.role));
  } catch (err) {
    console.error('Create job error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /jobs/:jobId - Edit job (OPEN only)
router.patch('/:jobId', requireAuth, requireRole(ROLES.RECEPTIONIST, ROLES.MANAGER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    // Get current job
    const { data: currentJob, error: fetchError } = await supabase
      .from('jobs')
      .select('status, reception_done_at')
      .eq('id', jobId)
      .single();

    if (fetchError || !currentJob) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Receptionist stage lock: once receptionist DONE is recorded, intake data is permanently locked
    if (currentJob.reception_done_at) {
      return res.status(400).json({ error: 'Receptionist data is locked for this job (DONE already submitted)' });
    }

    // Only allow edits when status is OPEN
    if (currentJob.status !== 'OPEN') {
      return res.status(400).json({ error: 'Job can only be edited when status is OPEN' });
    }

    const errors = validateJobCreation(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(', ') });
    }

    // Update client
    const { data: job } = await supabase
      .from('jobs')
      .select('client_id, vehicle_id')
      .eq('id', jobId)
      .single();

    await supabase
      .from('clients')
      .update({
        name: req.body.clientName.trim(),
        phone: req.body.clientPhone.trim(),
        address: req.body.clientAddress?.trim() || null,
      })
      .eq('id', job.client_id);

    // Update vehicle
    await supabase
      .from('vehicles')
      .update({
        plate_number: req.body.plateNumber.trim().toUpperCase(),
        brand: req.body.brand.trim(),
        model: req.body.model.trim(),
        color: req.body.color.trim(),
        manufacture_year: parseInt(req.body.manufactureYear),
        mileage: parseInt(req.body.mileage),
        engine_number_or_type: req.body.engineNumberOrType.trim(),
        chassis_number: req.body.chassisNumber.trim(),
      })
      .eq('id', job.vehicle_id);

    // Map accessories from request only for Receptionist (ownership)
    const accessories = req.session.role === ROLES.RECEPTIONIST
      ? (req.body.accessories || null)
      : null;

    // Update job
    const { data: updatedJob, error: updateError } = await supabase
      .from('jobs')
      .update({
        problem_description: req.body.problemDescription.trim(),
        ...(accessories !== null && {
          acc_spare_wheel: !!accessories.spareWheel,
          acc_jack: !!accessories.jack,
          acc_wheel_spanner: !!accessories.wheelSpanner,
          acc_radio: !!accessories.radio,
          acc_side_mirrors: !!accessories.sideMirrors,
          acc_headrests: !!accessories.headrests,
          acc_toolkit: !!accessories.toolkit,
          acc_first_aid_kit: !!accessories.firstAidKit,
          acc_number_plates: !!accessories.numberPlates,
          accessories_notes: accessories.notes?.trim() || null,
        }),
      })
      .eq('id', jobId)
      .select()
      .single();

    if (updateError) {
      return res.status(400).json({ error: 'Failed to update job: ' + updateError.message });
    }

    const fullJob = await getJobWithDetails(jobId);
    res.json(projectJobFields(fullJob, req.session.role));
  } catch (err) {
    console.error('Update job error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /jobs - List jobs with search/filter
router.get('/', requireAuth, async (req, res) => {
  try {
    let query = supabase
      .from('jobs')
      .select(`
        id,
        status,
        created_at,
        updated_at,
        reception_done_at,
        inspection_done_at,
        stock_done_at,
        problem_description,
        work_to_be_performed,
        team_name,
        expected_release_date,
        clients:client_id (
          name,
          phone,
          address
        ),
        vehicles:vehicle_id (
          plate_number,
          brand,
          model,
          color,
          manufacture_year,
          mileage
        )
      `)
      .order('created_at', { ascending: false });

    // Filters
    if (req.query.status) {
      query = query.eq('status', req.query.status);
    }

    const { data: jobs, error } = await query;

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Filter by plate or client name in memory (Supabase doesn't support nested filters easily)
    let filteredJobs = jobs;
    if (req.query.plate) {
      const plateLower = req.query.plate.toLowerCase();
      filteredJobs = filteredJobs.filter(job => 
        job.vehicles?.plate_number?.toLowerCase().includes(plateLower)
      );
    }
    if (req.query.clientName) {
      const nameLower = req.query.clientName.toLowerCase();
      filteredJobs = filteredJobs.filter(job => 
        job.clients?.name?.toLowerCase().includes(nameLower)
      );
    }

    // Project fields based on role
    const projectedJobs = filteredJobs.map(job => {
      const flatJob = {
        id: job.id,
        status: job.status,
        created_at: job.created_at,
        updated_at: job.updated_at,
        reception_done_at: job.reception_done_at,
        inspection_done_at: job.inspection_done_at,
        stock_done_at: job.stock_done_at,
        client_name: job.clients?.name,
        plate_number: job.vehicles?.plate_number,
      };

      // Manager and above see more
      if (req.session.role === 'MANAGER' || req.session.role === 'STOREKEEPER' || req.session.role === 'ACCOUNTANT') {
        flatJob.brand = job.vehicles?.brand;
        flatJob.model = job.vehicles?.model;
        flatJob.problem_description = job.problem_description;
        flatJob.work_to_be_performed = job.work_to_be_performed;
        flatJob.team_name = job.team_name;
        flatJob.expected_release_date = job.expected_release_date;
      }

      return projectJobFields(flatJob, req.session.role);
    });

    res.json(projectedJobs);
  } catch (err) {
    console.error('List jobs error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /jobs/:jobId - Get job detail
router.get('/:jobId', requireAuth, async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const fullJob = await getJobWithDetails(jobId);
    if (fullJob.error) {
      return res.status(404).json({ error: fullJob.error });
    }

    res.json(projectJobFields(fullJob, req.session.role));
  } catch (err) {
    console.error('Get job error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /jobs/:jobId/inspection - Manager inspection inputs
router.patch('/:jobId/inspection', requireAuth, requireRole(ROLES.MANAGER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    // Get current job status
    const { data: currentJob, error: fetchError } = await supabase
      .from('jobs')
      .select('status, inspection_done_at')
      .eq('id', jobId)
      .single();

    if (fetchError || !currentJob) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Manager stage lock: once manager DONE is recorded, inspection data is permanently locked
    if (currentJob.inspection_done_at) {
      return res.status(400).json({ error: 'Inspection & quotation are locked for this job (DONE already submitted)' });
    }

    // Can update inspection when status is OPEN or INSPECTED (allow edits after initial inspection)
    if (!['OPEN', 'INSPECTED'].includes(currentJob.status)) {
      return res.status(400).json({ error: 'Inspection can only be updated when status is OPEN or INSPECTED' });
    }

    // #region agent log
    const fs = require('fs');
    const logPath = 'c:\\Users\\user\\Desktop\\JUNIOR AUTO CLINIC\\.cursor\\debug.log';
    const logEntry = JSON.stringify({location:'jobs.js:361',message:'Received inspection update request',data:{jobId,status:currentJob.status,requestBody:req.body,hasWorkToBePerformed:!!req.body.workToBePerformed,hasTeamName:!!req.body.teamName,hasAccessories:!!req.body.accessories,accessoriesKeys:req.body.accessories ? Object.keys(req.body.accessories) : []},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})+'\n';
    fs.appendFileSync(logPath, logEntry);
    // #endregion

    const updateData = {};
    if (req.body.workToBePerformed !== undefined) {
      updateData.work_to_be_performed = req.body.workToBePerformed?.trim() || null;
    }
    if (req.body.teamName !== undefined) {
      updateData.team_name = req.body.teamName?.trim() || null;
    }
    if (req.body.expectedReleaseDate !== undefined) {
      updateData.expected_release_date = req.body.expectedReleaseDate || null;
    }
    if (req.body.quotation !== undefined) {
      // Handle quotation as number (money) - convert to string for storage
      const quotationValue = req.body.quotation;
      if (quotationValue === '' || quotationValue === null || quotationValue === undefined) {
        updateData.quotation = null;
      } else {
        // Convert to number first, then to string (handles both string and number inputs)
        const numValue = typeof quotationValue === 'string' ? parseFloat(quotationValue) : quotationValue;
        updateData.quotation = isNaN(numValue) ? null : numValue.toString();
      }
    }
    // Accessories are owned by the Receptionist via job create/edit.

    // #region agent log
    const logEntry2 = JSON.stringify({location:'jobs.js:395',message:'Update data prepared',data:{updateData,updateDataKeys:Object.keys(updateData)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})+'\n';
    fs.appendFileSync(logPath, logEntry2);
    // #endregion

    const { data: updatedJob, error: updateError } = await supabase
      .from('jobs')
      .update(updateData)
      .eq('id', jobId)
      .select()
      .single();

    // #region agent log
    const logEntry3 = JSON.stringify({location:'jobs.js:400',message:'Database update result',data:{updateError:updateError?.message,updatedJobKeys:updatedJob ? Object.keys(updatedJob) : [],hasWorkToBePerformed:updatedJob ? !!updatedJob.work_to_be_performed : false,hasAccessories:updatedJob ? !!updatedJob.acc_spare_wheel : false},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})+'\n';
    fs.appendFileSync(logPath, logEntry3);
    // #endregion

    if (updateError) {
      return res.status(400).json({ error: 'Failed to update inspection: ' + updateError.message });
    }

    const fullJob = await getJobWithDetails(jobId);
    res.json(projectJobFields(fullJob, req.session.role));
  } catch (err) {
    console.error('Update inspection error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /jobs/:jobId/reception/done - Receptionist DONE (locks intake, advances to INSPECTED)
router.post('/:jobId/reception/done', requireAuth, requireRole(ROLES.RECEPTIONIST), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) return res.status(400).json({ error: 'Invalid job ID' });

    const { data: job, error: fetchError } = await supabase
      .from('jobs')
      .select('status, reception_done_at')
      .eq('id', jobId)
      .single();

    if (fetchError || !job) return res.status(404).json({ error: 'Job not found' });
    if (job.reception_done_at) {
      return res.status(400).json({ error: 'Receptionist DONE already submitted for this job' });
    }
    if (job.status !== 'OPEN') {
      return res.status(400).json({ error: 'Receptionist DONE can only be submitted when job status is OPEN' });
    }

    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('jobs')
      .update({ reception_done_at: nowIso, status: 'INSPECTED' })
      .eq('id', jobId);

    if (updateError) {
      return res.status(400).json({ error: 'Failed to submit receptionist DONE: ' + updateError.message });
    }

    const fullJob = await getJobWithDetails(jobId);
    res.json(projectJobFields(fullJob, req.session.role));
  } catch (err) {
    console.error('Receptionist DONE error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /jobs/:jobId/inspection/done - Manager DONE (locks inspection+quotation, advances to AWAITING_STOCK)
router.post('/:jobId/inspection/done', requireAuth, requireRole(ROLES.MANAGER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) return res.status(400).json({ error: 'Invalid job ID' });

    const { data: job, error: fetchError } = await supabase
      .from('jobs')
      .select('status, inspection_done_at')
      .eq('id', jobId)
      .single();

    if (fetchError || !job) return res.status(404).json({ error: 'Job not found' });
    if (job.inspection_done_at) {
      return res.status(400).json({ error: 'Manager DONE already submitted for this job' });
    }
    if (job.status !== 'INSPECTED') {
      return res.status(400).json({ error: 'Manager DONE can only be submitted when job status is INSPECTED' });
    }

    // If a quotation exists, lock it by setting status to FINAL.
    // This is best-effort; DB triggers will enforce immutability once FINAL.
    const { data: quotation } = await supabase
      .from('quotations')
      .select('id, status')
      .eq('job_id', jobId)
      .single();

    if (quotation && quotation.status !== 'FINAL') {
      await supabase
        .from('quotations')
        .update({ status: 'FINAL' })
        .eq('id', quotation.id);
    }

    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('jobs')
      .update({ inspection_done_at: nowIso, status: 'AWAITING_STOCK' })
      .eq('id', jobId);

    if (updateError) {
      return res.status(400).json({ error: 'Failed to submit manager DONE: ' + updateError.message });
    }

    const fullJob = await getJobWithDetails(jobId);
    res.json(projectJobFields(fullJob, req.session.role));
  } catch (err) {
    console.error('Manager DONE error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /jobs/:jobId/stock/done - Storekeeper DONE (locks job stock, advances to STOCK_CONFIRMED)
router.post('/:jobId/stock/done', requireAuth, requireRole(ROLES.STOREKEEPER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId, 10);
    if (isNaN(jobId)) return res.status(400).json({ error: 'Invalid job ID' });

    const { data: job, error: fetchError } = await supabase
      .from('jobs')
      .select('status, stock_done_at')
      .eq('id', jobId)
      .single();

    if (fetchError || !job) return res.status(404).json({ error: 'Job not found' });
    if (job.stock_done_at) {
      return res.status(400).json({ error: 'Storekeeper DONE already submitted for this job' });
    }
    if (job.status !== 'AWAITING_STOCK') {
      return res.status(400).json({ error: 'Storekeeper DONE can only be submitted when job status is AWAITING_STOCK' });
    }

    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('jobs')
      .update({ stock_done_at: nowIso, status: 'STOCK_CONFIRMED' })
      .eq('id', jobId);

    if (updateError) {
      return res.status(400).json({ error: 'Failed to submit storekeeper DONE: ' + updateError.message });
    }

    const fullJob = await getJobWithDetails(jobId);
    res.json(projectJobFields(fullJob, req.session.role));
  } catch (err) {
    console.error('Storekeeper DONE error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /jobs/:jobId/status - Direct status changes are disabled (use DONE or invoice/payment logic)
router.post('/:jobId/status', requireAuth, async (req, res) => {
  res.status(400).json({
    error: 'Direct job status changes are disabled. Use the DONE button for your role, or invoice/payment actions for Accountant status.',
  });
});

// GET /jobs/:jobId/job-card - HTML job card for printing (styled to match J.A.C design, A4)
router.get('/:jobId/job-card', requireAuth, requireRole(ROLES.MANAGER), async (req, res) => {
  try {
    const jobId = parseInt(req.params.jobId);
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const fullJob = await getJobWithDetails(jobId);
    if (fullJob.error) {
      return res.status(404).json({ error: fullJob.error });
    }

    const { data: jobStockLines } = await supabase
      .from('job_stock')
      .select('item_name, quantity')
      .eq('job_id', jobId)
      .order('created_at', { ascending: true });

    const { data: quotationExists } = await supabase
      .from('quotations')
      .select('id')
      .eq('job_id', jobId)
      .limit(1)
      .single();

    const formatDate = (dateStr) => {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
    };
    const escapeHtml = (s) => (s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const minRows = 12;
    const stockLinesCount = jobStockLines?.length || 0;
    const totalRows = Math.max(minRows, stockLinesCount);
    const tableRows = [];
    for (let i = 0; i < totalRows; i++) {
      const stockLine = jobStockLines && jobStockLines[i];
      const itemName = stockLine ? (stockLine.item_name || stockLine.itemName || '') : '';
      const quantity = stockLine ? (stockLine.quantity || '') : '';
      tableRows.push(`
        <tr>
          <td class="mech-cell">${itemName ? escapeHtml(itemName) : '&nbsp;'}</td>
          <td class="mech-cell mech-qty">${quantity ? escapeHtml(String(quantity)) : '&nbsp;'}</td>
        </tr>
      `);
    }

    const workText = fullJob.work_to_be_performed || '';

    const html = `<!DOCTYPE html>
<!-- JOB CARD v2: J.A.C design, A4, logo+text -->
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Job Card #${fullJob.id}</title>
  <style>
    @page { size: A4; margin: 20mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      margin: 0;
      padding: 0;
      color: #1a1a1a;
      background: #fff;
      font-size: 14px;
      line-height: 1.4;
    }
    .page {
      max-width: 210mm;
      margin: 0 auto;
      padding: 20mm;
    }
    .header {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      margin-bottom: 20px;
    }
    .header img {
      max-width: 260px;
      width: 100%;
      height: auto;
      flex-shrink: 0;
    }
    .job-card-title {
      text-align: center;
      font-size: 18px;
      font-weight: bold;
      text-transform: uppercase;
      color: #1a1a1a;
      margin: 0 0 20px 0;
      letter-spacing: 0.5px;
    }
    .section {
      margin-bottom: 18px;
    }
    .section-title {
      font-size: 14px;
      font-weight: bold;
      text-transform: uppercase;
      color: #1a1a1a;
      margin: 0 0 10px 0;
      padding-bottom: 4px;
      border-bottom: 1px solid #333;
    }
    .client-row {
      display: flex;
      align-items: baseline;
      margin-bottom: 6px;
    }
    .client-label {
      flex: 0 0 140px;
      font-size: 14px;
      color: #333;
    }
    .client-value {
      flex: 1;
      border-bottom: 1px dotted #333;
      min-height: 1.3em;
      font-size: 14px;
    }
    .work-box {
      border: 1px solid #bbb;
      background: #fafafa;
      padding: 12px 14px;
      min-height: 80px;
      font-size: 14px;
      color: #1a1a1a;
      white-space: pre-wrap;
    }
    .mech-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 14px;
    }
    .mech-table th,
    .mech-table td {
      border: 1px solid #333;
      padding: 8px 10px;
      text-align: left;
    }
    .mech-table th {
      font-weight: bold;
      background: #f5f5f5;
    }
    .mech-table .mech-qty { text-align: right; }
    .mech-table .mech-cell { height: 32px; vertical-align: middle; }
    .mech-footer {
      margin-top: 14px;
      font-size: 14px;
    }
    .mech-footer .date { margin-bottom: 8px; }
    .mech-footer .mechanic-line {
      margin-bottom: 6px;
      display: flex;
      align-items: baseline;
    }
    .mech-footer .mechanic-line .label { flex: 0 0 200px; }
    .mech-footer .mechanic-line .underline {
      flex: 1;
      border-bottom: 1px solid #333;
      min-height: 1.2em;
    }
    .mech-footer .owner { margin-top: 8px; }
    .no-print { margin-top: 24px; text-align: center; }
    .no-print button {
      padding: 10px 24px;
      font-size: 16px;
      cursor: pointer;
      background: #333;
      color: #fff;
      border: none;
      border-radius: 4px;
    }
    .no-print button:hover { background: #555; }
    .quotation-notice {
      font-size: 12px;
      color: #b45309;
      background: #fef3c7;
      border: 1px solid #f59e0b;
      padding: 6px 10px;
      border-radius: 4px;
      margin-bottom: 16px;
    }
    @media print {
      .no-print { display: none !important; }
      body { padding: 0; background: #fff; }
      .page { padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="page">
    <header class="header">
      <img src="/logos/logo+text.png" alt="J.A.C Junior Auto Clinique Ltd" />
    </header>
    <h1 class="job-card-title">Job Card</h1>
    ${quotationExists ? '<div class="quotation-notice">A quotation exists for this job.</div>' : ''}

    <section class="section">
      <h2 class="section-title">Client Information</h2>
      <div class="client-row">
        <span class="client-label">Client Name:</span>
        <span class="client-value">${escapeHtml(fullJob.client_name)}</span>
      </div>
      <div class="client-row">
        <span class="client-label">Plate Number:</span>
        <span class="client-value">${escapeHtml(fullJob.plate_number)}</span>
      </div>
      <div class="client-row">
        <span class="client-label">Address:</span>
        <span class="client-value">${escapeHtml(fullJob.client_address)}</span>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">Work to be Performed</h2>
      <div class="work-box">${escapeHtml(workText).replace(/\n/g, '<br>')}</div>
    </section>

    <section class="section">
      <h2 class="section-title">Mechanic Section</h2>
      <table class="mech-table">
        <thead>
          <tr>
            <th>Item Name (Parts Used)</th>
            <th class="mech-qty">Quantity Used</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows.join('')}
        </tbody>
      </table>
      <div class="mech-footer">
        <div class="date">Date: ${formatDate(fullJob.created_at)}</div>
        <div class="mechanic-line">
          <span class="label">Mechanic Assigned Name:</span>
          <span class="underline">${escapeHtml(fullJob.team_name || '') || '&nbsp;'}</span>
        </div>
        <div class="owner">Owner of Garage: HAKIZIMANA Jean Paul</div>
      </div>
    </section>

    <div class="no-print">
      <button type="button" onclick="window.print()">Print Job Card</button>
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
    console.error('Get job card error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
