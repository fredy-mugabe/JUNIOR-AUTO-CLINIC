/**
 * Table Helper Utilities
 * Functions for sorting, filtering, and searching table data
 */

/**
 * Sorts an array of objects by a field
 * @param {Array} data - Array to sort
 * @param {string} field - Field to sort by
 * @param {string} direction - Sort direction: 'asc' | 'desc'
 * @param {Function} accessor - Optional accessor function for nested fields
 * @returns {Array} Sorted array
 */
export function sortData(data, field, direction, accessor) {
  if (!data || !Array.isArray(data)) return [];

  const sorted = [...data].sort((a, b) => {
    let aVal = accessor ? accessor(a) : a[field];
    let bVal = accessor ? accessor(b) : b[field];

    // Handle null/undefined
    if (aVal == null) return 1;
    if (bVal == null) return -1;

    // Handle dates
    if (aVal instanceof Date && bVal instanceof Date) {
      aVal = aVal.getTime();
      bVal = bVal.getTime();
    }

    // Handle strings
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      aVal = aVal.toLowerCase();
      bVal = bVal.toLowerCase();
    }

    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });

  return sorted;
}

/**
 * Filters data by search query
 * @param {Array} data - Array to filter
 * @param {string} query - Search query
 * @param {Array<string>} fields - Fields to search in
 * @returns {Array} Filtered array
 */
export function filterBySearch(data, query, fields) {
  if (!query || !query.trim()) return data;
  if (!data || !Array.isArray(data)) return [];

  const searchTerm = query.toLowerCase().trim();

  return data.filter((item) => {
    return fields.some((field) => {
      const value = item[field];
      if (value == null) return false;
      return String(value).toLowerCase().includes(searchTerm);
    });
  });
}

/**
 * Filters data by status
 * @param {Array} data - Array to filter
 * @param {string} statusField - Field name containing status
 * @param {string|null} status - Status to filter by (null = all)
 * @returns {Array} Filtered array
 */
export function filterByStatus(data, statusField, status) {
  if (!status) return data;
  if (!data || !Array.isArray(data)) return [];

  return data.filter((item) => item[statusField] === status);
}

/**
 * Combines multiple filters
 * @param {Array} data - Array to filter
 * @param {Object} filters - Filter configuration
 * @returns {Array} Filtered array
 */
export function applyFilters(data, filters) {
  let result = data || [];

  // Apply search filter
  if (filters.search && filters.searchFields) {
    result = filterBySearch(result, filters.search, filters.searchFields);
  }

  // Apply status filter
  if (filters.status && filters.statusField) {
    result = filterByStatus(result, filters.statusField, filters.status);
  }

  // Apply custom filters
  if (filters.custom && Array.isArray(filters.custom)) {
    filters.custom.forEach((filterFn) => {
      if (typeof filterFn === 'function') {
        result = result.filter(filterFn);
      }
    });
  }

  return result;
}
