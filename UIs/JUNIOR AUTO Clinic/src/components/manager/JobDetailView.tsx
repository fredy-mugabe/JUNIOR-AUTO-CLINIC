import { useState } from 'react';
import { Job } from '../ReceptionistDashboard';
import { JobInformation } from './JobInformation';
import { WorkToBeDone } from './WorkToBeDone';
import { QuotationCosts } from './QuotationCosts';
import { JobActions } from './JobActions';
import type { Quotation } from '../../App';

type TabType = 'info' | 'work' | 'quotation';

interface JobDetailViewProps {
  job: Job;
  onUpdateJob: (updates: Partial<Job>) => void;
  quotation: Quotation | null;
  onUpdateQuotation: (updater: (current: Quotation | null) => Quotation) => void;
}

export interface JobExtendedData {
  workDescription?: string;
  teamName?: string;
  expectedReleaseDate?: string;
}

export function JobDetailView({ job, onUpdateJob, quotation, onUpdateQuotation }: JobDetailViewProps) {
  const [activeTab, setActiveTab] = useState<TabType>('info');
  const [extendedData, setExtendedData] = useState<JobExtendedData>({
  });

  const tabs = [
    { id: 'info' as TabType, label: 'Job Information' },
    { id: 'work' as TabType, label: 'Work to be Done' },
    { id: 'quotation' as TabType, label: 'Quotation' }
  ];

  const handleExtendedDataUpdate = (updates: Partial<JobExtendedData>) => {
    setExtendedData(prev => ({ ...prev, ...updates }));
  };

  return (
    <div className="flex-1 flex flex-col bg-gray-50">
      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-8">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 text-sm transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-gray-800'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#267c38]"></div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">
          {activeTab === 'info' && <JobInformation job={job} />}
          {activeTab === 'work' && (
            <WorkToBeDone
              data={extendedData}
              onUpdate={handleExtendedDataUpdate}
            />
          )}
          {activeTab === 'quotation' && (
            <QuotationCosts
              job={job}
              quotation={quotation}
              onUpdateQuotation={onUpdateQuotation}
            />
          )}
        </div>
      </div>

      {/* Actions */}
      <JobActions
        job={job}
        extendedData={extendedData}
        onUpdateJob={onUpdateJob}
      />
    </div>
  );
}