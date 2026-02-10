const express = require('express');
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/roles');

const router = express.Router();

// GET /search/client-vehicle?q=...
// Live search for clients and vehicles for receptionist UI
router.get(
  '/search/client-vehicle',
  requireAuth,
  requireRole(ROLES.RECEPTIONIST, ROLES.MANAGER, ROLES.STOREKEEPER, ROLES.ACCOUNTANT),
  async (req, res) => {
    try {
      const q = (req.query.q || '').trim();

      if (!q) {
        return res.json({ clients: [], vehicles: [] });
      }

      const pattern = `%${q}%`;

      // Search clients by name or phone and include their vehicles
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select(
          `
          id,
          name,
          phone,
          address,
          vehicles:vehicles (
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
        `
        )
        .or(`name.ilike.${pattern},phone.ilike.${pattern}`)
        .order('name', { ascending: true })
        .limit(20);

      if (clientsError) {
        return res.status(400).json({ error: clientsError.message });
      }

      // Search vehicles by plate (and optionally engine/chassis) and include their client
      const { data: vehicles, error: vehiclesError } = await supabase
        .from('vehicles')
        .select(
          `
          id,
          plate_number,
          brand,
          model,
          color,
          manufacture_year,
          mileage,
          engine_number_or_type,
          chassis_number,
          client:client_id (
            id,
            name,
            phone,
            address
          )
        `
        )
        .or(
          `plate_number.ilike.${pattern},chassis_number.ilike.${pattern},engine_number_or_type.ilike.${pattern}`
        )
        .order('plate_number', { ascending: true })
        .limit(20);

      if (vehiclesError) {
        return res.status(400).json({ error: vehiclesError.message });
      }

      res.json({
        clients: clients || [],
        vehicles: vehicles || [],
      });
    } catch (err) {
      console.error('Search client-vehicle error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /clients/:clientId/vehicles
// Helper to create a new vehicle for an existing client while enforcing 1 vehicle – 1 client
router.post(
  '/clients/:clientId/vehicles',
  requireAuth,
  requireRole(ROLES.RECEPTIONIST, ROLES.MANAGER),
  async (req, res) => {
    try {
      const clientId = parseInt(req.params.clientId, 10);
      if (isNaN(clientId)) {
        return res.status(400).json({ error: 'Invalid client ID' });
      }

      // Ensure client exists
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('id')
        .eq('id', clientId)
        .single();

      if (clientError || !client) {
        return res.status(404).json({ error: 'Client not found' });
      }

      const {
        plateNumber,
        brand,
        model,
        color,
        manufactureYear,
        mileage,
        engineNumberOrType,
        chassisNumber,
      } = req.body || {};

      // Minimal validation – keep it focused on vehicle fields
      const errors = [];
      if (!plateNumber || !plateNumber.trim()) errors.push('Plate number is required');
      if (!brand || !brand.trim()) errors.push('Brand is required');
      if (!model || !model.trim()) errors.push('Model is required');
      if (!color || !color.trim()) errors.push('Color is required');

      const yearInt = parseInt(manufactureYear, 10);
      if (!yearInt || yearInt < 1900 || yearInt > 2100) {
        errors.push('Manufacture year must be between 1900 and 2100');
      }

      const mileageInt = parseInt(mileage, 10);
      if (isNaN(mileageInt) || mileageInt < 0) {
        errors.push('Mileage must be >= 0');
      }

      if (!engineNumberOrType || !engineNumberOrType.trim()) {
        errors.push('Engine number/type is required');
      }
      if (!chassisNumber || !chassisNumber.trim()) {
        errors.push('Chassis number is required');
      }

      if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(', ') });
      }

      const normalizedPlate = plateNumber.trim().toUpperCase();

      // Check if a vehicle with this plate already exists
      const { data: existingVehicle, error: existingVehicleError } = await supabase
        .from('vehicles')
        .select('id, client_id')
        .eq('plate_number', normalizedPlate)
        .single();

      if (existingVehicleError && existingVehicleError.code !== 'PGRST116') {
        // PGRST116 = No rows found
        return res.status(400).json({ error: existingVehicleError.message });
      }

      if (existingVehicle) {
        if (existingVehicle.client_id !== clientId) {
          return res.status(400).json({
            error: 'This plate number already belongs to another client and cannot be reassigned',
          });
        }

        // Vehicle already exists for this client – just return it
        return res.status(200).json({
          vehicle: existingVehicle,
          created: false,
        });
      }

      // Create new vehicle for this client
      const { data: newVehicle, error: vehicleError } = await supabase
        .from('vehicles')
        .insert({
          client_id: clientId,
          plate_number: normalizedPlate,
          brand: brand.trim(),
          model: model.trim(),
          color: color.trim(),
          manufacture_year: yearInt,
          mileage: mileageInt,
          engine_number_or_type: engineNumberOrType.trim(),
          chassis_number: chassisNumber.trim(),
        })
        .select()
        .single();

      if (vehicleError) {
        if (vehicleError.code === '23505') {
          // Unique constraint violation on plate_number
          return res.status(400).json({
            error: 'A vehicle with this plate number already exists.',
          });
        }
        return res.status(400).json({ error: 'Failed to create vehicle: ' + vehicleError.message });
      }

      res.status(201).json({
        vehicle: newVehicle,
        created: true,
      });
    } catch (err) {
      console.error('Create vehicle for client error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

module.exports = router;

