import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X, Package, Search, Filter, AlertCircle, ArrowDownCircle, ArrowUpCircle, Check, Calendar } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../config/api';
import { cn } from '../utils/cn';
import { Button } from '../components/ui/Button';
import { JobStatus, STATUS_CONFIG } from '../types';
import logoNavbar from '../assets/logo-navbar.png';

const STOCK_CATEGORIES = [
  'Spare Parts',
  'Petroleum Products',
  'Body Works Products',
  'Tyres & Tubes',
  'Outside Stock',
  'Various (Miscellaneous)',
];

/**
 * Storekeeper Dashboard Component
 * Completely recreated to match reference UI exactly
 * All data connected to database
 */
export const StorekeeperDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  // Data state
  const [stockItems, setStockItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [jobStock, setJobStock] = useState([]);
  const [jobQuotation, setJobQuotation] = useState({ loading: false, quotation: null, items: [] });
  
  // UI state
  const [activeTab, setActiveTab] = useState('stock');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Stock tab state
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockLevelFilter, setStockLevelFilter] = useState('all');
  const [stockSortBy, setStockSortBy] = useState('name');
  const [stockSortDirection, setStockSortDirection] = useState('asc');
  const [showAddStockForm, setShowAddStockForm] = useState(false);
  const [newStockItem, setNewStockItem] = useState({
    name: '',
    category: 'Spare Parts',
    unitPrice: '',
    initialQuantity: ''
  });
  
  // Movements tab state
  const [movementSearchQuery, setMovementSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [showAddMovementForm, setShowAddMovementForm] = useState(false);
  const [newMovement, setNewMovement] = useState({
    stockItemId: '',
    type: 'IN',
    quantity: '',
    note: ''
  });
  
  // Job Stock tab state
  const [issueForm, setIssueForm] = useState({
    source: 'STOCK',
    stockItemId: '',
    outsideItemName: '',
    outsideUnitPrice: '',
    quantity: ''
  });
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Load all data
  useEffect(() => {
    loadAll();
  }, []);

  // Load job stock when job selected
  useEffect(() => {
    if (selectedJobId && activeTab === 'job') {
      loadJobStock(selectedJobId);
      loadJobQuotation(selectedJobId);
    }
  }, [selectedJobId, activeTab]);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [stockData, movementsData, jobsData] = await Promise.all([
        apiRequest('/stock/stock-items'),
        apiRequest('/stock/stock-movements'),
        apiRequest('/jobs'),
      ]);

      setStockItems(stockData || []);
      setMovements(movementsData || []);
      setJobs(jobsData || []);
    } catch (err) {
      setError(err.message || 'Failed to load data');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadJobStock = async (jobId) => {
    try {
      const lines = await apiRequest(`/stock/jobs/${jobId}/stock`);
      setJobStock(lines || []);
    } catch (err) {
      console.error('Failed to load job stock:', err);
    }
  };

  const loadJobQuotation = async (jobId) => {
    try {
      setJobQuotation(prev => ({ ...prev, loading: true }));
      const data = await apiRequest(`/jobs/${jobId}/quotation`);
      setJobQuotation({
        loading: false,
        quotation: data.quotation,
        items: data.items || [],
      });
    } catch (err) {
      console.error('Failed to load job quotation:', err);
      setJobQuotation(prev => ({ ...prev, loading: false }));
    }
  };

  // Stock calculations
  const stockStats = useMemo(() => {
    const totalItems = stockItems.length;
    const outOfStock = stockItems.filter(i => (i.balance || 0) === 0).length;
    const lowStock = stockItems.filter(i => (i.balance || 0) > 0 && (i.balance || 0) < 10).length;
    const inStock = stockItems.filter(i => (i.balance || 0) >= 10).length;
    const totalValue = stockItems.reduce((sum, item) => {
      const balance = item.balance || 0;
      const unitPrice = parseFloat(item.unit_price || item.unitPrice || 0);
      return sum + (unitPrice * balance);
    }, 0);
    return { totalItems, outOfStock, lowStock, inStock, totalValue };
  }, [stockItems]);

  // Normalize stock items to ensure consistent field names
  const normalizedStockItems = useMemo(() => {
    return stockItems.map(item => ({
      ...item,
      unitPrice: parseFloat(item.unit_price || item.unitPrice || 0),
      balance: item.balance || 0,
    }));
  }, [stockItems]);

  // Movements calculations
  const movementStats = useMemo(() => {
    const totalMovements = movements.length;
    const inMovements = movements.filter(m => {
      const type = m.movement_type || m.type || m.movementType;
      return type === 'IN' || type === 'STOCK_IN' || type === 'stock_in';
    });
    const outMovements = movements.filter(m => {
      const type = m.movement_type || m.type || m.movementType;
      return type === 'OUT' || type === 'STOCK_OUT' || type === 'stock_out';
    });
    const totalIn = inMovements.reduce((sum, m) => sum + (m.quantity || 0), 0);
    const totalOut = outMovements.reduce((sum, m) => sum + (m.quantity || 0), 0);
    return { totalMovements, stockIn: inMovements.length, stockOut: outMovements.length, netChange: totalIn - totalOut };
  }, [movements]);

  // Normalize movements to ensure consistent field names
  const normalizedMovements = useMemo(() => {
    return movements.map(m => ({
      ...m,
      itemName: m.stock_item_name || m.item_name || m.itemName || '',
      type: m.movement_type || m.type || m.movementType || '',
      date: m.created_at || m.date || m.createdAt || '',
      quantity: m.quantity || 0,
      note: m.note || '',
    }));
  }, [movements]);

  // Filter and sort stock items
  const filteredAndSortedStock = useMemo(() => {
    let result = [...normalizedStockItems];

    // Search filter
    if (stockSearchQuery) {
      const query = stockSearchQuery.toLowerCase();
      result = result.filter(item => 
        (item.name || '').toLowerCase().includes(query)
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter(item => item.category === selectedCategory);
    }

    // Stock level filter
    if (stockLevelFilter !== 'all') {
      const balance = (item) => item.balance || 0;
      if (stockLevelFilter === 'out') {
        result = result.filter(item => balance(item) === 0);
      } else if (stockLevelFilter === 'low') {
        result = result.filter(item => balance(item) > 0 && balance(item) < 10);
      } else if (stockLevelFilter === 'in-stock') {
        result = result.filter(item => balance(item) >= 10);
      }
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      const getValue = (item, field) => {
        if (field === 'name') return (item.name || '').toLowerCase();
        if (field === 'category') return (item.category || '').toLowerCase();
        if (field === 'unitPrice') return item.unitPrice || 0;
        if (field === 'balance') return item.balance || 0;
        return 0;
      };
      
      const aVal = getValue(a, stockSortBy);
      const bVal = getValue(b, stockSortBy);
      
      if (typeof aVal === 'string') {
        comparison = aVal.localeCompare(bVal);
      } else {
        comparison = aVal - bVal;
      }
      
      return stockSortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [stockItems, stockSearchQuery, selectedCategory, stockLevelFilter, stockSortBy, stockSortDirection]);

  // Filter movements
  const filteredMovements = useMemo(() => {
    let result = [...normalizedMovements];

    // Search filter
    if (movementSearchQuery) {
      const query = movementSearchQuery.toLowerCase();
      result = result.filter(m => {
        const itemName = m.itemName || '';
        const note = m.note || '';
        return itemName.toLowerCase().includes(query) || note.toLowerCase().includes(query);
      });
    }

    // Type filter
    if (typeFilter !== 'all') {
      result = result.filter(m => {
        const type = m.type || '';
        if (typeFilter === 'IN') {
          return type === 'IN' || type === 'STOCK_IN' || type === 'stock_in';
        } else {
          return type === 'OUT' || type === 'STOCK_OUT' || type === 'stock_out';
        }
      });
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      result = result.filter(m => {
        const date = new Date(m.date);
        const diffTime = now.getTime() - date.getTime();
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        
        if (dateFilter === 'today') {
          return date.toDateString() === now.toDateString();
        } else if (dateFilter === 'week') {
          return diffDays <= 7;
        } else if (dateFilter === 'month') {
          return diffDays <= 30;
        }
        return true;
      });
    }

    // Sort by date (newest first)
    result.sort((a, b) => {
      const dateA = new Date(a.date || 0);
      const dateB = new Date(b.date || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return result;
  }, [normalizedMovements, movementSearchQuery, typeFilter, dateFilter]);

  // Filter jobs for Job Stock tab
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      // Filter by status if needed
      return true;
    });
  }, [jobs]);

  // Handle stock sort
  const handleStockSort = (field) => {
    if (stockSortBy === field) {
      setStockSortDirection(stockSortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setStockSortBy(field);
      setStockSortDirection('asc');
    }
  };

  // Handle form submissions
  const handleCreateStockItem = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      await apiRequest('/stock/stock-items', {
        method: 'POST',
        body: JSON.stringify({
          name: newStockItem.name,
          category: newStockItem.category,
          unitPrice: parseFloat(newStockItem.unitPrice),
          initialQuantity: parseInt(newStockItem.initialQuantity) || 0,
        }),
      });
      setShowAddStockForm(false);
      setNewStockItem({ name: '', category: 'Spare Parts', unitPrice: '', initialQuantity: '' });
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to create stock item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateMovement = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      await apiRequest('/stock/stock-movements', {
        method: 'POST',
        body: JSON.stringify({
          stockItemId: parseInt(newMovement.stockItemId, 10),
          movementType: newMovement.type,
          quantity: parseInt(newMovement.quantity, 10),
          note: newMovement.note,
        }),
      });
      setShowAddMovementForm(false);
      setNewMovement({ stockItemId: '', type: 'IN', quantity: '', note: '' });
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to create movement');
    } finally {
      setSubmitting(false);
    }
  };

  const handleIssueStock = async (e) => {
    e.preventDefault();
    if (!selectedJobId) {
      setError('Select a job first');
      return;
    }

    const selectedJob = jobs.find(j => String(j.id) === String(selectedJobId));
    if (selectedJob && selectedJob.status !== JobStatus.AWAITING_STOCK) {
      setError('Stock can only be issued when job status is AWAITING_STOCK');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await apiRequest(`/stock/jobs/${selectedJobId}/stock`, {
        method: 'POST',
        body: JSON.stringify({
          source: issueForm.source,
          stockItemId: issueForm.source === 'STOCK' ? parseInt(issueForm.stockItemId, 10) : undefined,
          itemName: issueForm.source === 'OUTSIDE' ? issueForm.outsideItemName : undefined,
          unitPrice: issueForm.source === 'OUTSIDE' ? parseFloat(issueForm.outsideUnitPrice) : undefined,
          quantity: parseInt(issueForm.quantity, 10),
        }),
      });
      setIssueForm({ source: 'STOCK', stockItemId: '', outsideItemName: '', outsideUnitPrice: '', quantity: '' });
      await loadJobStock(selectedJobId);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to issue stock');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockDone = async () => {
    if (!selectedJobId) return;
    try {
      setSubmitting(true);
      setError('');
      await apiRequest(`/jobs/${selectedJobId}/stock/done`, { method: 'POST' });
      setShowConfirmDialog(false);
      await loadAll();
      await loadJobStock(selectedJobId);
    } catch (err) {
      setError(err.message || 'Failed to submit DONE');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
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

  const getStatusBadge = (status) => {
    const badges = {
      [JobStatus.OPEN]: 'bg-green-100 text-green-700',
      [JobStatus.INSPECTED]: 'bg-blue-100 text-blue-700',
      [JobStatus.AWAITING_STOCK]: 'bg-yellow-100 text-yellow-700',
      [JobStatus.STOCK_CONFIRMED]: 'bg-orange-100 text-orange-700',
      [JobStatus.INVOICED]: 'bg-purple-100 text-purple-700',
      [JobStatus.PARTIALLY_PAID]: 'bg-pink-100 text-pink-700',
      [JobStatus.PAID]: 'bg-teal-100 text-teal-700'
    };
    const labels = {
      [JobStatus.OPEN]: 'Open',
      [JobStatus.INSPECTED]: 'Inspected',
      [JobStatus.AWAITING_STOCK]: 'Awaiting Stock',
      [JobStatus.STOCK_CONFIRMED]: 'Stock Confirmed',
      [JobStatus.INVOICED]: 'Invoiced',
      [JobStatus.PARTIALLY_PAID]: 'Partially Paid',
      [JobStatus.PAID]: 'Paid'
    };
    return (
      <span className={cn('px-2.5 py-1 rounded-lg text-xs', badges[status] || 'bg-gray-100 text-gray-700')}>
        {labels[status] || status}
      </span>
    );
  };

  const selectedJob = jobs.find(j => String(j.id) === String(selectedJobId));
  const canIssueStock = selectedJob?.status === JobStatus.AWAITING_STOCK && !selectedJob?.stock_done_at;
  const canShowStockDone = selectedJob?.status === JobStatus.AWAITING_STOCK && !selectedJob?.stock_done_at;
  const selectedStockItem = normalizedStockItems.find(i => String(i.id) === String(newMovement.stockItemId));

  const tabs = [
    { id: 'stock', label: 'Stock' },
    { id: 'movements', label: 'Movements' },
    { id: 'job', label: 'Job Stock' }
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Top Header - Matching Reference UI */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoNavbar} alt="J.A.C" className="h-10 w-10" />
            <div>
              <h1 className="text-gray-800 font-semibold">Store Keeper Dashboard</h1>
              <p className="text-xs text-gray-500 mt-0.5">Inventory & stock management</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Quick Stats */}
            <div className="flex items-center gap-6 text-sm text-gray-600 border-r border-gray-200 pr-6">
              <div>
                <span className="text-xs text-gray-500">Total Items:</span>{' '}
                <span className="font-medium text-gray-800">{stockStats.totalItems}</span>
              </div>
              <div>
                <span className="text-xs text-gray-500">Low Stock:</span>{' '}
                <span className="font-medium text-orange-600">{stockStats.lowStock}</span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Tabs - Matching Reference UI */}
      <div className="bg-white border-b border-gray-200 flex-shrink-0">
        <div className="px-6">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'px-6 py-4 text-sm transition-colors relative',
                  activeTab === tab.id
                    ? 'text-gray-800'
                    : 'text-gray-500 hover:text-gray-700'
                )}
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

      {/* Error Message */}
      {error && (
        <div className="px-6 py-3 bg-red-50 border-b border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {/* Stock Tab - Matching Reference UI */}
        {activeTab === 'stock' && (
          <div className="h-full flex flex-col bg-gray-50">
            {/* Header with Stats */}
            <div className="bg-white border-b border-gray-200 px-6 py-6 flex-shrink-0">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-gray-800 font-semibold">Stock Items</h2>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Manage inventory across all categories
                  </p>
                </div>
                <button
                  onClick={() => setShowAddStockForm(true)}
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
                  <div className="text-xl text-gray-800">{stockStats.totalItems}</div>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="text-xs text-green-700 mb-1">In Stock</div>
                  <div className="text-xl text-green-700">{stockStats.inStock}</div>
                </div>
                <div className="bg-orange-50 rounded-lg p-4">
                  <div className="text-xs text-orange-700 mb-1">Low Stock</div>
                  <div className="text-xl text-orange-700">{stockStats.lowStock}</div>
                </div>
                <div className="bg-red-50 rounded-lg p-4">
                  <div className="text-xs text-red-700 mb-1">Out of Stock</div>
                  <div className="text-xl text-red-700">{stockStats.outOfStock}</div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="text-xs text-blue-700 mb-1">Total Value</div>
                  <div className="text-xl text-blue-700">{stockStats.totalValue.toLocaleString()} RWF</div>
                </div>
              </div>
            </div>

            {/* Filters Section */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
              <div className="flex gap-4">
                {/* Search */}
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={stockSearchQuery}
                    onChange={(e) => setStockSearchQuery(e.target.value)}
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
                    {STOCK_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Stock Level Filter */}
                <div className="flex gap-2 bg-gray-50 rounded-lg p-1">
                  <button
                    onClick={() => setStockLevelFilter('all')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      stockLevelFilter === 'all'
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setStockLevelFilter('in-stock')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      stockLevelFilter === 'in-stock'
                        ? 'bg-white text-green-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    In Stock
                  </button>
                  <button
                    onClick={() => setStockLevelFilter('low')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      stockLevelFilter === 'low'
                        ? 'bg-white text-orange-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    Low
                  </button>
                  <button
                    onClick={() => setStockLevelFilter('out')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      stockLevelFilter === 'out'
                        ? 'bg-white text-red-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    Out
                  </button>
                </div>
              </div>

              {/* Active Filters Info */}
              {(stockSearchQuery || selectedCategory !== 'all' || stockLevelFilter !== 'all') && (
                <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                  <Filter className="w-4 h-4" />
                  <span>
                    Showing {filteredAndSortedStock.length} of {stockItems.length} items
                  </span>
                  <button
                    onClick={() => {
                      setStockSearchQuery('');
                      setSelectedCategory('all');
                      setStockLevelFilter('all');
                    }}
                    className="ml-2 text-[#267c38] hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-7xl mx-auto">
                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <div className="text-gray-500">Loading stock items...</div>
                  </div>
                ) : filteredAndSortedStock.length === 0 ? (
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
                            onClick={() => handleStockSort('name')}
                          >
                            <div className="flex items-center gap-2">
                              Item Name
                              {stockSortBy === 'name' && (
                                <span className="text-[#267c38]">{stockSortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </th>
                          <th 
                            className="text-left px-6 py-3 text-xs text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleStockSort('category')}
                          >
                            <div className="flex items-center gap-2">
                              Category
                              {stockSortBy === 'category' && (
                                <span className="text-[#267c38]">{stockSortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </th>
                          <th 
                            className="text-right px-6 py-3 text-xs text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleStockSort('unitPrice')}
                          >
                            <div className="flex items-center justify-end gap-2">
                              Unit Price (RWF)
                              {stockSortBy === 'unitPrice' && (
                                <span className="text-[#267c38]">{stockSortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </th>
                          <th 
                            className="text-right px-6 py-3 text-xs text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => handleStockSort('balance')}
                          >
                            <div className="flex items-center justify-end gap-2">
                              Balance
                              {stockSortBy === 'balance' && (
                                <span className="text-[#267c38]">{stockSortDirection === 'asc' ? '↑' : '↓'}</span>
                              )}
                            </div>
                          </th>
                          <th className="text-right px-6 py-3 text-xs text-gray-600">
                            Total Value
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredAndSortedStock.map((item) => {
                          const balance = item.balance || 0;
                          const unitPrice = item.unitPrice || 0;
                          const totalValue = unitPrice * balance;
                          return (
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
                                  {unitPrice.toLocaleString()}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <span 
                                  className={cn(
                                    'inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium',
                                    balance === 0 
                                      ? 'bg-red-50 text-red-700'
                                      : balance < 10
                                      ? 'bg-orange-50 text-orange-700'
                                      : 'bg-green-50 text-green-700'
                                  )}
                                >
                                  {balance}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <span className="text-sm text-gray-800">
                                  {totalValue.toLocaleString()}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Movements Tab - Matching Reference UI */}
        {activeTab === 'movements' && (
          <div className="h-full flex flex-col bg-gray-50">
            {/* Header with Stats */}
            <div className="bg-white border-b border-gray-200 px-6 py-6 flex-shrink-0">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-gray-800 font-semibold">Stock Movements</h2>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Track all inventory changes
                  </p>
                </div>
                <button
                  onClick={() => setShowAddMovementForm(true)}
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
                  <div className="text-xl text-gray-800">{movementStats.totalMovements}</div>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="text-xs text-green-700 mb-1">Stock IN</div>
                  <div className="text-xl text-green-700">{movementStats.stockIn}</div>
                  <div className="text-xs text-green-600 mt-1">
                    +{normalizedMovements.filter(m => {
                      const type = m.type;
                      return type === 'IN' || type === 'STOCK_IN' || type === 'stock_in';
                    }).reduce((sum, m) => sum + (m.quantity || 0), 0)} units
                  </div>
                </div>
                <div className="bg-orange-50 rounded-lg p-4">
                  <div className="text-xs text-orange-700 mb-1">Stock OUT</div>
                  <div className="text-xl text-orange-700">{movementStats.stockOut}</div>
                  <div className="text-xs text-orange-600 mt-1">
                    -{normalizedMovements.filter(m => {
                      const type = m.type;
                      return type === 'OUT' || type === 'STOCK_OUT' || type === 'stock_out';
                    }).reduce((sum, m) => sum + (m.quantity || 0), 0)} units
                  </div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="text-xs text-blue-700 mb-1">Net Change</div>
                  <div className={cn(
                    'text-xl',
                    movementStats.netChange >= 0 ? 'text-green-700' : 'text-red-700'
                  )}>
                    {movementStats.netChange >= 0 ? '+' : ''}{movementStats.netChange}
                  </div>
                  <div className="text-xs text-blue-600 mt-1">units</div>
                </div>
              </div>
            </div>

            {/* Filters Section */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
              <div className="flex gap-4">
                {/* Search */}
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={movementSearchQuery}
                    onChange={(e) => setMovementSearchQuery(e.target.value)}
                    placeholder="Search by item name or note..."
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Movement Type Filter */}
                <div className="flex gap-2 bg-gray-50 rounded-lg p-1">
                  <button
                    onClick={() => setTypeFilter('all')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      typeFilter === 'all'
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setTypeFilter('IN')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all flex items-center gap-1.5',
                      typeFilter === 'IN'
                        ? 'bg-white text-green-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    <ArrowDownCircle className="w-3.5 h-3.5" />
                    IN
                  </button>
                  <button
                    onClick={() => setTypeFilter('OUT')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all flex items-center gap-1.5',
                      typeFilter === 'OUT'
                        ? 'bg-white text-orange-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    OUT
                  </button>
                </div>

                {/* Date Range Filter */}
                <div className="flex gap-2 bg-gray-50 rounded-lg p-1">
                  <button
                    onClick={() => setDateFilter('all')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      dateFilter === 'all'
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    All Time
                  </button>
                  <button
                    onClick={() => setDateFilter('today')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      dateFilter === 'today'
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setDateFilter('week')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      dateFilter === 'week'
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    This Week
                  </button>
                  <button
                    onClick={() => setDateFilter('month')}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm transition-all',
                      dateFilter === 'month'
                        ? 'bg-white text-gray-800 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    )}
                  >
                    This Month
                  </button>
                </div>
              </div>

              {/* Active Filters Info */}
              {(movementSearchQuery || typeFilter !== 'all' || dateFilter !== 'all') && (
                <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                  <Filter className="w-4 h-4" />
                  <span>
                    Showing {filteredMovements.length} of {normalizedMovements.length} movements
                  </span>
                  <button
                    onClick={() => {
                      setMovementSearchQuery('');
                      setTypeFilter('all');
                      setDateFilter('all');
                    }}
                    className="ml-2 text-[#267c38] hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-7xl mx-auto">
                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <div className="text-gray-500">Loading movements...</div>
                  </div>
                ) : filteredMovements.length === 0 ? (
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
                          <th className="text-left px-6 py-3 text-xs text-gray-600">Item</th>
                          <th className="text-left px-6 py-3 text-xs text-gray-600">Type</th>
                          <th className="text-right px-6 py-3 text-xs text-gray-600">Quantity</th>
                          <th className="text-left px-6 py-3 text-xs text-gray-600">Note</th>
                          <th className="text-left px-6 py-3 text-xs text-gray-600">Date & Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredMovements.map((movement) => {
                          const type = movement.type || '';
                          const isIn = type === 'IN' || type === 'STOCK_IN' || type === 'stock_in';
                          const itemName = movement.itemName || '';
                          return (
                            <tr 
                              key={movement.id}
                              className="hover:bg-gray-50 transition-colors"
                            >
                              <td className="px-6 py-4">
                                <div>
                                  <div className="text-sm text-gray-800">{itemName}</div>
                                  <div className="text-xs text-gray-500 mt-0.5">{movement.id}</div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                {isIn ? (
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
                                <span className={cn(
                                  'text-sm font-medium',
                                  isIn ? 'text-green-700' : 'text-orange-700'
                                )}>
                                  {isIn ? '+' : '-'}{movement.quantity || 0}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm text-gray-600">{movement.note || '—'}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-sm text-gray-500">
                                  {formatDate(movement.date)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Job Stock Tab - Matching Reference UI */}
        {activeTab === 'job' && (
          <div className="h-full flex">
            {/* Left: Job List */}
            <div className="w-96 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-gray-800 font-semibold">Jobs</h2>
                <p className="text-sm text-gray-500 mt-0.5">Select a job to manage stock</p>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <div className="text-gray-500">Loading jobs...</div>
                  </div>
                ) : filteredJobs.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    No jobs available
                  </div>
                ) : (
                  filteredJobs.map(job => (
                    <button
                      key={job.id}
                      onClick={() => setSelectedJobId(job.id)}
                      className={cn(
                        'w-full text-left p-4 rounded-lg border transition-all',
                        String(selectedJobId) === String(job.id)
                          ? 'bg-[#e4f6de] border-[#267c38] shadow-sm'
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                      )}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-medium text-gray-800">{job.id}</div>
                        {getStatusBadge(job.status)}
                      </div>
                      <div className="text-sm text-gray-600 mb-1">{job.client_name || 'N/A'}</div>
                      <div className="text-sm text-gray-500">{job.plate_number || 'N/A'}</div>
                      <div className="text-xs text-gray-400 mt-2">
                        {job.brand || ''} {job.model || ''}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Right: Job Stock Details */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {selectedJob ? (
                <>
                  {/* Job Summary */}
                  <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h2 className="text-gray-800 font-semibold">{selectedJob.id}</h2>
                          {getStatusBadge(selectedJob.status)}
                        </div>
                        <div className="text-sm text-gray-600">
                          {selectedJob.plate_number || 'N/A'} • {selectedJob.brand || ''} {selectedJob.model || ''}
                        </div>
                      </div>
                      {canShowStockDone && (
                        <button
                          onClick={() => setShowConfirmDialog(true)}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          DONE
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Content Area */}
                  <div className="flex-1 overflow-y-auto p-6">
                    <div className="max-w-4xl mx-auto space-y-6">
                      {/* Issue Stock Form */}
                      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h3 className="text-gray-800 font-semibold mb-4">Issue Stock to Job</h3>

                        {!canIssueStock && (
                          <div className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-sm text-amber-800 font-medium">
                                Stock issuance not available
                              </p>
                              <p className="text-sm text-amber-700 mt-1">
                                This job must have status "AWAITING_STOCK" to issue stock items.
                              </p>
                            </div>
                          </div>
                        )}

                        <form onSubmit={handleIssueStock} className="space-y-5">
                          {/* Source Selection */}
                          <div>
                            <label className="block text-sm text-gray-700 mb-3">
                              Source <span className="text-red-500">*</span>
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                              <button
                                type="button"
                                onClick={() => setIssueForm({ ...issueForm, source: 'STOCK' })}
                                disabled={!canIssueStock}
                                className={cn(
                                  'px-4 py-2.5 rounded-lg text-sm transition-all',
                                  issueForm.source === 'STOCK'
                                    ? 'bg-green-100 text-green-700 ring-2 ring-green-200'
                                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100',
                                  !canIssueStock && 'opacity-50 cursor-not-allowed'
                                )}
                              >
                                From Stock
                              </button>
                              <button
                                type="button"
                                onClick={() => setIssueForm({ ...issueForm, source: 'OUTSIDE' })}
                                disabled={!canIssueStock}
                                className={cn(
                                  'px-4 py-2.5 rounded-lg text-sm transition-all',
                                  issueForm.source === 'OUTSIDE'
                                    ? 'bg-green-100 text-green-700 ring-2 ring-green-200'
                                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100',
                                  !canIssueStock && 'opacity-50 cursor-not-allowed'
                                )}
                              >
                                Outside Source
                              </button>
                            </div>
                          </div>

                          {/* Conditional Fields */}
                          {issueForm.source === 'STOCK' ? (
                            <div>
                              <label className="block text-sm text-gray-700 mb-2">
                                Stock Item <span className="text-red-500">*</span>
                              </label>
                              <select
                                value={issueForm.stockItemId}
                                onChange={(e) => setIssueForm({ ...issueForm, stockItemId: e.target.value })}
                                disabled={!canIssueStock}
                                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                required
                              >
                                <option value="">Select an item...</option>
                                {normalizedStockItems.map(item => {
                                  const balance = item.balance || 0;
                                  const unitPrice = item.unitPrice || 0;
                                  return (
                                    <option key={item.id} value={item.id}>
                                      {item.name} (Balance: {balance}, Price: {unitPrice.toLocaleString()} RWF)
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm text-gray-700 mb-2">
                                  Item Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                  type="text"
                                  value={issueForm.outsideItemName}
                                  onChange={(e) => setIssueForm({ ...issueForm, outsideItemName: e.target.value })}
                                  placeholder="e.g., Custom Part"
                                  disabled={!canIssueStock}
                                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                  required
                                />
                              </div>
                              <div>
                                <label className="block text-sm text-gray-700 mb-2">
                                  Unit Price (RWF) <span className="text-red-500">*</span>
                                </label>
                                <input
                                  type="number"
                                  value={issueForm.outsideUnitPrice}
                                  onChange={(e) => setIssueForm({ ...issueForm, outsideUnitPrice: e.target.value })}
                                  placeholder="0"
                                  step="any"
                                  min="0"
                                  disabled={!canIssueStock}
                                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                  required
                                />
                              </div>
                            </div>
                          )}

                          {/* Quantity */}
                          <div>
                            <label className="block text-sm text-gray-700 mb-2">
                              Quantity <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={issueForm.quantity}
                              onChange={(e) => setIssueForm({ ...issueForm, quantity: e.target.value })}
                              placeholder="0"
                              disabled={!canIssueStock}
                              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                              required
                            />
                          </div>

                          {/* Submit Button */}
                          <Button
                            type="submit"
                            disabled={!canIssueStock || submitting}
                            loading={submitting}
                            className="w-full px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#267c38]"
                          >
                            Issue to Job
                          </Button>
                        </form>
                      </div>

                      {/* Job Stock Lines */}
                      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200">
                          <h3 className="text-gray-800 font-semibold">Issued Stock</h3>
                        </div>

                        {jobStock.length === 0 ? (
                          <div className="p-12 text-center">
                            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">No stock issued yet</p>
                          </div>
                        ) : (
                          <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                              <tr>
                                <th className="text-left px-6 py-3 text-xs text-gray-600">Item</th>
                                <th className="text-left px-6 py-3 text-xs text-gray-600">Source</th>
                                <th className="text-right px-6 py-3 text-xs text-gray-600">Qty</th>
                                <th className="text-right px-6 py-3 text-xs text-gray-600">Unit Price</th>
                                <th className="text-left px-6 py-3 text-xs text-gray-600">Updated</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {jobStock.map(line => (
                                <tr key={line.id} className="hover:bg-gray-50 transition-colors">
                                  <td className="px-6 py-4">
                                    <span className="text-sm text-gray-800">{line.item_name || line.itemName}</span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className={cn(
                                      'px-2.5 py-1 rounded-lg text-xs',
                                      line.source === 'STOCK'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'bg-purple-100 text-purple-700'
                                    )}>
                                      {line.source}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <span className="text-sm text-gray-800">{line.quantity}</span>
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <span className="text-sm text-gray-800">
                                      {parseFloat(line.unit_price || line.unitPrice || 0).toLocaleString()} RWF
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className="text-sm text-gray-500">
                                      {formatDate(line.updated_at || line.updatedAt || line.created_at || line.createdAt)}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>

                      {/* Read-only Quotation View */}
                      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                          <div>
                            <h3 className="text-gray-800 font-semibold">Quotation (Read-Only)</h3>
                            <p className="text-xs text-gray-500 mt-0.5">
                              Manager-defined quotation for this job. Storekeeper cannot edit.
                            </p>
                          </div>
                        </div>

                        {jobQuotation.loading ? (
                          <div className="p-6 text-center text-sm text-gray-500">
                            Loading quotation...
                          </div>
                        ) : !jobQuotation.quotation ? (
                          <div className="p-6 text-center text-sm text-gray-500">
                            No quotation available for this job.
                          </div>
                        ) : (
                          <>
                            <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div className="text-sm text-gray-600">
                                <div>
                                  Quotation ID:{' '}
                                  <span className="font-medium text-gray-800">{jobQuotation.quotation.id}</span>
                                </div>
                                <div>
                                  Status:{' '}
                                  <span className="font-medium text-gray-800">
                                    {jobQuotation.quotation.status}
                                  </span>
                                </div>
                              </div>
                              <div className="text-sm text-gray-800">
                                <div>
                                  Estimated Total:{' '}
                                  <span className="font-semibold">
                                    {Number(jobQuotation.quotation.grand_total || 0).toLocaleString()} RWF
                                  </span>
                                </div>
                              </div>
                            </div>

                            {(jobQuotation.items.filter(item => item.type === 'STOCK')).length === 0 ? (
                              <div className="p-6 text-center text-sm text-gray-500">
                                No stock items in quotation.
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-sm">
                                  <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                      <th className="px-6 py-3 text-left text-xs text-gray-600">Type</th>
                                      <th className="px-6 py-3 text-left text-xs text-gray-600">Description</th>
                                      <th className="px-6 py-3 text-right text-xs text-gray-600">Qty</th>
                                      <th className="px-6 py-3 text-right text-xs text-gray-600">Unit Price</th>
                                      <th className="px-6 py-3 text-right text-xs text-gray-600">Line Total</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100">
                                    {jobQuotation.items.filter(item => item.type === 'STOCK').map((item) => (
                                      <tr key={item.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-3 text-xs text-gray-700">{item.type}</td>
                                        <td className="px-6 py-3 text-sm text-gray-800">{item.description}</td>
                                        <td className="px-6 py-3 text-right text-sm text-gray-800">
                                          {Number(item.quantity || 0).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-3 text-right text-sm text-gray-800">
                                          {Number(item.unit_price || 0).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-3 text-right text-sm text-gray-800">
                                          {Number(item.line_total || 0).toLocaleString()}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">Select a job to manage stock</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Stock Form Modal */}
      {showAddStockForm && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-gray-800 font-semibold">Add Stock Item</h3>
              <button
                onClick={() => {
                  setShowAddStockForm(false);
                  setNewStockItem({ name: '', category: 'Spare Parts', unitPrice: '', initialQuantity: '' });
                  setError('');
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStockItem} className="p-6 space-y-5">
              {error && (
                <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Item Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newStockItem.name}
                  onChange={(e) => setNewStockItem({ ...newStockItem, name: e.target.value })}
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
                  value={newStockItem.category}
                  onChange={(e) => setNewStockItem({ ...newStockItem, category: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  required
                >
                  {STOCK_CATEGORIES.map(cat => (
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
                    value={newStockItem.unitPrice}
                    onChange={(e) => setNewStockItem({ ...newStockItem, unitPrice: e.target.value })}
                    placeholder="0"
                    step="any"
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
                    min="0"
                    step="1"
                    value={newStockItem.initialQuantity}
                    onChange={(e) => setNewStockItem({ ...newStockItem, initialQuantity: e.target.value })}
                    placeholder="0"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddStockForm(false);
                    setNewStockItem({ name: '', category: 'Spare Parts', unitPrice: '', initialQuantity: '' });
                    setError('');
                  }}
                  className="flex-1 px-4 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  disabled={submitting}
                  loading={submitting}
                  className="flex-1 px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors disabled:opacity-50"
                >
                  Save Item
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Movement Form Modal */}
      {showAddMovementForm && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-gray-800 font-semibold">Add Movement</h3>
              <button
                onClick={() => {
                  setShowAddMovementForm(false);
                  setNewMovement({ stockItemId: '', type: 'IN', quantity: '', note: '' });
                  setError('');
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMovement} className="p-6 space-y-5">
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
                  value={newMovement.stockItemId}
                  onChange={(e) => setNewMovement({ ...newMovement, stockItemId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  required
                >
                  <option value="">Select an item...</option>
                  {normalizedStockItems.map(item => {
                    const balance = item.balance || 0;
                    return (
                      <option key={item.id} value={item.id}>
                        {item.name} (Balance: {balance})
                      </option>
                    );
                  })}
                </select>
                {selectedStockItem && (
                  <p className="mt-1.5 text-xs text-gray-500">
                    Current balance: <span className="font-medium">{selectedStockItem.balance || 0}</span> units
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
                    onClick={() => setNewMovement({ ...newMovement, type: 'IN' })}
                    className={cn(
                      'px-4 py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2',
                      newMovement.type === 'IN'
                        ? 'bg-green-100 text-green-700 ring-2 ring-green-200'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    )}
                  >
                    <ArrowDownCircle className="w-4 h-4" />
                    Stock IN
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMovement({ ...newMovement, type: 'OUT' })}
                    className={cn(
                      'px-4 py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2',
                      newMovement.type === 'OUT'
                        ? 'bg-orange-100 text-orange-700 ring-2 ring-orange-200'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    )}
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
                  min="1"
                  step="1"
                  value={newMovement.quantity}
                  onChange={(e) => setNewMovement({ ...newMovement, quantity: e.target.value })}
                  placeholder="0"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-2">
                  Note
                </label>
                <textarea
                  value={newMovement.note}
                  onChange={(e) => setNewMovement({ ...newMovement, note: e.target.value })}
                  placeholder="e.g., Supplier delivery, Issued to JOB-XXX..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddMovementForm(false);
                    setNewMovement({ stockItemId: '', type: 'IN', quantity: '', note: '' });
                    setError('');
                  }}
                  className="flex-1 px-4 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  disabled={submitting}
                  loading={submitting}
                  className="flex-1 px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] transition-colors disabled:opacity-50"
                >
                  Save Movement
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DONE confirmation dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="p-6">
              <h3 className="text-gray-800 font-semibold mb-2">Submit DONE (Store Keeper)</h3>
              <p className="text-sm text-gray-600 mb-6">
                Submit DONE for job <strong>{selectedJob?.id}</strong>? This will permanently lock job stock and set status to STOCK_CONFIRMED.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirmDialog(false)}
                  className="flex-1 px-4 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <Button
                  onClick={handleStockDone}
                  disabled={submitting}
                  loading={submitting}
                  className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  DONE
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
