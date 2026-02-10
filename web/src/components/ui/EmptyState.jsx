import { Inbox } from 'lucide-react';

/**
 * Empty State Component
 * Displays a message when there's no data to show
 * 
 * @param {Object} props
 * @param {string} props.message - Message to display
 * @param {string} props.description - Optional description
 * @param {React.ReactNode} props.action - Optional action button/element
 */
export function EmptyState({ message, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <Inbox className="h-12 w-12 text-gray-400 mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-1">{message}</h3>
      {description && (
        <p className="text-sm text-gray-500 mb-4 text-center max-w-sm">
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}
