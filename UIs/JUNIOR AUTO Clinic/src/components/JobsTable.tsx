import { Job, JobStatus } from './ReceptionistDashboard';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';

export type SortField = 'id' | 'clientName' | 'plateNumber' | 'status' | 'createdDate';
export type SortDirection = 'asc' | 'desc';

interface JobsTableProps {
  jobs: Job[];
  onEditJob: (job: Job) => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
}

const STATUS_CONFIG: Record<JobStatus, { label: string; bgColor: string; textColor: string }> = {
  OPEN: { label: 'Open', bgColor: 'bg-green-100', textColor: 'text-green-700' },
  INSPECTED: { label: 'Inspected', bgColor: 'bg-blue-100', textColor: 'text-blue-700' },
  AWAITING_STOCK: { label: 'Awaiting Stock', bgColor: 'bg-yellow-100', textColor: 'text-yellow-700' },
  STOCK_CONFIRMED: { label: 'Stock Confirmed', bgColor: 'bg-orange-100', textColor: 'text-orange-700' },
  INVOICED: { label: 'Invoiced', bgColor: 'bg-purple-100', textColor: 'text-purple-700' },
  PARTIALLY_PAID: { label: 'Partially Paid', bgColor: 'bg-pink-100', textColor: 'text-pink-700' },
  PAID: { label: 'Paid', bgColor: 'bg-teal-100', textColor: 'text-teal-700' }
};

function StatusBadge({ status }: { status: JobStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex px-3 py-1 rounded-full text-sm ${config.bgColor} ${config.textColor}`}>
      {config.label}
    </span>
  );
}

interface SortableHeaderProps {
  field: SortField;
  label: string;
  currentField: SortField;
  currentDirection: SortDirection;
  onSort: (field: SortField) => void;
}

function SortableHeader({ field, label, currentField, currentDirection, onSort }: SortableHeaderProps) {
  const isActive = currentField === field;
  
  return (
    <button
      onClick={() => onSort(field)}
      className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors group"
    >
      {label}
      {isActive ? (
        currentDirection === 'asc' ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )
      ) : (
        <ChevronsUpDown className="w-4 h-4 opacity-0 group-hover:opacity-50 transition-opacity" />
      )}
    </button>
  );
}

export function JobsTable({ jobs, onEditJob, sortField, sortDirection, onSort }: JobsTableProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="px-6 py-4 text-left">
                <SortableHeader
                  field="id"
                  label="Job ID"
                  currentField={sortField}
                  currentDirection={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="px-6 py-4 text-left">
                <SortableHeader
                  field="clientName"
                  label="Client Name"
                  currentField={sortField}
                  currentDirection={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="px-6 py-4 text-left">
                <SortableHeader
                  field="plateNumber"
                  label="Plate Number"
                  currentField={sortField}
                  currentDirection={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="px-6 py-4 text-left">
                <SortableHeader
                  field="status"
                  label="Status"
                  currentField={sortField}
                  currentDirection={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="px-6 py-4 text-left">
                <SortableHeader
                  field="createdDate"
                  label="Created Date"
                  currentField={sortField}
                  currentDirection={sortDirection}
                  onSort={onSort}
                />
              </th>
              <th className="px-6 py-4 text-left text-sm text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  No jobs found
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-800">{job.id}</td>
                  <td className="px-6 py-4 text-gray-800">{job.clientName}</td>
                  <td className="px-6 py-4 text-gray-800">{job.plateNumber}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="px-6 py-4 text-gray-600">{formatDate(job.createdDate)}</td>
                  <td className="px-6 py-4">
                    {job.status === 'OPEN' && (
                      <button
                        onClick={() => onEditJob(job)}
                        className="text-[#267c38] hover:text-[#1f6630] transition-colors"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}