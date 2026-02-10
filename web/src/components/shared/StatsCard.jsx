import { Card } from '../ui/Card';
import { cn } from '../../utils/cn';

/**
 * Stats Card Component
 * Displays a metric with label, matching reference UI design
 * Fully responsive for mobile, tablet, and desktop
 * 
 * @param {Object} props
 * @param {string} props.label - Label text
 * @param {string|number} props.value - Value to display
 * @param {string} props.color - Optional color variant: 'default' | 'green' | 'blue' | 'orange' | 'red' | 'teal'
 * @param {string} props.className - Additional CSS classes
 */
export function StatsCard({ label, value, color = 'default', className }) {
  const colorClasses = {
    default: 'text-gray-800',
    green: 'text-green-700',
    blue: 'text-blue-700',
    orange: 'text-orange-700',
    red: 'text-red-700',
    teal: 'text-teal-700',
  };

  return (
    <Card className={cn('p-3 sm:p-4 md:p-5', className)}>
      <div className="text-xs sm:text-sm text-gray-500 mb-1 truncate">{label}</div>
      <div className={cn(
        'text-xl sm:text-2xl md:text-3xl font-semibold truncate',
        colorClasses[color] || colorClasses.default
      )}>
        {value}
      </div>
    </Card>
  );
}
