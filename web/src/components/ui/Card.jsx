import { cn } from '../../utils/cn';

/**
 * Card Component
 * Container component for grouping related content
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card content
 * @param {string} props.className - Additional CSS classes
 * @param {string} props.title - Optional card title
 */
export function Card({ children, className, title, ...props }) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl shadow-sm border border-gray-100',
        className
      )}
      {...props}
    >
      {title && (
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
        </div>
      )}
      <div className={title ? 'p-6' : 'p-5'}>
        {children}
      </div>
    </div>
  );
}
