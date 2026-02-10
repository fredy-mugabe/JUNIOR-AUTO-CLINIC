import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { useClientVehicleSearch } from '../../hooks/useClientVehicleSearch';

/**
 * JobFormModal Component
 * Modal form for creating and editing jobs
 * Preserves all existing form logic and API calls
 */
export function JobFormModal({
  isOpen,
  onClose,
  job,
  onSubmit,
  loading = false,
  error = '',
}) {
  const [formData, setFormData] = useState({
    clientName: '',
    clientPhone: '',
    clientAddress: '',
    plateNumber: '',
    brand: '',
    model: '',
    color: '',
    manufactureYear: '',
    mileage: '',
    engineNumberOrType: '',
    chassisNumber: '',
    problemDescription: '',
    // Accessories (same storage as Manager/DB)
    acc_spare_wheel: false,
    acc_jack: false,
    acc_wheel_spanner: false,
    acc_radio: false,
    acc_side_mirrors: false,
    acc_headrests: false,
    acc_toolkit: false,
    acc_first_aid_kit: false,
    acc_number_plates: false,
    accessories_notes: '',
  });

  // Live search state for clients/vehicles
  const {
    query,
    setQuery,
    results: searchResults,
    loading: searchLoading,
    error: searchError,
  } = useClientVehicleSearch(350);

  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [clientLockedByVehicle, setClientLockedByVehicle] = useState(false);

  // Load job data when editing
  useEffect(() => {
    if (job) {
      setFormData({
        clientName: job.client_name || job.clientName || '',
        clientPhone: job.client_phone || job.clientPhone || '',
        clientAddress: job.client_address || job.clientAddress || '',
        plateNumber: job.plate_number || job.plateNumber || '',
        brand: job.brand || '',
        model: job.model || '',
        color: job.color || '',
        manufactureYear: job.manufacture_year || job.manufactureYear || '',
        mileage: job.mileage || '',
        engineNumberOrType: job.engine_number_or_type || job.engineNumberOrType || '',
        chassisNumber: job.chassis_number || job.chassisNumber || '',
        problemDescription: job.problem_description || job.problemDescription || '',
        acc_spare_wheel: job.acc_spare_wheel || job.accSpareWheel || false,
        acc_jack: job.acc_jack || job.accJack || false,
        acc_wheel_spanner: job.acc_wheel_spanner || job.accWheelSpanner || false,
        acc_radio: job.acc_radio || job.accRadio || false,
        acc_side_mirrors: job.acc_side_mirrors || job.accSideMirrors || false,
        acc_headrests: job.acc_headrests || job.accHeadrests || false,
        acc_toolkit: job.acc_toolkit || job.accToolkit || false,
        acc_first_aid_kit: job.acc_first_aid_kit || job.accFirstAidKit || false,
        acc_number_plates: job.acc_number_plates || job.accNumberPlates || false,
        accessories_notes: job.accessories_notes || job.accessoriesNotes || '',
      });
      setSelectedClient(null);
      setSelectedVehicle(null);
      setClientLockedByVehicle(false);
      setQuery('');
    } else {
      // Reset form for new job
      setFormData({
        clientName: '',
        clientPhone: '',
        clientAddress: '',
        plateNumber: '',
        brand: '',
        model: '',
        color: '',
        manufactureYear: '',
        mileage: '',
        engineNumberOrType: '',
        chassisNumber: '',
        problemDescription: '',
        acc_spare_wheel: false,
        acc_jack: false,
        acc_wheel_spanner: false,
        acc_radio: false,
        acc_side_mirrors: false,
        acc_headrests: false,
        acc_toolkit: false,
        acc_first_aid_kit: false,
        acc_number_plates: false,
        accessories_notes: '',
      });
      setSelectedClient(null);
      setSelectedVehicle(null);
      setClientLockedByVehicle(false);
      setQuery('');
    }
  }, [job, isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      // When an existing client/vehicle is selected, send their IDs so backend
      // can enforce 1 vehicle – 1 client and reuse existing records
      clientId: selectedClient?.id || null,
      vehicleId: selectedVehicle?.id || null,
    };
    onSubmit(payload);
  };

  const handleClientSelect = (client) => {
    setSelectedClient(client);
    setSelectedVehicle(null);
    setClientLockedByVehicle(false);
    setQuery(`${client.name} (${client.phone})`);

    // Auto-fill client fields
    setFormData(prev => ({
      ...prev,
      clientName: client.name || '',
      clientPhone: client.phone || '',
      clientAddress: client.address || '',
    }));
  };

  const handleVehicleSelect = (vehicle) => {
    setSelectedVehicle(vehicle);
    const client = vehicle.client || selectedClient;
    if (client) {
      setSelectedClient(client);
      setClientLockedByVehicle(true);
    }
    setQuery(vehicle.plate_number);

    // Auto-fill vehicle fields
    setFormData(prev => ({
      ...prev,
      plateNumber: vehicle.plate_number || '',
      brand: vehicle.brand || '',
      model: vehicle.model || '',
      color: vehicle.color || '',
      manufactureYear: vehicle.manufacture_year || '',
      mileage: vehicle.mileage || '',
      engineNumberOrType: vehicle.engine_number_or_type || '',
      chassisNumber: vehicle.chassis_number || '',
      // Also auto-fill client from vehicle's client if present
      clientName: client?.name || prev.clientName,
      clientPhone: client?.phone || prev.clientPhone,
      clientAddress: client?.address || prev.clientAddress,
    }));
  };

  const handleUseNewClientAndVehicle = () => {
    setSelectedClient(null);
    setSelectedVehicle(null);
    setClientLockedByVehicle(false);
    setQuery('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={job ? 'Edit Job' : 'Create New Job'}
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading} disabled={loading}>
            {job ? 'Update Job' : 'Create Job'}
          </Button>
        </>
      }
    >
      <form id="job-form" onSubmit={handleSubmit} className="space-y-6">
        {error && <ErrorMessage error={error} />}

        {/* Client & Vehicle Search */}
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Search Client or Vehicle
          </h3>
          <Input
            label="Type name, phone, or plate number"
            name="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Start typing to search existing clients or vehicles..."
          />
          {searchError && (
            <p className="text-sm text-red-600">
              {searchError}
            </p>
          )}
          {searchLoading && (
            <p className="text-sm text-gray-500">
              Searching...
            </p>
          )}

          {!searchLoading && query.trim() && (searchResults.clients.length > 0 || searchResults.vehicles.length > 0) && (
            <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg bg-white shadow-sm p-2 space-y-3">
              {searchResults.clients.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                    Clients
                  </h4>
                  <ul className="space-y-1">
                    {searchResults.clients.map((client) => (
                      <li key={client.id}>
                        <button
                          type="button"
                          onClick={() => handleClientSelect(client)}
                          className="w-full text-left px-2 py-1.5 rounded-md hover:bg-primary/5 text-sm"
                        >
                          <div className="font-medium text-gray-800">
                            {client.name}{' '}
                            <span className="text-xs text-gray-500">
                              ({client.phone})
                            </span>
                          </div>
                          <div className="text-xs text-gray-500">
                            {client.address}
                          </div>
                          {client.vehicles && client.vehicles.length > 0 && (
                            <div className="text-xs text-gray-500 mt-0.5">
                              {client.vehicles.length} vehicle
                              {client.vehicles.length > 1 ? 's' : ''}
                            </div>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {searchResults.vehicles.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                    Vehicles
                  </h4>
                  <ul className="space-y-1">
                    {searchResults.vehicles.map((vehicle) => (
                      <li key={vehicle.id}>
                        <button
                          type="button"
                          onClick={() => handleVehicleSelect(vehicle)}
                          className="w-full text-left px-2 py-1.5 rounded-md hover:bg-primary/5 text-sm"
                        >
                          <div className="font-medium text-gray-800">
                            {vehicle.plate_number}{' '}
                            <span className="text-xs text-gray-500">
                              {vehicle.brand} {vehicle.model}
                            </span>
                          </div>
                          {vehicle.client && (
                            <div className="text-xs text-gray-500">
                              {vehicle.client.name} ({vehicle.client.phone})
                            </div>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
            {selectedClient && !clientLockedByVehicle && (
              <span className="px-2 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
                Selected client: {selectedClient.name} ({selectedClient.phone})
              </span>
            )}
            {selectedVehicle && (
              <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Selected vehicle: {selectedVehicle.plate_number}
              </span>
            )}
            {clientLockedByVehicle && selectedClient && (
              <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                Client is locked to selected vehicle (1 vehicle – 1 client)
              </span>
            )}
            {(selectedClient || selectedVehicle) && (
              <button
                type="button"
                onClick={handleUseNewClientAndVehicle}
                className="underline text-primary hover:text-primary-dark"
              >
                Create new client + vehicle instead
              </button>
            )}
          </div>
        </div>

        {/* Client Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Client Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Client Name"
              name="clientName"
              value={formData.clientName}
              onChange={handleInputChange}
              required
              disabled={clientLockedByVehicle}
            />
            <Input
              label="Client Phone"
              name="clientPhone"
              value={formData.clientPhone}
              onChange={handleInputChange}
              required
              disabled={clientLockedByVehicle}
            />
          </div>
          <Input
            label="Client Address"
            name="clientAddress"
            value={formData.clientAddress}
            onChange={handleInputChange}
            disabled={clientLockedByVehicle}
          />
        </div>

        {/* Existing vehicles for selected client */}
        {selectedClient && selectedClient.vehicles && selectedClient.vehicles.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-800">
              Existing vehicles for this client
            </h3>
            <div className="flex flex-wrap gap-2">
              {selectedClient.vehicles.map((vehicle) => (
                <button
                  key={vehicle.id}
                  type="button"
                  onClick={() => handleVehicleSelect({ ...vehicle, client: selectedClient })}
                  className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-left text-sm hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  <div className="font-medium text-gray-800">
                    {vehicle.plate_number}
                  </div>
                  <div className="text-xs text-gray-500">
                    {vehicle.brand} {vehicle.model} · {vehicle.color}
                  </div>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500">
              Select a vehicle above to auto-fill its details, or leave unselected and fill in a new
              vehicle for this client.
            </p>
          </div>
        )}

        {/* Vehicle Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Vehicle Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Plate Number"
              name="plateNumber"
              value={formData.plateNumber}
              onChange={handleInputChange}
              required
              // Plate is still editable even when a client is locked; if a vehicle is selected,
              // the main safety comes from sending vehicleId and backend enforcing 1 vehicle – 1 client.
            />
            <Input
              label="Brand"
              name="brand"
              value={formData.brand}
              onChange={handleInputChange}
              required
            />
            <Input
              label="Model"
              name="model"
              value={formData.model}
              onChange={handleInputChange}
              required
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Color"
              name="color"
              value={formData.color}
              onChange={handleInputChange}
              required
            />
            <Input
              label="Manufacture Year"
              name="manufactureYear"
              type="number"
              value={formData.manufactureYear}
              onChange={handleInputChange}
              min="1900"
              max="2100"
              step="1000"
              required
            />
            <Input
              label="Mileage"
              name="mileage"
              type="number"
              value={formData.mileage}
              onChange={handleInputChange}
              min="0"
              step="1000"
              required
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Engine Number/Type"
              name="engineNumberOrType"
              value={formData.engineNumberOrType}
              onChange={handleInputChange}
              required
            />
            <Input
              label="Chassis Number"
              name="chassisNumber"
              value={formData.chassisNumber}
              onChange={handleInputChange}
              required
            />
          </div>
        </div>

        {/* Customer Complaint */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Customer Complaint
          </h3>
          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Customer Complaint <span className="text-red-500">*</span>
            </label>
            <textarea
              name="problemDescription"
              value={formData.problemDescription}
              onChange={handleInputChange}
              rows="4"
              required
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>
        </div>

        {/* Accessories - captured by Receptionist, stored on jobs as before */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b border-gray-200 pb-2">
            Accessories Checklist
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { key: 'acc_spare_wheel', label: 'Spare Wheel' },
              { key: 'acc_jack', label: 'Jack' },
              { key: 'acc_wheel_spanner', label: 'Wheel Spanner' },
              { key: 'acc_radio', label: 'Radio' },
              { key: 'acc_side_mirrors', label: 'Side Mirrors' },
              { key: 'acc_headrests', label: 'Headrests' },
              { key: 'acc_toolkit', label: 'Toolkit' },
              { key: 'acc_first_aid_kit', label: 'First Aid Kit' },
              { key: 'acc_number_plates', label: 'Number Plates' },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name={key}
                  checked={!!formData[key]}
                  onChange={(e) =>
                    setFormData(prev => ({
                      ...prev,
                      [key]: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Accessories Notes
            </label>
            <textarea
              name="accessories_notes"
              value={formData.accessories_notes}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder="Additional notes about accessories..."
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
