import { useState } from 'react';
import { Job } from '../ReceptionistDashboard';
import { JobCosting } from '../AccountantDashboard';
import { Calculator, FileText, Loader2 } from 'lucide-react';

interface JobCostingTabProps {
  jobs: Job[];
  costings: JobCosting[];
  onSaveCosting: (costing: JobCosting) => void;
  onGenerateInvoice: (jobId: string, total: number) => void;
}

export function JobCostingTab({ jobs, costings, onSaveCosting, onGenerateInvoice }: JobCostingTabProps) {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | Job['status']>('all');
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);

  // Filter jobs by costing-relevant statuses
  const costingStatuses: Job['status'][] = ['STOCK_CONFIRMED', 'INVOICED', 'PARTIALLY_PAID', 'PAID'];
  const filteredJobs = jobs.filter(job => {
    const isRelevantStatus = costingStatuses.includes(job.status);
    const matchesFilter = statusFilter === 'all' || job.status === statusFilter;
    return isRelevantStatus && matchesFilter;
  });

  const selectedJob = selectedJobId ? jobs.find(j => j.id === selectedJobId) : null;
  const existingCosting = selectedJobId ? costings.find(c => c.jobId === selectedJobId) : null;

  // Form state
  const [formData, setFormData] = useState<JobCosting>({
    jobId: '',
    labourMode: 'hourly',
    labourHours: 0,
    labourRate: 15000,
    fixedLabour: 0,
    outsideCost: 0,
    outsideCostDescription: ''
  });

  // Update form when job is selected
  const handleJobSelect = (jobId: string) => {
    setSelectedJobId(jobId);
    const existing = costings.find(c => c.jobId === jobId);
    if (existing) {
      setFormData(existing);
    } else {
      setFormData({
        jobId,
        labourMode: 'hourly',
        labourHours: 0,
        labourRate: 15000,
        fixedLabour: 0,
        outsideCost: 0,
        outsideCostDescription: ''
      });
    }
  };

  const handleSave = async () => {
    if (!selectedJob) return;

    // Validation
    if (formData.outsideCost > 0 && !formData.outsideCostDescription.trim()) {
      alert('Please provide a description for outside costs');
      return;
    }

    setIsSaving(true);
    // Simulate save delay
    await new Promise(resolve => setTimeout(resolve, 500));
    onSaveCosting(formData);
    setIsSaving(false);
  };

  const handleGenerateInvoice = async () => {
    if (!selectedJob || selectedJob.status !== 'STOCK_CONFIRMED') return;

    // Calculate total
    let labourCost = 0;
    if (formData.labourMode === 'hourly') {
      labourCost = (formData.labourHours || 0) * (formData.labourRate || 0);
    } else {
      labourCost = formData.fixedLabour || 0;
    }

    // Get stock items total from job (would come from job stock lines in real app)
    const stockTotal = 50000; // Mock value

    const grandTotal = stockTotal + labourCost + formData.outsideCost;

    setIsGeneratingInvoice(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    onGenerateInvoice(selectedJob.id, grandTotal);
    setIsGeneratingInvoice(false);
  };

  const calculateLabourCost = () => {
    if (formData.labourMode === 'hourly') {
      return (formData.labourHours || 0) * (formData.labourRate || 0);
    }
    return formData.fixedLabour || 0;
  };

  const getStatusBadge = (status: Job['status']) => {
    const badges = {
      STOCK_CONFIRMED: 'bg-orange-100 text-orange-700',
      INVOICED: 'bg-purple-100 text-purple-700',
      PARTIALLY_PAID: 'bg-pink-100 text-pink-700',
      PAID: 'bg-teal-100 text-teal-700'
    };

    const labels = {
      STOCK_CONFIRMED: 'Stock Confirmed',
      INVOICED: 'Invoiced',
      PARTIALLY_PAID: 'Partially Paid',
      PAID: 'Paid'
    };

    return (
      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${badges[status as keyof typeof badges]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  return (
    <div className="h-full flex bg-gray-50">
      {/* Left Panel - Jobs List */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-4 border-b border-gray-200">
          <h3 className="text-sm text-gray-600 mb-3">Filter by Status</h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          >
            <option value="all">All Statuses</option>
            <option value="STOCK_CONFIRMED">Stock Confirmed</option>
            <option value="INVOICED">Invoiced</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="PAID">Paid</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredJobs.map(job => (
            <button
              key={job.id}
              onClick={() => handleJobSelect(job.id)}
              className={`w-full text-left p-3 rounded-lg transition-all ${
                selectedJobId === job.id
                  ? 'bg-[#e4f6de] ring-2 ring-[#267c38]'
                  : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="font-medium text-gray-800 text-sm">{job.id}</div>
                {getStatusBadge(job.status)}
              </div>
              <div className="text-sm text-gray-600 mb-1">{job.clientName}</div>
              <div className="text-xs text-gray-500">{job.plateNumber}</div>
            </button>
          ))}
          {filteredJobs.length === 0 && (
            <div className="text-center py-12">
              <Calculator className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">No jobs to cost</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Costing Form */}
      <div className="flex-1 overflow-y-auto">
        {selectedJob ? (
          <div className="max-w-3xl mx-auto p-6 space-y-6">
            {/* Job Summary Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-gray-800">Job Summary</h2>
                {getStatusBadge(selectedJob.status)}
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-500 mb-1">Job ID</div>
                  <div className="text-gray-800 font-medium">{selectedJob.id}</div>
                </div>
                <div>
                  <div className="text-gray-500 mb-1">Vehicle</div>
                  <div className="text-gray-800 font-medium">{selectedJob.plateNumber}</div>
                </div>
                <div>
                  <div className="text-gray-500 mb-1">Client</div>
                  <div className="text-gray-800 font-medium">{selectedJob.clientName}</div>
                </div>
                <div>
                  <div className="text-gray-500 mb-1">Current Status</div>
                  <div className="text-gray-800 font-medium">
                    {selectedJob.status.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>
            </div>

            {/* Labour Cost Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-gray-800 mb-4">Labour Cost</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-2">
                    Calculation Mode <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.labourMode}
                    onChange={(e) => setFormData({ ...formData, labourMode: e.target.value as 'hourly' | 'fixed' })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="hourly">Hourly (Hours × Rate)</option>
                    <option value="fixed">Fixed Amount</option>
                  </select>
                </div>

                {formData.labourMode === 'hourly' ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-700 mb-2">
                        Labour Hours <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.labourHours || ''}
                        onChange={(e) => setFormData({ ...formData, labourHours: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-700 mb-2">
                        Hourly Rate (RWF) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.labourRate || ''}
                        onChange={(e) => setFormData({ ...formData, labourRate: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm text-gray-700 mb-2">
                      Fixed Labour Amount (RWF) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.fixedLabour || ''}
                      onChange={(e) => setFormData({ ...formData, fixedLabour: parseFloat(e.target.value) || 0 })}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                )}

                <div className="pt-3 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Labour Cost Total</span>
                    <span className="text-lg font-medium text-gray-800">
                      {calculateLabourCost().toLocaleString()} RWF
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Outside Costs Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-gray-800 mb-4">Outside Costs</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-2">
                    Outside Cost Amount (RWF)
                  </label>
                  <input
                    type="number"
                    value={formData.outsideCost || ''}
                    onChange={(e) => setFormData({ ...formData, outsideCost: parseFloat(e.target.value) || 0 })}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-700 mb-2">
                    Description {formData.outsideCost > 0 && <span className="text-red-500">*</span>}
                  </label>
                  <textarea
                    value={formData.outsideCostDescription}
                    onChange={(e) => setFormData({ ...formData, outsideCostDescription: e.target.value })}
                    placeholder="e.g., Brake disc resurfacing, Specialized welding..."
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                  />
                  {formData.outsideCost > 0 && !formData.outsideCostDescription.trim() && (
                    <p className="mt-1.5 text-xs text-red-600">Description required when cost is greater than zero</p>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex gap-3">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 px-4 py-3 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Costs'
                  )}
                </button>
                <button
                  onClick={handleGenerateInvoice}
                  disabled={selectedJob.status !== 'STOCK_CONFIRMED' || isGeneratingInvoice}
                  className="flex-1 px-4 py-3 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isGeneratingInvoice ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4" />
                      Generate Invoice
                    </>
                  )}
                </button>
              </div>
              {selectedJob.status !== 'STOCK_CONFIRMED' && (
                <p className="mt-3 text-xs text-gray-500 text-center">
                  Invoice can only be generated when job status is "Stock Confirmed"
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <Calculator className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-1">Select a job to start costing</p>
              <p className="text-sm text-gray-400">Choose from the list on the left</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}