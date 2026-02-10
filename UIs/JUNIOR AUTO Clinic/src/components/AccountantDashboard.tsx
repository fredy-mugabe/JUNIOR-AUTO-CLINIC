import { useState } from 'react';
import { Job } from './ReceptionistDashboard';
import dashboardLogo from 'figma:asset/126258199b906e09f9f2d7c5b38ec3aa0b865e19.png';
import { JobCostingTab } from './accountant/JobCostingTab';
import { InvoicesTab } from './accountant/InvoicesTab';
import { PaymentsTab } from './accountant/PaymentsTab';
import { HistoryTab } from './accountant/HistoryTab';

interface AccountantDashboardProps {
  jobs: Job[];
  onUpdateJob: (jobId: string, updates: Partial<Job>) => void;
  getQuotationForJob: (jobId: string) => import('../App').Quotation | null;
  onLogout: () => void;
}

type TabType = 'costing' | 'invoices' | 'payments' | 'history';

export interface JobCosting {
  jobId: string;
  labourMode: 'hourly' | 'fixed';
  labourHours?: number;
  labourRate?: number;
  fixedLabour?: number;
  outsideCost: number;
  outsideCostDescription: string;
}

export interface Invoice {
  id: string;
  jobId: string;
  clientName: string;
  vehiclePlate: string;
  invoiceDate: string;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
}

// Demo costing data
const DEMO_COSTINGS: JobCosting[] = [
  { jobId: 'JOB-002', labourMode: 'hourly', labourHours: 3.5, labourRate: 15000, outsideCost: 50000, outsideCostDescription: 'Brake disc resurfacing' },
  { jobId: 'JOB-004', labourMode: 'fixed', fixedLabour: 45000, outsideCost: 0, outsideCostDescription: '' },
  { jobId: 'JOB-007', labourMode: 'hourly', labourHours: 2, labourRate: 15000, outsideCost: 0, outsideCostDescription: '' },
];

// Demo invoice data
const DEMO_INVOICES: Invoice[] = [
  { 
    id: 'INV-001', 
    jobId: 'JOB-002', 
    clientName: 'NIYONZIMA Jean Claude', 
    vehiclePlate: 'RAC 567 A',
    invoiceDate: '2026-01-20T14:30:00',
    grandTotal: 172500,
    amountPaid: 100000,
    balanceDue: 72500,
    status: 'PARTIALLY_PAID'
  },
  { 
    id: 'INV-002', 
    jobId: 'JOB-004', 
    clientName: 'HABIMANA Patrick', 
    vehiclePlate: 'RAE 123 D',
    invoiceDate: '2026-01-19T16:00:00',
    grandTotal: 122500,
    amountPaid: 122500,
    balanceDue: 0,
    status: 'PAID'
  },
  { 
    id: 'INV-003', 
    jobId: 'JOB-007', 
    clientName: 'UWIMANA Jacqueline', 
    vehiclePlate: 'RAD 012 G',
    invoiceDate: '2026-01-18T17:30:00',
    grandTotal: 115000,
    amountPaid: 115000,
    balanceDue: 0,
    status: 'PAID'
  },
];

export function AccountantDashboard({ jobs, onUpdateJob, getQuotationForJob, onLogout }: AccountantDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('costing');
  const [costings, setCostings] = useState<JobCosting[]>(DEMO_COSTINGS);
  const [invoices, setInvoices] = useState<Invoice[]>(DEMO_INVOICES);

  const handleSaveCosting = (costing: JobCosting) => {
    setCostings(prev => {
      const existing = prev.findIndex(c => c.jobId === costing.jobId);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = costing;
        return updated;
      }
      return [...prev, costing];
    });
  };

  const handleGenerateInvoice = (jobId: string, total: number) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;

    const newInvoice: Invoice = {
      id: `INV-${String(invoices.length + 1).padStart(3, '0')}`,
      jobId,
      clientName: job.clientName,
      vehiclePlate: job.vehiclePlate,
      invoiceDate: new Date().toISOString(),
      grandTotal: total,
      amountPaid: 0,
      balanceDue: total,
      status: 'UNPAID'
    };

    setInvoices(prev => [...prev, newInvoice]);
    onUpdateJob(jobId, { status: 'INVOICED' });
  };

  const handleUpdatePayment = (invoiceId: string, amount: number) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id === invoiceId) {
        const newAmountPaid = amount;
        const newBalanceDue = inv.grandTotal - newAmountPaid;
        let newStatus: Invoice['status'] = 'UNPAID';
        
        if (newBalanceDue === 0) {
          newStatus = 'PAID';
          // Update job status to PAID
          onUpdateJob(inv.jobId, { status: 'PAID' });
        } else if (newAmountPaid > 0) {
          newStatus = 'PARTIALLY_PAID';
          // Update job status to PARTIALLY_PAID
          onUpdateJob(inv.jobId, { status: 'PARTIALLY_PAID' });
        }

        return {
          ...inv,
          amountPaid: newAmountPaid,
          balanceDue: newBalanceDue,
          status: newStatus
        };
      }
      return inv;
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={dashboardLogo} alt="Junior Auto Clinic" className="h-10" />
            <div className="h-8 w-px bg-gray-200" />
            <div>
              <h1 className="text-gray-800">Accountant Dashboard</h1>
              <p className="text-sm text-gray-500">Financial management and reporting</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg transition-colors"
          >
            Logout
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 flex gap-1 border-t border-gray-100">
          <button
            onClick={() => setActiveTab('costing')}
            className={`px-4 py-3 text-sm transition-all ${
              activeTab === 'costing'
                ? 'text-[#267c38] border-b-2 border-[#267c38]'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Job Costing
          </button>
          <button
            onClick={() => setActiveTab('invoices')}
            className={`px-4 py-3 text-sm transition-all ${
              activeTab === 'invoices'
                ? 'text-[#267c38] border-b-2 border-[#267c38]'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Invoices
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-3 text-sm transition-all ${
              activeTab === 'payments'
                ? 'text-[#267c38] border-b-2 border-[#267c38]'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Payments
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-3 text-sm transition-all ${
              activeTab === 'history'
                ? 'text-[#267c38] border-b-2 border-[#267c38]'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            History
          </button>
        </div>
      </header>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'costing' && (
          <JobCostingTab
            jobs={jobs}
            costings={costings}
            onSaveCosting={handleSaveCosting}
            onGenerateInvoice={handleGenerateInvoice}
          />
        )}
        {activeTab === 'invoices' && (
          <InvoicesTab invoices={invoices} jobs={jobs} />
        )}
        {activeTab === 'payments' && (
          <PaymentsTab
            invoices={invoices}
            onUpdatePayment={handleUpdatePayment}
          />
        )}
        {activeTab === 'history' && (
          <HistoryTab jobs={jobs} />
        )}
      </div>
    </div>
  );
}