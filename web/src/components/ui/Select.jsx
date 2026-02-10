import { cn } from '../../utils/cn';

/**
 * Select Component
 * Dropdown select with error handling
 * 
 * @param {Object} props
 * @param {string} props.label - Select label
 * @param {string} props.error - Error message
 * @param {boolean} props.required - Whether field is required
 * @param {Array} props.options - Array of {value, label} objects
 * @param {string} props.className - Additional CSS classes
 */
export function Select({
  label,
  error,
  required = false,
  options = [],
  className,
  id,
  ...props
}) {
  const selectId = id || `select-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm text-gray-700 mb-2"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'w-full px-4 py-2.5 bg-gray-50 border rounded-lg',
          'text-gray-800',
          'focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent',
          'transition-all disabled:opacity-50 disabled:cursor-not-allowed',
          error
            ? 'border-red-300 focus:ring-red-500'
            : 'border-gray-200',
          className
        )}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${selectId}-error` : undefined}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p
          id={`${selectId}-error`}
          className="mt-1.5 text-sm text-red-600"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
