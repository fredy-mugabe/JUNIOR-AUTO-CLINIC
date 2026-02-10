import { JobStatus } from './ReceptionistDashboard';
import { X } from 'lucide-react';

interface FilterBarProps {
  selectedStatuses: JobStatus[];
  onStatusToggle: (status: JobStatus) => void;
  onClearFilters: () => void;
}

const STATUS_OPTIONS: { value: JobStatus; label: string; color: string }[] = [
  { value: 'OPEN', label: 'Open', color: 'bg-green-100 text-green-700 hover:bg-green-200' },
  { value: 'INSPECTED', label: 'Inspected', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
  { value: 'AWAITING_STOCK', label: 'Awaiting Stock', color: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' },
  { value: 'STOCK_CONFIRMED', label: 'Stock Confirmed', color: 'bg-orange-100 text-orange-700 hover:bg-orange-200' },
  { value: 'INVOICED', label: 'Invoiced', color: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
  { value: 'PARTIALLY_PAID', label: 'Partially Paid', color: 'bg-pink-100 text-pink-700 hover:bg-pink-200' },
  { value: 'PAID', label: 'Paid', color: 'bg-teal-100 text-teal-700 hover:bg-teal-200' }
];

export function FilterBar({ selectedStatuses, onStatusToggle, onClearFilters }: FilterBarProps) {
  const hasActiveFilters = selectedStatuses.length > 0;

  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm text-gray-700">Filter by Status</h3>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Clear all
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((option) => {
          const isSelected = selectedStatuses.includes(option.value);
          return (
            <button
              key={option.value}
              onClick={() => onStatusToggle(option.value)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                isSelected 
                  ? `${option.color} ring-2 ring-offset-1 ring-gray-300` 
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
