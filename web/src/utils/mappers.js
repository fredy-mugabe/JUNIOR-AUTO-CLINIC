/**
 * Data Mapper Utilities
 * Transform API responses to UI view models
 * Ensures clean separation between API data and UI display logic
 */

import { JobStatus } from '../types';

/**
 * Maps API job object to JobRowVM for table display
 * @param {Object} job - Job object from API
 * @returns {Object} JobRowVM
 */
export function mapJobToRowVM(job) {
  return {
    id: job.id || job.job_id || '',
    clientName: job.client_name || job.clientName || '',
    plateNumber: job.plate_number || job.plateNumber || '',
    status: job.status || JobStatus.OPEN,
    createdDate: formatDate(job.created_date || job.createdDate || job.created_at),
    canEdit: job.status === JobStatus.OPEN,
    // Include full job object for detail views
    raw: job,
  };
}

/**
 * Maps array of jobs to JobStatsVM
 * @param {Array} jobs - Array of job objects
 * @returns {Object} JobStatsVM
 */
export function mapJobsToStats(jobs) {
  const openJobs = jobs.filter(job => job.status === JobStatus.OPEN).length;
  const inProgressJobs = jobs.filter(job =>
    [JobStatus.INSPECTED, JobStatus.AWAITING_STOCK, JobStatus.STOCK_CONFIRMED].includes(job.status)
  ).length;
  const completedJobs = jobs.filter(job => job.status === JobStatus.PAID).length;

  return {
    total: jobs.length,
    open: openJobs,
    inProgress: inProgressJobs,
    completed: completedJobs,
  };
}

/**
 * Maps API stock item to StockItemRowVM
 * @param {Object} item - Stock item from API
 * @returns {Object} StockItemRowVM
 */
export function mapStockItemToRowVM(item) {
  const balance = item.balance || item.quantity || 0;
  const unitPrice = item.unit_price || item.unitPrice || 0;
  const totalValue = balance * unitPrice;

  let stockStatus = 'in_stock';
  if (balance === 0) {
    stockStatus = 'out_of_stock';
  } else if (balance < 10) {
    stockStatus = 'low_stock';
  }

  return {
    id: item.id || item.stock_id || '',
    name: item.name || item.item_name || '',
    sku: item.sku || item.item_code || '',
    category: item.category || '',
    unitPrice: unitPrice,
    balance: balance,
    totalValue: totalValue,
    stockStatus: stockStatus,
    raw: item,
  };
}

/**
 * Maps array of stock items to StockStatsVM
 * @param {Array} items - Array of stock item objects
 * @returns {Object} StockStatsVM
 */
export function mapStockItemsToStats(items) {
  let totalValue = 0;
  let inStock = 0;
  let lowStock = 0;
  let outOfStock = 0;

  items.forEach(item => {
    const balance = item.balance || item.quantity || 0;
    const unitPrice = item.unit_price || item.unitPrice || 0;
    totalValue += balance * unitPrice;

    if (balance === 0) {
      outOfStock++;
    } else if (balance < 10) {
      lowStock++;
    } else {
      inStock++;
    }
  });

  return {
    totalItems: items.length,
    inStock,
    lowStock,
    outOfStock,
    totalValue,
  };
}

/**
 * Maps API movement to MovementRowVM
 * @param {Object} movement - Movement object from API
 * @returns {Object} MovementRowVM
 */
export function mapMovementToRowVM(movement) {
  // Normalize movement type: API uses 'IN'/'OUT', normalize to lowercase for consistency
  const rawType = movement.type || movement.movement_type || 'IN';
  const normalizedType = rawType.toUpperCase() === 'IN' || rawType === 'stock_in' || rawType === 'STOCK_IN' ? 'IN' : 'OUT';
  
  return {
    id: movement.id || movement.movement_id || '',
    itemName: movement.stock_item_name || movement.item_name || movement.itemName || '',
    type: normalizedType,
    quantity: movement.quantity || 0,
    date: formatDate(movement.date || movement.created_at || movement.created_date),
    note: movement.note || '',
    raw: movement,
  };
}

/**
 * Maps array of movements to MovementStatsVM
 * @param {Array} movements - Array of movement objects
 * @returns {Object} MovementStatsVM
 */
export function mapMovementsToStats(movements) {
  let stockIn = 0;
  let stockOut = 0;

  movements.forEach(movement => {
    const rawType = movement.type || movement.movement_type || 'IN';
    const quantity = movement.quantity || 0;
    
    // Normalize: 'IN', 'stock_in', 'STOCK_IN' all count as stock in
    const normalizedType = rawType.toUpperCase();
    if (normalizedType === 'IN' || normalizedType === 'STOCK_IN') {
      stockIn += quantity;
    } else {
      stockOut += quantity;
    }
  });

  return {
    totalMovements: movements.length,
    stockIn,
    stockOut,
    netChange: stockIn - stockOut,
  };
}

/**
 * Formats date string to readable format
 * @param {string|Date} date - Date string or Date object
 * @returns {string} Formatted date string
 */
function formatDate(date) {
  if (!date) return '';

  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return String(date);
  }
}
