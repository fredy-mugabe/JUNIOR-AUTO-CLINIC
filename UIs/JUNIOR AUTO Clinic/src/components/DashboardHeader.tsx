import dashboardLogo from 'figma:asset/126258199b906e09f9f2d7c5b38ec3aa0b865e19.png';
import { Job } from './ReceptionistDashboard';

interface DashboardHeaderProps {
  jobs: Job[];
  onNewJob: () => void;
  onLogout: () => void;
}

export function DashboardHeader({ jobs, onNewJob, onLogout }: DashboardHeaderProps) {
  const openJobs = jobs.filter(job => job.status === 'OPEN').length;
  const inProgressJobs = jobs.filter(job => 
    ['INSPECTED', 'AWAITING_STOCK', 'STOCK_CONFIRMED'].includes(job.status)
  ).length;
  const completedJobs = jobs.filter(job => job.status === 'PAID').length;

  return (
    <div className="mb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <img src={dashboardLogo} alt="J.A.C" className="h-14 w-14" />
          <div>
            <h1 className="text-gray-800">Receptionist Dashboard</h1>
            <p className="text-sm text-gray-500 mt-0.5">Manage all service jobs</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onNewJob}
            className="px-5 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] active:bg-[#1a5527] transition-colors"
          >
            New Job
          </button>
          <button
            onClick={onLogout}
            className="px-5 py-2.5 bg-white text-gray-700 rounded-lg border border-gray-200 hover:bg-gray-50 active:bg-gray-100 transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">Total Jobs</div>
          <div className="text-gray-800">{jobs.length}</div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">Open</div>
          <div className="text-green-700">{openJobs}</div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">In Progress</div>
          <div className="text-blue-700">{inProgressJobs}</div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">Completed</div>
          <div className="text-teal-700">{completedJobs}</div>
        </div>
      </div>
    </div>
  );
}
