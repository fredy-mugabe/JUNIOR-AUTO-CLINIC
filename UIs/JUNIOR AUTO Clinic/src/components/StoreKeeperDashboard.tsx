import { useState } from 'react';
import { Job } from './ReceptionistDashboard';
import dashboardLogo from 'figma:asset/126258199b906e09f9f2d7c5b38ec3aa0b865e19.png';
import { StockTab } from './storekeeper/StockTab';
import { MovementsTab } from './storekeeper/MovementsTab';
import { JobStockTab } from './storekeeper/JobStockTab';

interface StoreKeeperDashboardProps {
  jobs: Job[];
  onUpdateJob: (jobId: string, updates: Partial<Job>) => void;
  getQuotationForJob: (jobId: string) => import('../App').Quotation | null;
  onLogout: () => void;
}

type TabType = 'stock' | 'movements' | 'jobstock';

export interface StockItem {
  id: string;
  name: string;
  category: 'Spare Parts' | 'Petroleum Products' | 'Body Works Products' | 'Tyres & Tubes' | 'Outside Work' | 'Various';
  unitPrice: number;
  balance: number;
}

export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: 'IN' | 'OUT';
  quantity: number;
  note: string;
  date: string;
}

export interface JobStockLine {
  id: string;
  jobId: string;
  itemName: string;
  source: 'STOCK' | 'OUTSIDE';
  quantity: number;
  unitPrice: number;
  updatedAt: string;
}

// Demo stock data
const DEMO_STOCK: StockItem[] = [
  { id: 'STK-001', name: 'Engine Oil 5W-30', category: 'Petroleum Products', unitPrice: 12500, balance: 48 },
  { id: 'STK-002', name: 'Brake Pads (Front)', category: 'Spare Parts', unitPrice: 35000, balance: 16 },
  { id: 'STK-003', name: 'Brake Pads (Rear)', category: 'Spare Parts', unitPrice: 28000, balance: 12 },
  { id: 'STK-004', name: 'Air Filter', category: 'Spare Parts', unitPrice: 8500, balance: 24 },
  { id: 'STK-005', name: 'Cabin Filter', category: 'Spare Parts', unitPrice: 6500, balance: 18 },
  { id: 'STK-006', name: 'Spark Plugs (Set of 4)', category: 'Spare Parts', unitPrice: 22000, balance: 10 },
  { id: 'STK-007', name: 'Coolant Fluid (1L)', category: 'Petroleum Products', unitPrice: 4500, balance: 56 },
  { id: 'STK-008', name: 'Brake Fluid DOT4', category: 'Petroleum Products', unitPrice: 7500, balance: 32 },
  { id: 'STK-009', name: 'Transmission Fluid', category: 'Petroleum Products', unitPrice: 15000, balance: 28 },
  { id: 'STK-010', name: 'Tire 205/55R16', category: 'Tyres & Tubes', unitPrice: 95000, balance: 8 },
  { id: 'STK-011', name: 'Tire 215/60R17', category: 'Tyres & Tubes', unitPrice: 110000, balance: 6 },
  { id: 'STK-012', name: 'Battery 12V 70Ah', category: 'Spare Parts', unitPrice: 85000, balance: 5 },
  { id: 'STK-013', name: 'Wiper Blades (Pair)', category: 'Spare Parts', unitPrice: 12000, balance: 22 },
  { id: 'STK-014', name: 'Headlight Bulb H7', category: 'Spare Parts', unitPrice: 3500, balance: 40 },
  { id: 'STK-015', name: 'Body Filler', category: 'Body Works Products', unitPrice: 18000, balance: 14 },
  { id: 'STK-016', name: 'Primer Spray', category: 'Body Works Products', unitPrice: 9500, balance: 20 },
  { id: 'STK-017', name: 'Paint (Base Coat)', category: 'Body Works Products', unitPrice: 45000, balance: 8 },
  { id: 'STK-018', name: 'Clear Coat Spray', category: 'Body Works Products', unitPrice: 32000, balance: 12 },
  { id: 'STK-019', name: 'Sandpaper Set', category: 'Body Works Products', unitPrice: 5500, balance: 30 },
  { id: 'STK-020', name: 'Clutch Kit', category: 'Spare Parts', unitPrice: 180000, balance: 3 },
];

// Demo movements data
const DEMO_MOVEMENTS: StockMovement[] = [
  { id: 'MOV-001', itemId: 'STK-001', itemName: 'Engine Oil 5W-30', type: 'IN', quantity: 24, note: 'Supplier delivery - Invoice #INV-2401', date: '2026-01-20T09:30:00' },
  { id: 'MOV-002', itemId: 'STK-002', itemName: 'Brake Pads (Front)', type: 'OUT', quantity: 2, note: 'Issued to JOB-002', date: '2026-01-20T11:15:00' },
  { id: 'MOV-003', itemId: 'STK-004', itemName: 'Air Filter', type: 'OUT', quantity: 1, note: 'Issued to JOB-004', date: '2026-01-19T14:20:00' },
  { id: 'MOV-004', itemId: 'STK-005', itemName: 'Cabin Filter', type: 'OUT', quantity: 1, note: 'Issued to JOB-004', date: '2026-01-19T14:22:00' },
  { id: 'MOV-005', itemId: 'STK-008', itemName: 'Brake Fluid DOT4', type: 'OUT', quantity: 2, note: 'Issued to JOB-004', date: '2026-01-19T14:25:00' },
  { id: 'MOV-006', itemId: 'STK-012', itemName: 'Battery 12V 70Ah', type: 'IN', quantity: 5, note: 'Stock replenishment', date: '2026-01-18T10:00:00' },
  { id: 'MOV-007', itemId: 'STK-012', itemName: 'Battery 12V 70Ah', type: 'OUT', quantity: 1, note: 'Issued to JOB-007', date: '2026-01-18T15:45:00' },
  { id: 'MOV-008', itemId: 'STK-006', itemName: 'Spark Plugs (Set of 4)', type: 'OUT', quantity: 1, note: 'Issued to JOB-009', date: '2026-01-21T10:10:00' },
  { id: 'MOV-009', itemId: 'STK-020', itemName: 'Clutch Kit', type: 'IN', quantity: 3, note: 'Special order for JOB-010', date: '2026-01-17T13:30:00' },
  { id: 'MOV-010', itemId: 'STK-009', itemName: 'Transmission Fluid', type: 'OUT', quantity: 4, note: 'Issued to JOB-003', date: '2026-01-19T16:00:00' },
];

// Demo job stock lines
const DEMO_JOB_STOCK: JobStockLine[] = [
  { id: 'JBS-001', jobId: 'JOB-002', itemName: 'Brake Pads (Front)', source: 'STOCK', quantity: 2, unitPrice: 35000, updatedAt: '2026-01-20T11:15:00' },
  { id: 'JBS-002', jobId: 'JOB-002', itemName: 'Brake Disc Resurfacing', source: 'OUTSIDE', quantity: 2, unitPrice: 25000, updatedAt: '2026-01-20T11:20:00' },
  { id: 'JBS-003', jobId: 'JOB-004', itemName: 'Engine Oil 5W-30', source: 'STOCK', quantity: 5, unitPrice: 12500, updatedAt: '2026-01-19T14:18:00' },
  { id: 'JBS-004', jobId: 'JOB-004', itemName: 'Air Filter', source: 'STOCK', quantity: 1, unitPrice: 8500, updatedAt: '2026-01-19T14:20:00' },
  { id: 'JBS-005', jobId: 'JOB-004', itemName: 'Cabin Filter', source: 'STOCK', quantity: 1, unitPrice: 6500, updatedAt: '2026-01-19T14:22:00' },
  { id: 'JBS-006', jobId: 'JOB-004', itemName: 'Brake Fluid DOT4', source: 'STOCK', quantity: 2, unitPrice: 7500, updatedAt: '2026-01-19T14:25:00' },
  { id: 'JBS-007', jobId: 'JOB-007', itemName: 'Battery 12V 70Ah', source: 'STOCK', quantity: 1, unitPrice: 85000, updatedAt: '2026-01-18T15:45:00' },
  { id: 'JBS-008', jobId: 'JOB-009', itemName: 'Spark Plugs (Set of 4)', source: 'STOCK', quantity: 1, unitPrice: 22000, updatedAt: '2026-01-21T10:10:00' },
  { id: 'JBS-009', jobId: 'JOB-009', itemName: 'Ignition Coil', source: 'OUTSIDE', quantity: 1, unitPrice: 45000, updatedAt: '2026-01-21T10:15:00' },
  { id: 'JBS-010', jobId: 'JOB-003', itemName: 'Transmission Fluid', source: 'STOCK', quantity: 4, unitPrice: 15000, updatedAt: '2026-01-19T16:00:00' },
];

export function StoreKeeperDashboard({ jobs, onUpdateJob, getQuotationForJob, onLogout }: StoreKeeperDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('stock');
  const [stockItems, setStockItems] = useState<StockItem[]>(DEMO_STOCK);
  const [movements, setMovements] = useState<StockMovement[]>(DEMO_MOVEMENTS);
  const [jobStockLines, setJobStockLines] = useState<JobStockLine[]>(DEMO_JOB_STOCK);

  const handleAddStock = (item: Omit<StockItem, 'id'>) => {
    const newItem: StockItem = {
      ...item,
      id: `STK-${String(stockItems.length + 1).padStart(3, '0')}`
    };
    setStockItems([...stockItems, newItem]);

    // Add initial movement if quantity > 0
    if (item.balance > 0) {
      const movement: StockMovement = {
        id: `MOV-${String(movements.length + 1).padStart(3, '0')}`,
        itemId: newItem.id,
        itemName: newItem.name,
        type: 'IN',
        quantity: item.balance,
        note: 'Initial stock',
        date: new Date().toISOString()
      };
      setMovements([movement, ...movements]);
    }
  };

  const handleAddMovement = (movement: Omit<StockMovement, 'id' | 'itemName' | 'date'>) => {
    const item = stockItems.find(i => i.id === movement.itemId);
    if (!item) return;

    const newMovement: StockMovement = {
      ...movement,
      id: `MOV-${String(movements.length + 1).padStart(3, '0')}`,
      itemName: item.name,
      date: new Date().toISOString()
    };

    setMovements([newMovement, ...movements]);

    // Update stock balance
    setStockItems(stockItems.map(i => {
      if (i.id === movement.itemId) {
        const newBalance = movement.type === 'IN' 
          ? i.balance + movement.quantity 
          : i.balance - movement.quantity;
        return { ...i, balance: newBalance };
      }
      return i;
    }));
  };

  const handleIssueToJob = (jobId: string, issue: { itemName: string; source: 'STOCK' | 'OUTSIDE'; quantity: number; unitPrice: number; itemId?: string }) => {
    const newJobStock: JobStockLine = {
      id: `JBS-${String(jobStockLines.length + 1).padStart(3, '0')}`,
      jobId,
      itemName: issue.itemName,
      source: issue.source,
      quantity: issue.quantity,
      unitPrice: issue.unitPrice,
      updatedAt: new Date().toISOString()
    };

    setJobStockLines([...jobStockLines, newJobStock]);

    // If from stock, add movement and update balance
    if (issue.source === 'STOCK' && issue.itemId) {
      const movement: StockMovement = {
        id: `MOV-${String(movements.length + 1).padStart(3, '0')}`,
        itemId: issue.itemId,
        itemName: issue.itemName,
        type: 'OUT',
        quantity: issue.quantity,
        note: `Issued to ${jobId}`,
        date: new Date().toISOString()
      };
      setMovements([movement, ...movements]);

      setStockItems(stockItems.map(i => {
        if (i.id === issue.itemId) {
          return { ...i, balance: i.balance - issue.quantity };
        }
        return i;
      }));
    }
  };

  const handleMarkStockConfirmed = (jobId: string) => {
    onUpdateJob(jobId, { status: 'STOCK_CONFIRMED' });
  };

  const tabs = [
    { id: 'stock' as TabType, label: 'Stock' },
    { id: 'movements' as TabType, label: 'Movements' },
    { id: 'jobstock' as TabType, label: 'Job Stock' }
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={dashboardLogo} alt="J.A.C" className="h-10 w-10" />
            <div>
              <h1 className="text-gray-800">Store Keeper Dashboard</h1>
              <p className="text-xs text-gray-500 mt-0.5">Inventory & stock management</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Quick Stats */}
            <div className="flex items-center gap-6 text-sm text-gray-600 border-r border-gray-200 pr-6">
              <div>
                <span className="text-xs text-gray-500">Total Items:</span>{' '}
                <span className="font-medium text-gray-800">{stockItems.length}</span>
              </div>
              <div>
                <span className="text-xs text-gray-500">Low Stock:</span>{' '}
                <span className="font-medium text-orange-600">
                  {stockItems.filter(i => i.balance < 10).length}
                </span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="px-6">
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
      <div className="flex-1 overflow-hidden">
        {activeTab === 'stock' && (
          <StockTab 
            stockItems={stockItems} 
            onAddStock={handleAddStock}
          />
        )}
        {activeTab === 'movements' && (
          <MovementsTab 
            movements={movements} 
            stockItems={stockItems}
            onAddMovement={handleAddMovement}
          />
        )}
        {activeTab === 'jobstock' && (
          <JobStockTab
            jobs={jobs}
            stockItems={stockItems}
            jobStockLines={jobStockLines}
            onIssueToJob={handleIssueToJob}
            onMarkStockConfirmed={handleMarkStockConfirmed}
          />
        )}
      </div>
    </div>
  );
}
