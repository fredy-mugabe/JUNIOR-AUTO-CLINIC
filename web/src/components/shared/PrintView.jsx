import { useEffect } from 'react';
import { cn } from '../../utils/cn';

/**
 * PrintView Component
 * Print-optimized layout component for job cards and reports
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to print
 * @param {boolean} props.autoPrint - Whether to trigger print dialog automatically
 * @param {Function} props.onPrintComplete - Callback after print
 * @param {string} props.className - Additional CSS classes
 */
export function PrintView({ children, autoPrint = false, onPrintComplete, className }) {
  useEffect(() => {
    if (autoPrint) {
      // Small delay to ensure content is rendered
      const timer = setTimeout(() => {
        window.print();
        if (onPrintComplete) {
          onPrintComplete();
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [autoPrint, onPrintComplete]);

  return (
    <div
      className={cn(
        'print-view bg-white p-8',
        'print:p-0 print:m-0',
        className
      )}
    >
      {children}
    </div>
  );
}
