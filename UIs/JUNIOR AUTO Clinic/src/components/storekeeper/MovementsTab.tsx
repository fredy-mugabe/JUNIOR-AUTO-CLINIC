import { useState } from 'react';
import { StockItem, StockMovement } from '../StoreKeeperDashboard';
import { ArrowDownCircle, ArrowUpCircle, Plus, X, Search, Filter, Calendar } from 'lucide-react';

interface MovementsTabProps {
  movements: StockMovement[];
  stockItems: StockItem[];
  onAddMovement: (movement: Omit<StockMovement, 'id' | 'itemName' | 'date'>) => void;
}

export function MovementsTab({ movements, stockItems, onAddMovement }: MovementsTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    itemId: '',
    type: 'IN' as 'IN' | 'OUT',
    quantity: '',
    note: ''
  });
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'IN' | 'OUT'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.itemId || !formData.quantity) {
      setError('Please fill in all required fields');
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (quantity < 1) {
      setError('Quantity must be at least 1');
      return;
    }

    // Check stock balance for OUT movements
    if (formData.type === 'OUT') {
      const item = stockItems.find(i => i.id === formData.itemId);
      if (item && item.balance < quantity) {
        setError(`Insufficient stock. Available: ${item.balance}`);
        return;
      }
    }

    onAddMovement({
      itemId: formData.itemId,
      type: formData.type,
      quantity,
      note: formData.note
    });

    // Reset form
    setFormData({
      itemId: '',
      type: 'IN',
      quantity: '',
      note: ''
    });
    setShowAddForm(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const isToday = date.toDateString() === today.toDateString();
    const isYesterday = date.toDateString() === yesterday.toDateString();

    const timeStr = date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });

    if (isToday) {
      return `Today, ${timeStr}`;
    } else if (isYesterday) {
      return `Yesterday, ${timeStr}`;
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    }
  };

  const isWithinDateRange = (dateString: string, filter: typeof dateFilter) => {
    if (filter === 'all') return true;

    const movementDate = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - movementDate.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (filter === 'today') {
      return movementDate.toDateString() === now.toDateString();
    } else if (filter === 'week') {
      return diffDays <= 7;
    } else if (filter === 'month') {
      return diffDays <= 30;
    }

    return true;
  };

  // Filter movements
  const filteredMovements = movements.filter(movement => {
    // Search filter
    const matchesSearch = movement.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         movement.note.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Type filter
    const matchesType = typeFilter === 'all' || movement.type === typeFilter;
    
    // Date filter
    const matchesDate = isWithinDateRange(movement.date, dateFilter);
    
    return matchesSearch && matchesType && matchesDate;
  });

  // Calculate stats
  const totalMovements = movements.length;
  const inMovements = movements.filter(m => m.type === 'IN');
  const outMovements = movements.filter(m => m.type === 'OUT');
  const totalIn = inMovements.reduce((sum, m) => sum + m.quantity, 0);
  const totalOut = outMovements.reduce((sum, m) => sum + m.quantity, 0);

  const selectedItem = stockItems.find(i => i.id === formData.itemId);

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header with Stats */}
      <div className="bg-white border-b border-gray-200 px-6 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-gray-800">Stock Movements</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Track all inventory changes
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Movement
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-xs text-gray-500 mb-1">Total Movements</div>
            <div className="text-xl text-gray-800">{totalMovements}</div>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <div className="text-xs text-green-700 mb-1">Stock IN</div>
            <div className="text-xl text-green-700">{inMovements.length}</div>
            <div className="text-xs text-green-600 mt-1">+{totalIn} units</div>
          </div>
          <div className="bg-orange-50 rounded-lg p-4">
            <div className="text-xs text-orange-700 mb-1">Stock OUT</div>
            <div className="text-xl text-orange-700">{outMovements.length}</div>
            <div className="text-xs text-orange-600 mt-1">-{totalOut} units</div>
          </div>
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="text-xs text-blue-700 mb-1">Net Change</div>
            <div className={`text-xl ${totalIn - totalOut >= 0 ? 'text-green-700' : 'text-red-700'}`}>
              {totalIn - totalOut >= 0 ? '+' : ''}{totalIn - totalOut}
            </div>
            <div className="text-xs text-blue-600 mt-1">units</div>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by item name or note..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Movement Type Filter */}
          <div className="flex gap-2 bg-gray-50 rounded-lg p-1">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                typeFilter === 'all'
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setTypeFilter('IN')}
              className={`px-4 py-2 rounded-md text-sm transition-all flex items-center gap-1.5 ${
                typeFilter === 'IN'
                  ? 'bg-white text-green-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <ArrowDownCircle className="w-3.5 h-3.5" />
              IN
            </button>
            <button
              onClick={() => setTypeFilter('OUT')}
              className={`px-4 py-2 rounded-md text-sm transition-all flex items-center gap-1.5 ${
                typeFilter === 'OUT'
                  ? 'bg-white text-orange-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <ArrowUpCircle className="w-3.5 h-3.5" />
              OUT
            </button>
          </div>

          {/* Date Range Filter */}
          <div className="flex gap-2 bg-gray-50 rounded-lg p-1">
            <button
              onClick={() => setDateFilter('all')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                dateFilter === 'all'
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => setDateFilter('today')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                dateFilter === 'today'
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setDateFilter('week')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                dateFilter === 'week'
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              This Week
            </button>
            <button
              onClick={() => setDateFilter('month')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                dateFilter === 'month'
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              This Month
            </button>
          </div>
        </div>

        {/* Active Filters Info */}
        {(searchQuery || typeFilter !== 'all' || dateFilter !== 'all') && (
          <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
            <Filter className="w-4 h-4" />
            <span>
              Showing {filteredMovements.length} of {totalMovements} movements
            </span>
            {(searchQuery || typeFilter !== 'all' || dateFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('all');
                  setDateFilter('all');
                }}
                className="ml-2 text-[#267c38] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto">
          {filteredMovements.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-2">No movements found</p>
              <p className="text-sm text-gray-400">Try adjusting your filters or search query</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Item
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Type
                    </th>
                    <th className="text-right px-6 py-3 text-xs text-gray-600">
                      Quantity
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Note
                    </th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600">
                      Date & Time
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredMovements.map((movement) => (
                    <tr 
                      key={movement.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm text-gray-800">{movement.itemName}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{movement.id}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {movement.type === 'IN' ? (
                          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50">
                            <ArrowDownCircle className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-green-700 font-medium">IN</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-50">
                            <ArrowUpCircle className="w-4 h-4 text-orange-600" />
                            <span className="text-sm text-orange-700 font-medium">OUT</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`text-sm font-medium ${
                          movement.type === 'IN' ? 'text-green-700' : 'text-orange-700'
                        }`}>
                          {movement.type === 'IN' ? '+' : '-'}{movement.quantity}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-600">{movement.note || '—'}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-500">{formatDate(movement.date)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Movement Form Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-gray-800">Add Movement</h3>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setError('');
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {error && (
                <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Stock Item <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.itemId}
                  onChange={(e) => setFormData({ ...formData, itemId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  required
                >
                  <option value="">Select an item...</option>
                  {stockItems.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Balance: {item.balance})
                    </option>
                  ))}
                </select>
                {selectedItem && (
                  <p className="mt-1.5 text-xs text-gray-500">
                    Current balance: <span className="font-medium">{selectedItem.balance}</span> units
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Movement Type <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'IN' })}
                    className={`px-4 py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2 ${
                      formData.type === 'IN'
                        ? 'bg-green-100 text-green-700 ring-2 ring-green-200'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <ArrowDownCircle className="w-4 h-4" />
                    Stock IN
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'OUT' })}
                    className={`px-4 py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2 ${
                      formData.type === 'OUT'
                        ? 'bg-orange-100 text-orange-700 ring-2 ring-orange-200'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    Stock OUT
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Quantity <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="0"
                  min="1"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Note
                </label>
                <textarea
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  placeholder="e.g., Supplier delivery, Issued to JOB-XXX..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setError('');
                  }}
                  className="flex-1 px-4 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors"
                >
                  Save Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
