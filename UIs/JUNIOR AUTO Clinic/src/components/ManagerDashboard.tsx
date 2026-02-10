import { useState } from 'react';
import { JobsList } from './manager/JobsList';
import { JobDetailView } from './manager/JobDetailView';
import { Job } from './ReceptionistDashboard';
import dashboardLogo from 'figma:asset/126258199b906e09f9f2d7c5b38ec3aa0b865e19.png';
import type { Quotation } from '../App';

interface ManagerDashboardProps {
  jobs: Job[];
  onUpdateJob: (jobId: string, updates: Partial<Job>) => void;
  getQuotationForJob: (jobId: string) => Quotation | null;
  onUpdateQuotation: (jobId: string, updater: (current: Quotation | null) => Quotation) => void;
  onLogout: () => void;
}

export function ManagerDashboard({ jobs, onUpdateJob, getQuotationForJob, onUpdateQuotation, onLogout }: ManagerDashboardProps) {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(
    jobs.length > 0 ? jobs[0].id : null
  );

  const selectedJob = jobs.find(job => job.id === selectedJobId);

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={dashboardLogo} alt="J.A.C" className="h-10 w-10" />
          <div>
            <h1 className="text-gray-800">Manager Dashboard</h1>
            <p className="text-xs text-gray-500 mt-0.5">Job inspection & workflow</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          {/* Status Legend */}
          <div className="flex items-center gap-4 text-xs text-gray-600">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
              <span>Open</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
              <span>Inspected</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
              <span>Awaiting Stock</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div>
              <span>Confirmed</span>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Jobs Navigation - Left */}
        <JobsList
          jobs={jobs}
          selectedJobId={selectedJobId}
          onSelectJob={setSelectedJobId}
        />

        {/* Job Workspace - Right */}
        {selectedJob ? (
          <JobDetailView
            job={selectedJob}
            onUpdateJob={(updates) => onUpdateJob(selectedJob.id, updates)}
            quotation={getQuotationForJob(selectedJob.id)}
            onUpdateQuotation={(updater) => onUpdateQuotation(selectedJob.id, updater)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            No job selected
          </div>
        )}
      </div>
    </div>
  );
}
