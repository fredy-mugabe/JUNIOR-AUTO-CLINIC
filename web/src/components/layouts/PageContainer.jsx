import { cn } from '../../utils/cn';

/**
 * Page Container Component
 * Main page wrapper with consistent spacing and background
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Page content
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.fullWidth - Whether container should be full width
 */
export function PageContainer({ children, className, fullWidth = false }) {
  return (
    <div className={cn('min-h-screen bg-gray-50', className)}>
      <div className={cn(
        fullWidth ? 'w-full' : 'max-w-7xl mx-auto',
        'px-4 sm:px-6 lg:px-8 py-6 sm:py-8'
      )}>
        {children}
      </div>
    </div>
  );
}
