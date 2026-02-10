// Validation helpers for Phase 3

exports.validateJobCreation = (data) => {
  const errors = [];

  // Client validation
  if (!data.clientName || !data.clientName.trim()) {
    errors.push('Client name is required');
  }
  if (!data.clientPhone || !data.clientPhone.trim()) {
    errors.push('Client phone is required');
  }

  // Vehicle validation
  if (!data.plateNumber || !data.plateNumber.trim()) {
    errors.push('Plate number is required');
  }
  if (!data.brand || !data.brand.trim()) {
    errors.push('Brand is required');
  }
  if (!data.model || !data.model.trim()) {
    errors.push('Model is required');
  }
  if (!data.color || !data.color.trim()) {
    errors.push('Color is required');
  }
  if (!data.manufactureYear || data.manufactureYear < 1900 || data.manufactureYear > 2100) {
    errors.push('Manufacture year must be between 1900 and 2100');
  }
  if (data.mileage === undefined || data.mileage === null || data.mileage < 0) {
    errors.push('Mileage must be >= 0');
  }
  if (!data.engineNumberOrType || !data.engineNumberOrType.trim()) {
    errors.push('Engine number/type is required');
  }
  if (!data.chassisNumber || !data.chassisNumber.trim()) {
    errors.push('Chassis number is required');
  }

  // Customer complaint (stored as problem_description in DB)
  if (!data.problemDescription || !data.problemDescription.trim()) {
    errors.push('Customer complaint is required');
  }

  return errors;
};

exports.validateStatusTransition = (currentStatus, newStatus) => {
  const statusOrder = {
    'OPEN': 1,
    'INSPECTED': 2,
    'AWAITING_STOCK': 3,
    'STOCK_CONFIRMED': 4,
    'INVOICED': 5,
    'PARTIALLY_PAID': 6,
    'PAID': 7,
  };

  const currentRank = statusOrder[currentStatus];
  const newRank = statusOrder[newStatus];

  if (!currentRank || !newRank) {
    return { valid: false, error: 'Invalid status' };
  }

  if (newRank <= currentRank) {
    return { valid: false, error: 'Status can only move forward' };
  }

  // Validate allowed transitions
  const allowedTransitions = {
    'OPEN': ['INSPECTED'],
    'INSPECTED': ['AWAITING_STOCK'],
    'AWAITING_STOCK': ['STOCK_CONFIRMED'],
    'STOCK_CONFIRMED': ['INVOICED'],
    'INVOICED': ['PARTIALLY_PAID', 'PAID'],
    'PARTIALLY_PAID': ['PAID'],
    'PAID': [],
  };

  if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
    return { valid: false, error: `Cannot transition from ${currentStatus} to ${newStatus}` };
  }

  return { valid: true };
};

exports.projectJobFields = (job, role) => {
  const baseFields = {
    id: job.id,
    status: job.status,
    created_at: job.created_at,
    updated_at: job.updated_at,
    reception_done_at: job.reception_done_at,
    inspection_done_at: job.inspection_done_at,
    stock_done_at: job.stock_done_at,
  };

  // Receptionist can see limited fields for viewing, but needs all editable fields for editing
  // Receptionists can edit jobs when status is OPEN, so they need access to all editable fields
  if (role === 'RECEPTIONIST') {
    return {
      ...baseFields,
      client_name: job.client_name,
      client_phone: job.client_phone,
      client_address: job.client_address,
      plate_number: job.plate_number,
      brand: job.brand,
      model: job.model,
      color: job.color,
      manufacture_year: job.manufacture_year,
      mileage: job.mileage,
      engine_number_or_type: job.engine_number_or_type,
      chassis_number: job.chassis_number,
      problem_description: job.problem_description,
      // Accessories – editable by Receptionist during intake
      acc_spare_wheel: job.acc_spare_wheel,
      acc_jack: job.acc_jack,
      acc_wheel_spanner: job.acc_wheel_spanner,
      acc_radio: job.acc_radio,
      acc_side_mirrors: job.acc_side_mirrors,
      acc_headrests: job.acc_headrests,
      acc_toolkit: job.acc_toolkit,
      acc_first_aid_kit: job.acc_first_aid_kit,
      acc_number_plates: job.acc_number_plates,
      accessories_notes: job.accessories_notes,
    };
  }

  // Manager and above see more
  if (role === 'MANAGER' || role === 'STOREKEEPER' || role === 'ACCOUNTANT') {
    return {
      ...baseFields,
      client_name: job.client_name,
      client_phone: job.client_phone,
      client_address: job.client_address,
      plate_number: job.plate_number,
      brand: job.brand,
      model: job.model,
      color: job.color,
      manufacture_year: job.manufacture_year,
      mileage: job.mileage,
      engine_number_or_type: job.engine_number_or_type,
      chassis_number: job.chassis_number,
      problem_description: job.problem_description,
      work_to_be_performed: job.work_to_be_performed,
      team_name: job.team_name,
      expected_release_date: job.expected_release_date,
      // Accessories
      acc_spare_wheel: job.acc_spare_wheel,
      acc_jack: job.acc_jack,
      acc_wheel_spanner: job.acc_wheel_spanner,
      acc_radio: job.acc_radio,
      acc_side_mirrors: job.acc_side_mirrors,
      acc_headrests: job.acc_headrests,
      acc_toolkit: job.acc_toolkit,
      acc_first_aid_kit: job.acc_first_aid_kit,
      acc_number_plates: job.acc_number_plates,
      accessories_notes: job.accessories_notes,
      // Outside work
      outside_work_description: job.outside_work_description,
      outside_work_price: role === 'ACCOUNTANT' ? job.outside_work_price : undefined, // Only accountant sees prices
      quotation: job.quotation,
    };
  }

  return baseFields;
};
