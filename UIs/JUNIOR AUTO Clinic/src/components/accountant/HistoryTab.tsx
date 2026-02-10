import { useState } from 'react';
import { Job } from '../ReceptionistDashboard';
import { FileSpreadsheet, FileText, Trash2, Download, Settings, AlertTriangle } from 'lucide-react';

interface HistoryTabProps {
  jobs: Job[];
}

interface ColumnConfig {
  key: keyof Job | 'createdAt';
  label: string;
  visible: boolean;
}

export function HistoryTab({ jobs }: HistoryTabProps) {
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [excludeOutside, setExcludeOutside] = useState(false);
  const [showColumnConfig, setShowColumnConfig] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [columns, setColumns] = useState<ColumnConfig[]>([
    { key: 'id', label: 'Job ID', visible: true },
    { key: 'clientName', label: 'Client', visible: true },
    { key: 'vehiclePlate', label: 'Plate', visible: true },
    { key: 'vehicleBrand', label: 'Brand', visible: true },
    { key: 'vehicleModel', label: 'Model', visible: true },
    { key: 'color', label: 'Color', visible: false },
    { key: 'year', label: 'Year', visible: false },
    { key: 'mileage', label: 'Mileage', visible: false },
    { key: 'status', label: 'Status', visible: true },
    { key: 'createdAt', label: 'Created', visible: true },
  ]);

  const toggleColumn = (key: keyof Job | 'createdAt') => {
    setColumns(prev => prev.map(col => 
      col.key === key ? { ...col, visible: !col.visible } : col
    ));
  };

  const handleExportExcel = () => {
    console.log('Exporting to Excel...');
    alert('Excel export functionality would generate a .xlsx file with visible columns');
  };

  const handleExportPDF = () => {
    console.log('Exporting to PDF...');
    alert('PDF export functionality would generate a formatted PDF report');
  };

  const handleDeleteHistory = () => {
    console.log('Deleting history...');
    setShowDeleteConfirm(false);
    alert('History deletion would remove all historical records (destructive action)');
  };

  // Filter jobs
  const filteredJobs = jobs.filter(job => {
    // Month filter (simplified - in real app would parse dates properly)
    const matchesMonth = monthFilter === 'all';
    
    // Status filter
    const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
    
    // Exclude outside filter (would check if job has outside items)
    const matchesOutside = !excludeOutside;
    
    return matchesMonth && matchesStatus && matchesOutside;
  });

  const visibleColumns = columns.filter(col => col.visible);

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
      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${badges[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const getCellValue = (job: Job, key: ColumnConfig['key']) => {
    if (key === 'createdAt') {
      // Mock created date
      return new Date().toLocaleDateString('en-US', { 
        year: 'numeric',
        month: 'short', 
        day: 'numeric'
      });
    }
    if (key === 'status') {
      return getStatusBadge(job.status);
    }
    return job[key as keyof Job] || '—';
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-gray-800">Job History</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Export and manage historical job records
            </p>
          </div>

          {/* Export Actions */}
          <div className="flex gap-2">
            <button
              onClick={handleExportExcel}
              className="px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export to Excel
            </button>
            <button
              onClick={handleExportPDF}
              className="px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Export to PDF
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2.5 bg-white text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Delete History
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-xs text-gray-600 mb-2">Month</label>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="all">All Months</option>
              <option value="2026-01">January 2026</option>
              <option value="2025-12">December 2025</option>
              <option value="2025-11">November 2025</option>
            </select>
          </div>

          <div className="flex-1">
            <label className="block text-xs text-gray-600 mb-2">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="INSPECTED">Inspected</option>
              <option value="AWAITING_STOCK">Awaiting Stock</option>
              <option value="STOCK_CONFIRMED">Stock Confirmed</option>
              <option value="INVOICED">Invoiced</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
            </select>
          </div>

          <div className="flex-1 flex items-end">
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
              <input
                type="checkbox"
                checked={excludeOutside}
                onChange={(e) => setExcludeOutside(e.target.checked)}
                className="w-4 h-4 text-[#267c38] border-gray-300 rounded focus:ring-green-500"
              />
              <span className="text-sm text-gray-700">Exclude Outside Items</span>
            </label>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => setShowColumnConfig(!showColumnConfig)}
              className="px-4 py-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Columns
            </button>
          </div>
        </div>

        {/* Column Visibility */}
        {showColumnConfig && (
          <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <h4 className="text-sm text-gray-700 mb-3">Show/Hide Columns</h4>
            <div className="grid grid-cols-5 gap-3">
              {columns.map(col => (
                <label key={col.key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={col.visible}
                    onChange={() => toggleColumn(col.key)}
                    className="w-4 h-4 text-[#267c38] border-gray-300 rounded focus:ring-green-500"
                  />
                  <span className="text-sm text-gray-700">{col.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {visibleColumns.map(col => (
                      <th key={col.key} className="text-left px-6 py-3 text-xs text-gray-600 whitespace-nowrap">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredJobs.map(job => (
                    <tr key={job.id} className="hover:bg-gray-50 transition-colors">
                      {visibleColumns.map(col => (
                        <td key={col.key} className="px-6 py-4 whitespace-nowrap">
                          {col.key === 'id' ? (
                            <span className="text-sm font-medium text-gray-800">{getCellValue(job, col.key)}</span>
                          ) : col.key === 'status' ? (
                            getCellValue(job, col.key)
                          ) : (
                            <span className="text-sm text-gray-600">{getCellValue(job, col.key)}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredJobs.length === 0 && (
              <div className="p-12 text-center">
                <Download className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 mb-2">No jobs match your filters</p>
                <p className="text-sm text-gray-400">Try adjusting your filter criteria</p>
              </div>
            )}
          </div>

          {/* Export Info */}
          {filteredJobs.length > 0 && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>{filteredJobs.length}</strong> jobs will be exported with <strong>{visibleColumns.length}</strong> columns visible.
                Only the selected columns will appear in the exported file.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-gray-800">Delete Job History</h3>
                  <p className="text-sm text-gray-500">This action cannot be undone</p>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-6">
                Are you sure you want to delete all job history? This will permanently remove all historical records from the system.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteHistory}
                  className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Delete History
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
