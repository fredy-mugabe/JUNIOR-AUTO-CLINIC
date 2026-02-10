import { cn } from '../../utils/cn';

/**
 * TabNavigation Component
 * Horizontal tab navigation for switching between views
 * 
 * @param {Object} props
 * @param {Array} props.tabs - Array of {id, label, icon?} objects
 * @param {string} props.activeTab - Currently active tab ID
 * @param {Function} props.onTabChange - Tab change handler: (tabId) => void
 * @param {string} props.className - Additional CSS classes
 */
export function TabNavigation({ tabs = [], activeTab, onTabChange, className }) {
  if (!tabs || tabs.length === 0) {
    return null;
  }

  return (
    <div className={cn('border-b border-gray-200', className)}>
      <nav className="flex space-x-1" aria-label="Tabs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange && onTabChange(tab.id)}
              className={cn(
                'px-4 py-3 text-sm font-medium transition-colors',
                'border-b-2',
                isActive
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-600 hover:text-gray-800 hover:border-gray-300'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="flex items-center gap-2">
                {tab.icon && <span className="text-base">{tab.icon}</span>}
                {tab.label}
              </div>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
