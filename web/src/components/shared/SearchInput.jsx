import { Search } from 'lucide-react';
import { Input } from '../ui/Input';
import { cn } from '../../utils/cn';

/**
 * Search Input Component
 * Search field with icon, matching reference UI design
 * Fully responsive for mobile, tablet, and desktop
 * 
 * @param {Object} props
 * @param {string} props.placeholder - Placeholder text
 * @param {string} props.value - Input value
 * @param {Function} props.onChange - Change handler
 * @param {string} props.className - Additional CSS classes
 */
export function SearchInput({ placeholder, value, onChange, className, ...props }) {
  return (
    <div className={cn('relative w-full', className)}>
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
      <Input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="pl-9 sm:pl-10 w-full"
        {...props}
      />
    </div>
  );
}
