import { useState } from 'react';
import { StockItem } from '../StoreKeeperDashboard';
import { X, Plus, Package, Search, Filter, AlertCircle } from 'lucide-react';

interface StockTabProps {
  stockItems: StockItem[];
  onAddStock: (item: Omit<StockItem, 'id'>) => void;
}

export function StockTab({ stockItems, onAddStock }: StockTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: 'Spare Parts' as StockItem['category'],
    unitPrice: '',
    balance: ''
  });
  const [sortBy, setSortBy] = useState<'name' | 'category' | 'balance' | 'unitPrice'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stockLevelFilter, setStockLevelFilter] = useState<'all' | 'in-stock' | 'low' | 'out'>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.unitPrice) {
      return;
    }

    onAddStock({
      name: formData.name,
      category: formData.category,
      unitPrice: parseFloat(formData.unitPrice),
      balance: parseInt(formData.balance) || 0
    });

    // Reset form
    setFormData({
      name: '',
      category: 'Spare Parts',
      unitPrice: '',
      balance: ''
    });
    setShowAddForm(false);
  };

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const categories: StockItem['category'][] = [
    'Spare Parts',
    'Petroleum Products',
    'Body Works Products',
    'Tyres & Tubes',
    'Outside Work',
    'Various'
  ];

  // Filter and sort items
  const filteredAndSortedItems = [...stockItems]
    .filter(item => {
      // Search filter
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Category filter
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      
      // Stock level filter
      let matchesStockLevel = true;
      if (stockLevelFilter === 'out') {
        matchesStockLevel = item.balance === 0;
      } else if (stockLevelFilter === 'low') {
        matchesStockLevel = item.balance > 0 && item.balance < 10;
      } else if (stockLevelFilter === 'in-stock') {
        matchesStockLevel = item.balance >= 10;
      }
      
      return matchesSearch && matchesCategory && matchesStockLevel;
    })
    .sort((a, b) => {
      let comparison = 0;
      
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'category') {
        comparison = a.category.localeCompare(b.category);
      } else if (sortBy === 'balance') {
        comparison = a.balance - b.balance;
      } else if (sortBy === 'unitPrice') {
        comparison = a.unitPrice - b.unitPrice;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

  // Stats
  const totalItems = stockItems.length;
  const outOfStock = stockItems.filter(i => i.balance === 0).length;
  const lowStock = stockItems.filter(i => i.balance > 0 && i.balance < 10).length;
  const inStock = stockItems.filter(i => i.balance >= 10).length;
  const totalValue = stockItems.reduce((sum, item) => sum + (item.unitPrice * item.balance), 0);

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header with Stats */}
      <div className="bg-white border-b border-gray-200 px-6 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-gray-800">Stock Items</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage inventory across all categories
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Stock Item
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-5 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-xs text-gray-500 mb-1">Total Items</div>
            <div className="text-xl text-gray-800">{totalItems}</div>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <div className="text-xs text-green-700 mb-1">In Stock</div>
            <div className="text-xl text-green-700">{inStock}</div>
          </div>
          <div className="bg-orange-50 rounded-lg p-4">
            <div className="text-xs text-orange-700 mb-1">Low Stock</div>
            <div className="text-xl text-orange-700">{lowStock}</div>
          </div>
          <div className="bg-red-50 rounded-lg p-4">
            <div className="text-xs text-red-700 mb-1">Out of Stock</div>
            <div className="text-xl text-red-700">{outOfStock}</div>
          </div>
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="text-xs text-blue-700 mb-1">Total Value</div>
            <div className="text-xl text-blue-700">{totalValue.toLocaleString()} RWF</div>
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
              placeholder="Search by item name..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Category Filter */}
          <div className="w-64">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Stock Level Filter */}
          <div className="flex gap-2 bg-gray-50 rounded-lg p-1">
            <button
              onClick={() => setStockLevelFilter('all')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                stockLevelFilter === 'all'
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStockLevelFilter('in-stock')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                stockLevelFilter === 'in-stock'
                  ? 'bg-white text-green-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              In Stock
            </button>
            <button
              onClick={() => setStockLevelFilter('low')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                stockLevelFilter === 'low'
                  ? 'bg-white text-orange-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Low
            </button>
            <button
              onClick={() => setStockLevelFilter('out')}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                stockLevelFilter === 'out'
                  ? 'bg-white text-red-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Out
            </button>
          </div>
        </div>

        {/* Active Filters Info */}
        {(searchQuery || selectedCategory !== 'all' || stockLevelFilter !== 'all') && (
          <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
            <Filter className="w-4 h-4" />
            <span>
              Showing {filteredAndSortedItems.length} of {totalItems} items
            </span>
            {(searchQuery || selectedCategory !== 'all' || stockLevelFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setStockLevelFilter('all');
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
          {filteredAndSortedItems.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-2">No items found</p>
              <p className="text-sm text-gray-400">Try adjusting your filters or search query</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th 
                      className="text-left px-6 py-3 text-xs text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center gap-2">
                        Item Name
                        {sortBy === 'name' && (
                          <span className="text-[#267c38]">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th 
                      className="text-left px-6 py-3 text-xs text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleSort('category')}
                    >
                      <div className="flex items-center gap-2">
                        Category
                        {sortBy === 'category' && (
                          <span className="text-[#267c38]">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th 
                      className="text-right px-6 py-3 text-xs text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleSort('unitPrice')}
                    >
                      <div className="flex items-center justify-end gap-2">
                        Unit Price (RWF)
                        {sortBy === 'unitPrice' && (
                          <span className="text-[#267c38]">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th 
                      className="text-right px-6 py-3 text-xs text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => handleSort('balance')}
                    >
                      <div className="flex items-center justify-end gap-2">
                        Balance
                        {sortBy === 'balance' && (
                          <span className="text-[#267c38]">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </div>
                    </th>
                    <th className="text-right px-6 py-3 text-xs text-gray-600">
                      Total Value
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredAndSortedItems.map((item) => (
                    <tr 
                      key={item.id} 
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-[#e4f6de] flex items-center justify-center flex-shrink-0">
                            <Package className="w-4 h-4 text-[#267c38]" />
                          </div>
                          <div>
                            <div className="text-sm text-gray-800">{item.name}</div>
                            <div className="text-xs text-gray-500 mt-0.5">{item.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-2.5 py-1 rounded-lg text-xs bg-gray-100 text-gray-700">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-gray-800">
                          {item.unitPrice.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span 
                          className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium ${
                            item.balance === 0 
                              ? 'bg-red-50 text-red-700'
                              : item.balance < 10
                              ? 'bg-orange-50 text-orange-700'
                              : 'bg-green-50 text-green-700'
                          }`}
                        >
                          {item.balance}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-gray-800">
                          {(item.unitPrice * item.balance).toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Stock Form Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-gray-800">Add Stock Item</h3>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Item Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Engine Oil 5W-30"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as StockItem['category'] })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  required
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-2">
                    Unit Price (RWF) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.unitPrice}
                    onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                    placeholder="0"
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-700 mb-2">
                    Initial Quantity
                  </label>
                  <input
                    type="number"
                    value={formData.balance}
                    onChange={(e) => setFormData({ ...formData, balance: e.target.value })}
                    placeholder="0"
                    min="0"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 px-4 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
