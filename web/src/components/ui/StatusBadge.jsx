import { Badge } from './Badge';
import { STATUS_CONFIG, JobStatus } from '../../types';

/**
 * Status Badge Component
 * Displays job status with appropriate colors matching the reference UI
 * 
 * @param {Object} props
 * @param {JobStatus} props.status - Job status value
 * @param {string} props.className - Additional CSS classes
 */
export function StatusBadge({ status, className }) {
  const config = STATUS_CONFIG[status];

  if (!config) {
    // Fallback for unknown status
    return (
      <Badge variant="default" className={className}>
        {status}
      </Badge>
    );
  }

  return (
    <span
      className={`inline-flex px-3 py-1 rounded-full text-sm ${config.bgColor} ${config.textColor} ${className || ''}`}
    >
      {config.label}
    </span>
  );
}
