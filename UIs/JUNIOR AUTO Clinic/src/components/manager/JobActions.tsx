import { useState } from 'react';
import { Printer } from 'lucide-react';
import { Job, JobStatus } from '../ReceptionistDashboard';
import { JobExtendedData } from './JobDetailView';
import { JobCardPrint } from './JobCardPrint';

interface JobActionsProps {
  job: Job;
  extendedData: JobExtendedData;
  onUpdateJob: (updates: Partial<Job>) => void;
}

const STATUS_FLOW: Record<JobStatus, JobStatus | null> = {
  OPEN: 'INSPECTED',
  INSPECTED: 'AWAITING_STOCK',
  AWAITING_STOCK: 'STOCK_CONFIRMED',
  STOCK_CONFIRMED: null,
  INVOICED: null,
  PARTIALLY_PAID: null,
  PAID: null
};

const STATUS_LABELS: Record<JobStatus, string> = {
  OPEN: 'Open',
  INSPECTED: 'Inspected',
  AWAITING_STOCK: 'Awaiting Stock',
  STOCK_CONFIRMED: 'Stock Confirmed',
  INVOICED: 'Invoiced',
  PARTIALLY_PAID: 'Partially Paid',
  PAID: 'Paid'
};

export function JobActions({ job, extendedData, onUpdateJob }: JobActionsProps) {
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [saved, setSaved] = useState(false);

  const nextStatus = STATUS_FLOW[job.status];

  const handleSave = (type: 'inspection' | 'costs') => {
    // In a real app, this would save to backend
    console.log(`Saving ${type}:`, extendedData);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleStatusChange = () => {
    if (nextStatus) {
      onUpdateJob({ status: nextStatus });
    }
  };

  const handlePrint = () => {
    setShowPrintPreview(true);
  };

  return (
    <>
      <div className="bg-white border-t border-gray-200 px-8 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleSave('inspection')}
              className="px-5 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Save Inspection
            </button>
            <button
              onClick={() => handleSave('costs')}
              className="px-5 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Save Costs
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-5 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Print Job Card
            </button>

            {nextStatus && (
              <button
                onClick={handleStatusChange}
                className="px-5 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors"
              >
                Mark as {STATUS_LABELS[nextStatus]}
              </button>
            )}
          </div>
        </div>

        {saved && (
          <div className="max-w-5xl mx-auto mt-3">
            <div className="px-4 py-2 bg-green-50 text-green-700 text-sm rounded-lg">
              Changes saved successfully
            </div>
          </div>
        )}
      </div>

      {showPrintPreview && (
        <JobCardPrint
          job={job}
          extendedData={extendedData}
          onClose={() => setShowPrintPreview(false)}
        />
      )}
    </>
  );
}
