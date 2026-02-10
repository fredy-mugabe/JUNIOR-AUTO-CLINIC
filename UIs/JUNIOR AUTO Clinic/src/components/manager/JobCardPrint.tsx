import { X } from 'lucide-react';
import { Job } from '../ReceptionistDashboard';
import { JobExtendedData } from './JobDetailView';
import jobCardHeader from 'figma:asset/d7adce169dc3dfde7677901e0f5bdc8403e3926e.png';

interface JobCardPrintProps {
  job: Job;
  extendedData: JobExtendedData;
  onClose: () => void;
}

export function JobCardPrint({ job, extendedData, onClose }: JobCardPrintProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="text-gray-800">Job Card Preview</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors text-sm"
            >
              Print
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Print Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
          <div className="bg-white p-12 shadow-sm mx-auto" style={{ maxWidth: '210mm' }}>
            {/* Header with Logo */}
            <div className="text-center mb-8">
              <img src={jobCardHeader} alt="J.A.C Junior Auto Clinique ltd" className="mx-auto mb-6" style={{ maxWidth: '400px' }} />
              <h1 className="text-2xl text-gray-800 mb-1">JOB CARD</h1>
            </div>

            {/* Client Information */}
            <div className="mb-8 pb-6 border-b-2 border-gray-300">
              <h2 className="text-sm text-gray-600 mb-4">CLIENT INFORMATION</h2>
              <div className="space-y-2">
                <div className="flex">
                  <span className="text-sm text-gray-600 w-40">Client Name:</span>
                  <span className="text-sm text-gray-800 flex-1 border-b border-dotted border-gray-400">
                    {job.clientName}
                  </span>
                </div>
                <div className="flex">
                  <span className="text-sm text-gray-600 w-40">Plate Number:</span>
                  <span className="text-sm text-gray-800 flex-1 border-b border-dotted border-gray-400">
                    {job.plateNumber}
                  </span>
                </div>
                <div className="flex">
                  <span className="text-sm text-gray-600 w-40">Address:</span>
                  <span className="text-sm text-gray-800 flex-1 border-b border-dotted border-gray-400">
                    {job.clientAddress || '_______________________'}
                  </span>
                </div>
              </div>
            </div>

            {/* Work to be Performed */}
            <div className="mb-8 pb-6 border-b-2 border-gray-300">
              <h2 className="text-sm text-gray-600 mb-4">WORK TO BE PERFORMED</h2>
              <div className="border border-gray-300 rounded p-4 min-h-[120px] text-sm text-gray-800">
                {extendedData.workDescription || job.problemDescription}
              </div>
            </div>

            {/* Mechanic Section - Parts Table */}
            <div className="mb-8">
              <h2 className="text-sm text-gray-600 mb-4">MECHANIC SECTION</h2>
              <table className="w-full border-collapse border-2 border-gray-400">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-400 px-3 py-2 text-left text-sm text-gray-700">
                      Item Name (Parts Used)
                    </th>
                    <th className="border border-gray-400 px-3 py-2 text-center text-sm text-gray-700 w-32">
                      Quantity Used
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...Array(10)].map((_, index) => (
                    <tr key={index}>
                      <td className="border border-gray-400 px-3 py-3 text-sm">
                        &nbsp;
                      </td>
                      <td className="border border-gray-400 px-3 py-3 text-sm">
                        &nbsp;
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer Information */}
            <div className="space-y-4 text-sm">
              <div className="flex gap-8">
                <div className="flex-1">
                  <span className="text-gray-600">Date:</span>
                  <span className="ml-2 border-b border-dotted border-gray-400 inline-block w-48">
                    {new Date().toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-gray-600">Mechanic Assigned Name:</span>
                <span className="ml-2 border-b border-dotted border-gray-400 inline-block w-64">
                  {extendedData.teamName || '____________________'}
                </span>
              </div>
              <div className="pt-6 border-t border-gray-300 mt-8">
                <p className="text-gray-800">
                  Owner of Garage: <span className="font-semibold">HAKIZIMANA Jean Paul</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .bg-white.p-12 {
            visibility: visible;
            position: absolute;
            left: 0;
            top: 0;
          }
        }
      `}</style>
    </div>
  );
}
