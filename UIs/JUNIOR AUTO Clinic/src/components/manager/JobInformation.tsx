import { Job } from '../ReceptionistDashboard';

interface JobInformationProps {
  job: Job;
}

export function JobInformation({ job }: JobInformationProps) {
  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-gray-800 mb-6">Job Summary</h2>
        
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm text-gray-500 mb-1">Job ID</label>
            <div className="text-gray-800">{job.id}</div>
          </div>
          
          <div>
            <label className="block text-sm text-gray-500 mb-1">Status</label>
            <div className="text-gray-800">{job.status.replace(/_/g, ' ')}</div>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Client Name</label>
            <div className="text-gray-800">{job.clientName}</div>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Phone</label>
            <div className="text-gray-800">{job.clientPhone}</div>
          </div>

          {job.clientAddress && (
            <div className="col-span-2">
              <label className="block text-sm text-gray-500 mb-1">Address</label>
              <div className="text-gray-800">{job.clientAddress}</div>
            </div>
          )}
        </div>
      </div>

      {/* Vehicle Information */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-gray-800 mb-6">Vehicle Information</h3>
        
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm text-gray-500 mb-1">Plate Number</label>
            <div className="text-gray-800">{job.plateNumber}</div>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Make & Model</label>
            <div className="text-gray-800">{job.brand} {job.model}</div>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Color</label>
            <div className="text-gray-800">{job.color}</div>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Year</label>
            <div className="text-gray-800">{job.manufactureYear}</div>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Mileage</label>
            <div className="text-gray-800">{job.mileage.toLocaleString()} km</div>
          </div>

          <div>
            <label className="block text-sm text-gray-500 mb-1">Engine Number</label>
            <div className="text-gray-800">{job.engineNumber}</div>
          </div>

          <div className="col-span-2">
            <label className="block text-sm text-gray-500 mb-1">Chassis Number</label>
            <div className="text-gray-800">{job.chassisNumber}</div>
          </div>
        </div>
      </div>

      {/* Customer Complaint */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-gray-800 mb-4">Customer Complaint</h3>
        <p className="text-gray-700 leading-relaxed">{job.problemDescription}</p>
      </div>
    </div>
  );
}
