import { AlertCircle } from 'lucide-react';
import { formatError } from '../../utils/errorHandler';

/**
 * Error Message Component
 * Displays error messages in a user-friendly format
 * 
 * @param {Object} props
 * @param {Error|string} props.error - Error object or error message
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.showIcon - Whether to show error icon
 */
export function ErrorMessage({ error, className = '', showIcon = true }) {
  if (!error) return null;

  const errorMessage = formatError(error);

  return (
    <div
      className={`flex items-start gap-2 px-4 py-3 bg-red-50 text-red-600 rounded-lg text-sm ${className}`}
      role="alert"
    >
      {showIcon && (
        <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
      )}
      <span>{errorMessage}</span>
    </div>
  );
}
