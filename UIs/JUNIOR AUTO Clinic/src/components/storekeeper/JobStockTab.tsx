import { useState } from 'react';
import { Job } from '../ReceptionistDashboard';
import { StockItem, JobStockLine } from '../StoreKeeperDashboard';
import { Check, AlertCircle, Package } from 'lucide-react';

interface JobStockTabProps {
  jobs: Job[];
  stockItems: StockItem[];
  jobStockLines: JobStockLine[];
  onIssueToJob: (jobId: string, issue: { 
    itemName: string; 
    source: 'STOCK' | 'OUTSIDE'; 
    quantity: number; 
    unitPrice: number;
    itemId?: string;
  }) => void;
  onMarkStockConfirmed: (jobId: string) => void;
}

export function JobStockTab({ 
  jobs, 
  stockItems, 
  jobStockLines, 
  onIssueToJob,
  onMarkStockConfirmed 
}: JobStockTabProps) {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    source: 'STOCK' as 'STOCK' | 'OUTSIDE',
    stockItemId: '',
    outsideItemName: '',
    outsideUnitPrice: '',
    quantity: ''
  });
  const [error, setError] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const selectedJob = jobs.find(j => j.id === selectedJobId);
  const jobStock = jobStockLines.filter(jsl => jsl.jobId === selectedJobId);

  const handleIssueStock = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedJobId || !selectedJob) {
      setError('No job selected');
      return;
    }

    if (selectedJob.status !== 'AWAITING_STOCK') {
      setError('Can only issue stock to jobs with AWAITING_STOCK status');
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (quantity < 1) {
      setError('Quantity must be at least 1');
      return;
    }

    if (formData.source === 'STOCK') {
      if (!formData.stockItemId) {
        setError('Please select a stock item');
        return;
      }

      const item = stockItems.find(i => i.id === formData.stockItemId);
      if (!item) {
        setError('Item not found');
        return;
      }

      if (item.balance < quantity) {
        setError(`Insufficient stock. Available: ${item.balance}`);
        return;
      }

      onIssueToJob(selectedJobId, {
        itemName: item.name,
        source: 'STOCK',
        quantity,
        unitPrice: item.unitPrice,
        itemId: item.id
      });
    } else {
      // OUTSIDE
      if (!formData.outsideItemName || !formData.outsideUnitPrice) {
        setError('Please fill in all outside item fields');
        return;
      }

      const unitPrice = parseFloat(formData.outsideUnitPrice);
      if (unitPrice <= 0) {
        setError('Unit price must be greater than 0');
        return;
      }

      onIssueToJob(selectedJobId, {
        itemName: formData.outsideItemName,
        source: 'OUTSIDE',
        quantity,
        unitPrice
      });
    }

    // Reset form
    setFormData({
      source: 'STOCK',
      stockItemId: '',
      outsideItemName: '',
      outsideUnitPrice: '',
      quantity: ''
    });
  };

  const handleMarkConfirmed = () => {
    if (selectedJobId) {
      onMarkStockConfirmed(selectedJobId);
      setShowConfirmDialog(false);
    }
  };

  const getStatusBadge = (status: Job['status']) => {
    const badges = {
      OPEN: 'bg-green-100 text-green-700',
      INSPECTED: 'bg-blue-100 text-blue-700',
      AWAITING_STOCK: 'bg-yellow-100 text-yellow-700',
      STOCK_CONFIRMED: 'bg-orange-100 text-orange-700',
      INVOICED: 'bg-purple-100 text-purple-700',
      PARTIALLY_PAID: 'bg-pink-100 text-pink-700',
      PAID: 'bg-teal-100 text-teal-700'
    };

    const labels = {
      OPEN: 'Open',
      INSPECTED: 'Inspected',
      AWAITING_STOCK: 'Awaiting Stock',
      STOCK_CONFIRMED: 'Stock Confirmed',
      INVOICED: 'Invoiced',
      PARTIALLY_PAID: 'Partially Paid',
      PAID: 'Paid'
    };

    return (
      <span className={`px-2.5 py-1 rounded-lg text-xs ${badges[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const selectedStockItem = stockItems.find(i => i.id === formData.stockItemId);
  const canIssueStock = selectedJob?.status === 'AWAITING_STOCK';

  return (
    <div className="h-full flex">
      {/* Left: Job List */}
      <div className="w-96 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-gray-800">Jobs</h2>
          <p className="text-sm text-gray-500 mt-0.5">Select a job to manage stock</p>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {jobs.map(job => (
            <button
              key={job.id}
              onClick={() => setSelectedJobId(job.id)}
              className={`w-full text-left p-4 rounded-lg border transition-all ${
                selectedJobId === job.id
                  ? 'bg-[#e4f6de] border-[#267c38] shadow-sm'
                  : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="font-medium text-gray-800">{job.id}</div>
                {getStatusBadge(job.status)}
              </div>
              <div className="text-sm text-gray-600 mb-1">{job.clientName}</div>
              <div className="text-sm text-gray-500">{job.plateNumber}</div>
              <div className="text-xs text-gray-400 mt-2">
                {job.brand} {job.model}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Job Stock Details */}
      <div className="flex-1 flex flex-col">
        {selectedJob ? (
          <>
            {/* Job Summary */}
            <div className="bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-gray-800">{selectedJob.id}</h2>
                    {getStatusBadge(selectedJob.status)}
                  </div>
                  <div className="text-sm text-gray-600">
                    {selectedJob.plateNumber} • {selectedJob.brand} {selectedJob.model}
                  </div>
                </div>
                {selectedJob.status === 'AWAITING_STOCK' && (
                  <button
                    onClick={() => setShowConfirmDialog(true)}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    Mark Stock Confirmed
                  </button>
                )}
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Issue Stock Form */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                  <h3 className="text-gray-800 mb-4">Issue Stock to Job</h3>

                  {!canIssueStock && (
                    <div className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-amber-800 font-medium">
                          Stock issuance not available
                        </p>
                        <p className="text-sm text-amber-700 mt-1">
                          This job must have status "AWAITING_STOCK" to issue stock items.
                        </p>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleIssueStock} className="space-y-5">
                    {error && (
                      <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-700">{error}</p>
                      </div>
                    )}

                    {/* Source Selection */}
                    <div>
                      <label className="block text-sm text-gray-700 mb-3">
                        Source <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, source: 'STOCK' })}
                          disabled={!canIssueStock}
                          className={`px-4 py-2.5 rounded-lg text-sm transition-all ${
                            formData.source === 'STOCK'
                              ? 'bg-green-100 text-green-700 ring-2 ring-green-200'
                              : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          From Stock
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, source: 'OUTSIDE' })}
                          disabled={!canIssueStock}
                          className={`px-4 py-2.5 rounded-lg text-sm transition-all ${
                            formData.source === 'OUTSIDE'
                              ? 'bg-green-100 text-green-700 ring-2 ring-green-200'
                              : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          Outside Source
                        </button>
                      </div>
                    </div>

                    {/* Conditional Fields */}
                    {formData.source === 'STOCK' ? (
                      <div>
                        <label className="block text-sm text-gray-700 mb-2">
                          Stock Item <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={formData.stockItemId}
                          onChange={(e) => setFormData({ ...formData, stockItemId: e.target.value })}
                          disabled={!canIssueStock}
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          required
                        >
                          <option value="">Select an item...</option>
                          {stockItems.map(item => (
                            <option key={item.id} value={item.id}>
                              {item.name} (Balance: {item.balance}, Price: {item.unitPrice.toLocaleString()} RWF)
                            </option>
                          ))}
                        </select>
                        {selectedStockItem && (
                          <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                            <div className="grid grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Balance:</span>
                                <span className="ml-2 font-medium text-gray-800">{selectedStockItem.balance}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Unit Price:</span>
                                <span className="ml-2 font-medium text-gray-800">{selectedStockItem.unitPrice.toLocaleString()} RWF</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Category:</span>
                                <span className="ml-2 font-medium text-gray-800">{selectedStockItem.category}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-gray-700 mb-2">
                            Item Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={formData.outsideItemName}
                            onChange={(e) => setFormData({ ...formData, outsideItemName: e.target.value })}
                            placeholder="e.g., Custom Part"
                            disabled={!canIssueStock}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-gray-700 mb-2">
                            Unit Price (RWF) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            value={formData.outsideUnitPrice}
                            onChange={(e) => setFormData({ ...formData, outsideUnitPrice: e.target.value })}
                            placeholder="0"
                            step="0.01"
                            min="0"
                            disabled={!canIssueStock}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            required
                          />
                        </div>
                      </div>
                    )}

                    {/* Quantity */}
                    <div>
                      <label className="block text-sm text-gray-700 mb-2">
                        Quantity <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.quantity}
                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                        placeholder="0"
                        min="1"
                        disabled={!canIssueStock}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        required
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={!canIssueStock}
                      className="w-full px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#267c38]"
                    >
                      Issue to Job
                    </button>
                  </form>
                </div>

                {/* Job Stock Lines */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-gray-800">Issued Stock</h3>
                  </div>

                  {jobStock.length === 0 ? (
                    <div className="p-12 text-center">
                      <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No stock issued yet</p>
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left px-6 py-3 text-xs text-gray-600">Item</th>
                          <th className="text-left px-6 py-3 text-xs text-gray-600">Source</th>
                          <th className="text-right px-6 py-3 text-xs text-gray-600">Qty</th>
                          <th className="text-right px-6 py-3 text-xs text-gray-600">Unit Price</th>
                          <th className="text-left px-6 py-3 text-xs text-gray-600">Updated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {jobStock.map(line => (
                          <tr key={line.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <span className="text-sm text-gray-800">{line.itemName}</span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-1 rounded-lg text-xs ${
                                line.source === 'STOCK'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-purple-100 text-purple-700'
                              }`}>
                                {line.source}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span className="text-sm text-gray-800">{line.quantity}</span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span className="text-sm text-gray-800">{line.unitPrice.toLocaleString()} RWF</span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-sm text-gray-500">{formatDate(line.updatedAt)}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Select a job to manage stock</p>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="p-6">
              <h3 className="text-gray-800 mb-2">Confirm Stock Status</h3>
              <p className="text-sm text-gray-600 mb-6">
                Are you sure you want to mark stock as confirmed for <strong>{selectedJob?.id}</strong>? 
                This will update the job status to "STOCK_CONFIRMED".
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirmDialog(false)}
                  className="flex-1 px-4 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleMarkConfirmed}
                  className="flex-1 px-4 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
