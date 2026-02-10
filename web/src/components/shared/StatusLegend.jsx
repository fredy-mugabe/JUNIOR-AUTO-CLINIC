import { cn } from '../../utils/cn';
import { JobStatus, STATUS_CONFIG } from '../../types';

/**
 * StatusLegend Component
 * Displays colored dots with labels for job statuses
 * Used in Manager dashboard header
 * 
 * @param {Object} props
 * @param {Array<JobStatus>} props.statuses - Array of statuses to display
 * @param {string} props.className - Additional CSS classes
 */
export function StatusLegend({ statuses = Object.values(JobStatus), className }) {
  return (
    <div className={cn('flex items-center gap-4 flex-wrap', className)}>
      {statuses.map((status) => {
        const config = STATUS_CONFIG[status];
        if (!config) return null;

        return (
          <div key={status} className="flex items-center gap-1.5">
            <div
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: getStatusDotColor(status),
              }}
            />
            <span className="text-xs text-gray-600">{config.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Get status dot color for legend and list dots
 * Returns actual color value (hex) for the dot - use consistently across all dashboards
 */
export function getStatusDotColor(status) {
  const colorMap = {
    [JobStatus.OPEN]: '#10b981', // green-500
    [JobStatus.INSPECTED]: '#3b82f6', // blue-500
    [JobStatus.AWAITING_STOCK]: '#eab308', // yellow-500
    [JobStatus.STOCK_CONFIRMED]: '#f97316', // orange-500
    [JobStatus.INVOICED]: '#a855f7', // purple-500
    [JobStatus.PARTIALLY_PAID]: '#ec4899', // pink-500
    [JobStatus.PAID]: '#14b8a6', // teal-500
  };
  return colorMap[status] || '#6b7280';
}
