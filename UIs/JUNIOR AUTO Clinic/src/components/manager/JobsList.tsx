import { useState } from 'react';
import { Search } from 'lucide-react';
import { Job, JobStatus } from '../ReceptionistDashboard';

interface JobsListProps {
  jobs: Job[];
  selectedJobId: string | null;
  onSelectJob: (jobId: string) => void;
}

const STATUS_CONFIG: Record<JobStatus, { bgColor: string; dotColor: string }> = {
  OPEN: { bgColor: 'bg-green-50', dotColor: 'bg-green-500' },
  INSPECTED: { bgColor: 'bg-blue-50', dotColor: 'bg-blue-500' },
  AWAITING_STOCK: { bgColor: 'bg-yellow-50', dotColor: 'bg-yellow-500' },
  STOCK_CONFIRMED: { bgColor: 'bg-orange-50', dotColor: 'bg-orange-500' },
  INVOICED: { bgColor: 'bg-purple-50', dotColor: 'bg-purple-500' },
  PARTIALLY_PAID: { bgColor: 'bg-pink-50', dotColor: 'bg-pink-500' },
  PAID: { bgColor: 'bg-teal-50', dotColor: 'bg-teal-500' }
};

export function JobsList({ jobs, selectedJobId, onSelectJob }: JobsListProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredJobs = jobs.filter(job =>
    job.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.plateNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <aside className="w-80 bg-white border-r border-gray-200 flex flex-col">
      {/* Search */}
      <div className="p-4 border-b border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search jobs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          />
        </div>
      </div>

      {/* Jobs List */}
      <div className="flex-1 overflow-y-auto">
        {filteredJobs.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No jobs found
          </div>
        ) : (
          <div className="p-2">
            {filteredJobs.map((job) => {
              const config = STATUS_CONFIG[job.status];
              const isSelected = job.id === selectedJobId;

              return (
                <button
                  key={job.id}
                  onClick={() => onSelectJob(job.id)}
                  className={`w-full text-left p-3 rounded-lg mb-1 transition-all ${
                    isSelected
                      ? 'bg-green-50 ring-2 ring-green-200'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-sm text-gray-800">{job.id}</span>
                    <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full ${config.bgColor}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${config.dotColor}`}></div>
                    </div>
                  </div>
                  <div className="text-sm text-gray-800 mb-1">{job.clientName}</div>
                  <div className="text-xs text-gray-500">{job.plateNumber}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
