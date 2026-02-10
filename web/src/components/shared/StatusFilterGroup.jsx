import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { JobStatus, STATUS_CONFIG } from '../../types';

/**
 * Status Filter Group Component
 * Horizontal filter chips for job statuses
 * Fully responsive with horizontal scroll on mobile
 * 
 * @param {Object} props
 * @param {JobStatus|null} props.selectedStatus - Currently selected status
 * @param {Function} props.onStatusChange - Callback when status changes
 * @param {Array<JobStatus>} props.availableStatuses - Available statuses to show
 * @param {string} props.className - Additional CSS classes
 */
export function StatusFilterGroup({
  selectedStatus,
  onStatusChange,
  availableStatuses = Object.values(JobStatus),
  className,
}) {
  const handleStatusClick = (status) => {
    if (selectedStatus === status) {
      // Deselect if clicking the same status
      onStatusChange(null);
    } else {
      onStatusChange(status);
    }
  };

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {availableStatuses.map((status) => {
        const config = STATUS_CONFIG[status];
        const isSelected = selectedStatus === status;

        return (
          <button
            key={status}
            onClick={() => handleStatusClick(status)}
            className={cn(
              'px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
              isSelected
                ? `${config.bgColor} ${config.textColor}`
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 active:bg-gray-300'
            )}
          >
            {config.label}
          </button>
        );
      })}
    </div>
  );
}
