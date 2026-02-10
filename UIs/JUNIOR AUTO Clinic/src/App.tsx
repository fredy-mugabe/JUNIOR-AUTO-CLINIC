import { useState } from 'react';
import { Login } from './components/Login';
import { ReceptionistDashboard, Job } from './components/ReceptionistDashboard';
import { ManagerDashboard } from './components/ManagerDashboard';
import { StoreKeeperDashboard } from './components/StoreKeeperDashboard';
import { AccountantDashboard } from './components/AccountantDashboard';

type UserRole = 'receptionist' | 'manager' | 'storekeeper' | 'accountant' | null;

export type QuotationItemType = 'STOCK' | 'LABOR' | 'EXTERNAL';

export interface QuotationItem {
  id: string;
  type: QuotationItemType;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Quotation {
  jobId: string;
  status: 'DRAFT' | 'FINAL';
  notes?: string;
  items: QuotationItem[];
  labourTotal: number;
  externalTotal: number;
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
}

// Demo jobs for the auto garage system
const DEMO_JOBS: Job[] = [
  {
    id: 'JOB-001',
    clientName: 'MUKAMANA Grace',
    clientPhone: '+250 788 123 456',
    clientAddress: 'KN 5 Ave, Kigali',
    plateNumber: 'RAD 234 B',
    brand: 'Toyota',
    model: 'RAV4',
    color: 'White',
    manufactureYear: 2018,
    mileage: 87000,
    engineNumber: 'TY-2AR-FE-8734',
    chassisNumber: 'JTMRFREV5JD045678',
    problemDescription: 'Engine overheating, coolant leak detected near radiator. Check engine light on. Customer reports temperature gauge rising during traffic.',
    status: 'OPEN',
    createdDate: '2026-01-21'
  },
  {
    id: 'JOB-002',
    clientName: 'NIYONZIMA Jean Claude',
    clientPhone: '+250 722 345 678',
    clientAddress: 'KG 11 Ave, Remera',
    plateNumber: 'RAC 567 A',
    brand: 'Honda',
    model: 'CR-V',
    color: 'Black',
    manufactureYear: 2020,
    mileage: 45000,
    engineNumber: 'HD-K24W-5621',
    chassisNumber: '2HKRM4H75MH567234',
    problemDescription: 'Brake pads worn out, grinding noise when braking. Front brake discs may need resurfacing or replacement.',
    status: 'INSPECTED',
    createdDate: '2026-01-20'
  },
  {
    id: 'JOB-003',
    clientName: 'UWASE Marie',
    clientPhone: '+250 783 567 890',
    clientAddress: 'KK 15 Rd, Kimironko',
    plateNumber: 'RAB 890 C',
    brand: 'Nissan',
    model: 'X-Trail',
    color: 'Silver',
    manufactureYear: 2017,
    mileage: 112000,
    engineNumber: 'NS-MR20DD-3421',
    chassisNumber: 'JN1TBNT32Z0123456',
    problemDescription: 'Transmission slipping between 2nd and 3rd gear. Delayed engagement when shifting from Park to Drive. Transmission fluid appears dark.',
    status: 'AWAITING_STOCK',
    createdDate: '2026-01-19'
  },
  {
    id: 'JOB-004',
    clientName: 'HABIMANA Patrick',
    clientPhone: '+250 788 901 234',
    plateNumber: 'RAE 123 D',
    brand: 'Volkswagen',
    model: 'Tiguan',
    color: 'Blue',
    manufactureYear: 2019,
    mileage: 62000,
    engineNumber: 'VW-EA888-7823',
    chassisNumber: 'WVGBV7AX8KW567890',
    problemDescription: 'Regular 60,000km service: oil change, air filter, cabin filter, brake fluid flush, tire rotation. General inspection needed.',
    status: 'STOCK_CONFIRMED',
    createdDate: '2026-01-18'
  },
  {
    id: 'JOB-005',
    clientName: 'INGABIRE Claudine',
    clientPhone: '+250 722 456 789',
    clientAddress: 'KN 3 Ave, Nyarutarama',
    plateNumber: 'RAA 456 E',
    brand: 'Mercedes-Benz',
    model: 'GLE 350',
    color: 'Gray',
    manufactureYear: 2021,
    mileage: 28000,
    engineNumber: 'MB-M276-4521',
    chassisNumber: '4JGDF7DE5MA123456',
    problemDescription: 'Air conditioning not cooling properly. Compressor making unusual noise. AC blows warm air even on maximum cold setting.',
    status: 'INVOICED',
    createdDate: '2026-01-17'
  },
  {
    id: 'JOB-006',
    clientName: 'MUGISHA Emmanuel',
    clientPhone: '+250 783 234 567',
    clientAddress: 'KG 7 St, Gikondo',
    plateNumber: 'RAC 789 F',
    brand: 'Toyota',
    model: 'Land Cruiser Prado',
    color: 'White',
    manufactureYear: 2016,
    mileage: 145000,
    engineNumber: 'TY-1GD-FTV-2341',
    chassisNumber: 'JTEBU5JR508234567',
    problemDescription: 'Front suspension making clunking noise over bumps. Steering feels loose. Ball joints and tie rod ends need inspection.',
    status: 'PARTIALLY_PAID',
    createdDate: '2026-01-16'
  },
  {
    id: 'JOB-007',
    clientName: 'UWIMANA Jacqueline',
    clientPhone: '+250 788 678 901',
    clientAddress: 'KK 12 Ave, Kacyiru',
    plateNumber: 'RAD 012 G',
    brand: 'Subaru',
    model: 'Forester',
    color: 'Green',
    manufactureYear: 2019,
    mileage: 71000,
    engineNumber: 'SB-FB25-6789',
    chassisNumber: 'JF2SJADC5KH567890',
    problemDescription: 'Battery replacement and electrical system diagnostics. Vehicle struggled to start this morning. Battery terminals corroded.',
    status: 'PAID',
    createdDate: '2026-01-15'
  },
  {
    id: 'JOB-008',
    clientName: 'BIZIMANA Joseph',
    clientPhone: '+250 722 789 012',
    plateNumber: 'RAB 345 H',
    brand: 'Mitsubishi',
    model: 'Outlander',
    color: 'Red',
    manufactureYear: 2018,
    mileage: 95000,
    engineNumber: 'MT-4B12-4532',
    chassisNumber: 'JA4AZ3A39JZ012345',
    problemDescription: 'Exhaust system repair - muffler has hole causing loud noise. Catalytic converter efficiency below threshold per diagnostic scan.',
    status: 'OPEN',
    createdDate: '2026-01-21'
  },
  {
    id: 'JOB-009',
    clientName: 'NYIRANSABIMANA Alice',
    clientPhone: '+250 783 890 123',
    clientAddress: 'KN 8 Rd, Kibagabaga',
    plateNumber: 'RAE 678 I',
    brand: 'Audi',
    model: 'Q5',
    color: 'Black',
    manufactureYear: 2020,
    mileage: 38000,
    engineNumber: 'AU-EA888-8921',
    chassisNumber: 'WA1L2AFP9L2012345',
    problemDescription: 'Engine misfire on cylinder 3. P0303 code present. Ignition coil and spark plugs replacement recommended after diagnostics.',
    status: 'INSPECTED',
    createdDate: '2026-01-20'
  },
  {
    id: 'JOB-010',
    clientName: 'KALISA Robert',
    clientPhone: '+250 788 012 345',
    plateNumber: 'RAC 901 J',
    brand: 'Ford',
    model: 'Ranger',
    color: 'Silver',
    manufactureYear: 2017,
    mileage: 168000,
    engineNumber: 'FD-PUMA-3234',
    chassisNumber: 'WFOTXXBDDTHH12345',
    problemDescription: 'Clutch slipping, especially on inclines. Clutch pedal engagement point very high. Likely needs complete clutch kit replacement.',
    status: 'AWAITING_STOCK',
    createdDate: '2026-01-19'
  },
  {
    id: 'JOB-011',
    clientName: 'MUHIRE David',
    clientPhone: '+250 722 123 456',
    clientAddress: 'KG 4 St, Nyanza',
    plateNumber: 'RAA 234 K',
    brand: 'Hyundai',
    model: 'Tucson',
    color: 'White',
    manufactureYear: 2021,
    mileage: 22000,
    engineNumber: 'HY-G4KJ-5612',
    chassisNumber: 'KM8J3CA46MU123456',
    problemDescription: 'Windshield washer pump not working. Rear wiper motor inoperative. Minor electrical diagnostics needed.',
    status: 'STOCK_CONFIRMED',
    createdDate: '2026-01-18'
  },
  {
    id: 'JOB-012',
    clientName: 'NYIRAHABIMANA Florence',
    clientPhone: '+250 783 345 678',
    plateNumber: 'RAD 567 L',
    brand: 'Mazda',
    model: 'CX-5',
    color: 'Blue',
    manufactureYear: 2019,
    mileage: 58000,
    engineNumber: 'MZ-SH-VPTS-4521',
    chassisNumber: 'JM3KFBDM5K1234567',
    problemDescription: 'Wheel alignment needed after hitting pothole. Steering wheel off-center. Uneven tire wear on front tires.',
    status: 'PAID',
    createdDate: '2026-01-14'
  }
];

export default function App() {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [jobs, setJobs] = useState<Job[]>(DEMO_JOBS);
  const [quotations, setQuotations] = useState<Quotation[]>([]);

  const handleLogin = (role: UserRole) => {
    setUserRole(role);
  };

  const handleUpdateJob = (jobId: string, updates: Partial<Job>) => {
    setJobs(prevJobs =>
      prevJobs.map(job =>
        job.id === jobId ? { ...job, ...updates } : job
      )
    );
  };

  const handleReceptionistJobsChange = (updatedJobs: Job[]) => {
    setJobs(updatedJobs);
  };

  const handleUpdateQuotation = (jobId: string, updater: (current: Quotation | null) => Quotation) => {
    setQuotations(prev => {
      const existing = prev.find(q => q.jobId === jobId) || null;
      const updated = updater(existing);
      const others = prev.filter(q => q.jobId !== jobId);
      return [...others, updated];
    });
  };

  const getQuotationForJob = (jobId: string) =>
    quotations.find(q => q.jobId === jobId) || null;

  return (
    <div className="min-h-screen bg-gray-50">
      {!userRole ? (
        <Login onLogin={handleLogin} />
      ) : userRole === 'receptionist' ? (
        <ReceptionistDashboard
          onLogout={() => setUserRole(null)}
          jobs={jobs}
          onJobsChange={handleReceptionistJobsChange}
        />
      ) : userRole === 'storekeeper' ? (
        <StoreKeeperDashboard
          jobs={jobs}
          onUpdateJob={handleUpdateJob}
          onLogout={() => setUserRole(null)}
          getQuotationForJob={getQuotationForJob}
        />
      ) : userRole === 'accountant' ? (
        <AccountantDashboard
          jobs={jobs}
          onUpdateJob={handleUpdateJob}
          onLogout={() => setUserRole(null)}
          getQuotationForJob={getQuotationForJob}
        />
      ) : (
        <ManagerDashboard
          jobs={jobs}
          onUpdateJob={handleUpdateJob}
          onLogout={() => setUserRole(null)}
          getQuotationForJob={getQuotationForJob}
          onUpdateQuotation={handleUpdateQuotation}
        />
      )}
    </div>
  );
}