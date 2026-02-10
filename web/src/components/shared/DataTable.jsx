import { useState } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';
import { EmptyState } from '../ui/EmptyState';
import { cn } from '../../utils/cn';

/**
 * DataTable Component
 * Professional sortable data table with status badges and empty states
 * Fully responsive for mobile, tablet, and desktop
 * 
 * @param {Object} props
 * @param {Array} props.data - Array of data objects to display
 * @param {Array} props.columns - Column configuration array
 * @param {string} props.sortField - Current sort field
 * @param {string} props.sortDirection - Current sort direction: 'asc' | 'desc'
 * @param {Function} props.onSort - Sort handler: (field) => void
 * @param {Function} props.onRowClick - Optional row click handler
 * @param {string} props.emptyMessage - Message to show when no data
 * @param {string} props.className - Additional CSS classes
 */
export function DataTable({
  data = [],
  columns = [],
  sortField,
  sortDirection,
  onSort,
  onRowClick,
  emptyMessage = 'No data found',
  className,
}) {
  const handleSort = (field) => {
    if (onSort) {
      onSort(field);
    }
  };

  const SortableHeader = ({ field, label, sortable = true }) => {
    if (!sortable) {
      return (
        <th className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 text-left text-xs sm:text-sm text-gray-600 font-medium">
          {label}
        </th>
      );
    }

    const isActive = sortField === field;
    
    return (
      <th className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 text-left">
        <button
          onClick={() => handleSort(field)}
          className="flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm text-gray-600 hover:text-gray-800 transition-colors group font-medium"
        >
          <span className="whitespace-nowrap">{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ChevronUp className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
            )
          ) : (
            <ChevronsUpDown className="w-3 h-3 sm:w-4 sm:h-4 opacity-0 group-hover:opacity-50 transition-opacity flex-shrink-0" />
          )}
        </button>
      </th>
    );
  };

  const renderCell = (column, row, rowIndex) => {
    const value = column.accessor ? column.accessor(row) : row[column.field];

    // Custom render function
    if (column.render) {
      return column.render(value, row, rowIndex);
    }

    // Status badge rendering
    if (column.type === 'status') {
      return <StatusBadge status={value} />;
    }

    // Default rendering
    return <span className="text-gray-800 text-xs sm:text-sm">{value || '-'}</span>;
  };

  if (!data || data.length === 0) {
    return (
      <div className={cn('bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden', className)}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-gray-100">
                {columns.map((column) => (
                  <SortableHeader
                    key={column.field}
                    field={column.field}
                    label={column.label}
                    sortable={column.sortable !== false}
                  />
                ))}
              </tr>
            </thead>
          </table>
        </div>
        <EmptyState message={emptyMessage} />
      </div>
    );
  }

  return (
    <div className={cn('bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100', className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[600px] sm:min-w-0">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              {columns.map((column) => (
                <SortableHeader
                  key={column.field}
                  field={column.field}
                  label={column.label}
                  sortable={column.sortable !== false}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={row.id || rowIndex}
                className={cn(
                  'border-b border-gray-50 hover:bg-gray-50 transition-colors',
                  onRowClick && 'cursor-pointer'
                )}
                onClick={() => onRowClick && onRowClick(row, rowIndex)}
              >
                {columns.map((column) => (
                  <td
                    key={column.field}
                    className="px-3 sm:px-4 md:px-6 py-3 sm:py-4"
                  >
                    {renderCell(column, row, rowIndex)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
