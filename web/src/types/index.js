/**
 * Type definitions and view models for UI components
 * These types represent the data structures used in the UI layer
 * Separate from API types to allow for UI-specific transformations
 */

/**
 * Job Status Enum - matches backend status values
 */
export const JobStatus = {
  OPEN: 'OPEN',
  INSPECTED: 'INSPECTED',
  AWAITING_STOCK: 'AWAITING_STOCK',
  STOCK_CONFIRMED: 'STOCK_CONFIRMED',
  INVOICED: 'INVOICED',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
};

/**
 * Job View Model - for table display
 * @typedef {Object} JobRowVM
 * @property {string} id - Job ID
 * @property {string} clientName - Client name
 * @property {string} plateNumber - Vehicle plate number
 * @property {JobStatus} status - Job status
 * @property {string} createdDate - Formatted creation date
 * @property {boolean} canEdit - Whether job can be edited
 */
export const JobRowVM = {};

/**
 * Job Statistics View Model
 * @typedef {Object} JobStatsVM
 * @property {number} total - Total number of jobs
 * @property {number} open - Number of open jobs
 * @property {number} inProgress - Number of in-progress jobs
 * @property {number} completed - Number of completed jobs
 */
export const JobStatsVM = {};

/**
 * Stock Item View Model - for table display
 * @typedef {Object} StockItemRowVM
 * @property {string} id - Stock item ID
 * @property {string} name - Item name
 * @property {string} sku - Stock keeping unit
 * @property {string} category - Item category
 * @property {number} unitPrice - Price per unit (RWF)
 * @property {number} balance - Current stock balance
 * @property {number} totalValue - Calculated total value (unitPrice * balance)
 * @property {'in_stock'|'low_stock'|'out_of_stock'} stockStatus - Stock status
 */
export const StockItemRowVM = {};

/**
 * Stock Statistics View Model
 * @typedef {Object} StockStatsVM
 * @property {number} totalItems - Total number of stock items
 * @property {number} inStock - Number of items in stock
 * @property {number} lowStock - Number of items with low stock (<10)
 * @property {number} outOfStock - Number of items out of stock
 * @property {number} totalValue - Total value of all stock (RWF)
 */
export const StockStatsVM = {};

/**
 * Movement View Model - for movements table
 * @typedef {Object} MovementRowVM
 * @property {string} id - Movement ID
 * @property {string} itemName - Stock item name
 * @property {'stock_in'|'stock_out'} type - Movement type
 * @property {number} quantity - Quantity moved
 * @property {string} date - Formatted movement date
 * @property {string} reference - Reference number or job ID
 */
export const MovementRowVM = {};

/**
 * Movement Statistics View Model
 * @typedef {Object} MovementStatsVM
 * @property {number} totalMovements - Total number of movements
 * @property {number} stockIn - Total stock in movements
 * @property {number} stockOut - Total stock out movements
 * @property {number} netChange - Net change (stockIn - stockOut)
 */
export const MovementStatsVM = {};

/**
 * Status Badge Configuration
 * Maps job status to display configuration
 */
export const STATUS_CONFIG = {
  [JobStatus.OPEN]: { 
    label: 'Open', 
    bgColor: 'bg-green-100', 
    textColor: 'text-green-700' 
  },
  [JobStatus.INSPECTED]: { 
    label: 'Inspected', 
    bgColor: 'bg-blue-100', 
    textColor: 'text-blue-700' 
  },
  [JobStatus.AWAITING_STOCK]: { 
    label: 'Awaiting Stock', 
    bgColor: 'bg-yellow-100', 
    textColor: 'text-yellow-700' 
  },
  [JobStatus.STOCK_CONFIRMED]: { 
    label: 'Stock Confirmed', 
    bgColor: 'bg-orange-100', 
    textColor: 'text-orange-700' 
  },
  [JobStatus.INVOICED]: { 
    label: 'Invoiced', 
    bgColor: 'bg-purple-100', 
    textColor: 'text-purple-700' 
  },
  [JobStatus.PARTIALLY_PAID]: { 
    label: 'Partially Paid', 
    bgColor: 'bg-pink-100', 
    textColor: 'text-pink-700' 
  },
  [JobStatus.PAID]: { 
    label: 'Paid', 
    bgColor: 'bg-teal-100', 
    textColor: 'text-teal-700' 
  },
};
