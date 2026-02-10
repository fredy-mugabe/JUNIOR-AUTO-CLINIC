import { useState, FormEvent, useEffect } from 'react';
import { X } from 'lucide-react';
import { Job } from './ReceptionistDashboard';

interface JobFormModalProps {
  job?: Job | null;
  onSubmit: (jobData: Omit<Job, 'id' | 'status' | 'createdDate'>) => void;
  onClose: () => void;
}

export function JobFormModal({ job, onSubmit, onClose }: JobFormModalProps) {
  const [formData, setFormData] = useState({
    clientName: '',
    clientPhone: '',
    clientAddress: '',
    plateNumber: '',
    brand: '',
    model: '',
    color: '',
    manufactureYear: new Date().getFullYear(),
    mileage: 0,
    engineNumber: '',
    chassisNumber: '',
    problemDescription: '',
    accessories: {
      spareWheel: false,
      jack: false,
      wheelSpanner: false,
      radio: false,
      sideMirrors: false,
      headrests: false,
      toolkit: false,
      firstAidKit: false,
      numberPlates: false
    },
    accessoriesNotes: ''
  });

  useEffect(() => {
    if (job) {
      setFormData({
        clientName: job.clientName,
        clientPhone: job.clientPhone,
        clientAddress: job.clientAddress || '',
        plateNumber: job.plateNumber,
        brand: job.brand,
        model: job.model,
        color: job.color,
        manufactureYear: job.manufactureYear,
        mileage: job.mileage,
        engineNumber: job.engineNumber,
        chassisNumber: job.chassisNumber,
        problemDescription: job.problemDescription,
        accessories: job.accessories || {
          spareWheel: false,
          jack: false,
          wheelSpanner: false,
          radio: false,
          sideMirrors: false,
          headrests: false,
          toolkit: false,
          firstAidKit: false,
          numberPlates: false
        },
        accessoriesNotes: job.accessoriesNotes || ''
      });
    }
  }, [job]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAccessoryChange = (key: keyof NonNullable<Job['accessories']>, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      accessories: {
        ...prev.accessories,
        [key]: checked,
      },
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-gray-800">{job ? 'Edit Job' : 'New Job'}</h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Client Information */}
          <div>
            <h3 className="text-gray-700 mb-4">Client Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Client Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.clientName}
                  onChange={(e) => handleChange('clientName', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Client Phone <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.clientPhone}
                  onChange={(e) => handleChange('clientPhone', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-700 mb-2">
                  Client Address
                </label>
                <input
                  type="text"
                  value={formData.clientAddress}
                  onChange={(e) => handleChange('clientAddress', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          {/* Vehicle Information */}
          <div>
            <h3 className="text-gray-700 mb-4">Vehicle Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Plate Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.plateNumber}
                  onChange={(e) => handleChange('plateNumber', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Brand <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.brand}
                  onChange={(e) => handleChange('brand', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Model <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.model}
                  onChange={(e) => handleChange('model', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Color <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.color}
                  onChange={(e) => handleChange('color', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Manufacture Year <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1900"
                  max="2100"
                  value={formData.manufactureYear}
                  onChange={(e) => handleChange('manufactureYear', parseInt(e.target.value))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Mileage <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.mileage}
                  onChange={(e) => handleChange('mileage', parseInt(e.target.value))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Engine Number / Type <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.engineNumber}
                  onChange={(e) => handleChange('engineNumber', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Chassis Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.chassisNumber}
                  onChange={(e) => handleChange('chassisNumber', e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          {/* Customer Complaint */}
          <div>
            <h3 className="text-gray-700 mb-4">Customer Complaint</h3>
            <label className="block text-sm text-gray-700 mb-2">
              Customer Complaint <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={formData.problemDescription}
              onChange={(e) => handleChange('problemDescription', e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
            />
          </div>

          {/* Accessories */}
          <div>
            <h3 className="text-gray-700 mb-4">Accessories at Check-In</h3>
            <p className="text-sm text-gray-500 mb-3">
              Record the accessories present on the vehicle when it arrives.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
              {[
                { key: 'spareWheel', label: 'Spare Wheel' },
                { key: 'jack', label: 'Jack' },
                { key: 'wheelSpanner', label: 'Wheel Spanner' },
                { key: 'radio', label: 'Radio' },
                { key: 'sideMirrors', label: 'Side Mirrors' },
                { key: 'headrests', label: 'Headrests' },
                { key: 'toolkit', label: 'Toolkit' },
                { key: 'firstAidKit', label: 'First Aid Kit' },
                { key: 'numberPlates', label: 'Number Plates' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={formData.accessories[item.key as keyof Job['accessories']]}
                    onChange={(e) =>
                      handleAccessoryChange(item.key as keyof Job['accessories'], e.target.checked)
                    }
                    className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-2 focus:ring-green-500"
                  />
                  <span className="text-sm text-gray-700">{item.label}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">
                Accessories Notes
              </label>
              <textarea
                rows={3}
                value={formData.accessoriesNotes}
                onChange={(e) => handleChange('accessoriesNotes', e.target.value)}
                placeholder="Any additional notes about accessories..."
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] active:bg-[#1a5527] transition-colors"
            >
              {job ? 'Update Job' : 'Create Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
