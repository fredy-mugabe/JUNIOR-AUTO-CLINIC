import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_LABELS } from '../../config/roles';

/**
 * DashboardHeader Component
 * Header component for dashboards with logo, title, and action buttons
 * Fully responsive for mobile, tablet, and desktop
 * Includes user info display
 * Matches reference UI design
 * 
 * @param {Object} props
 * @param {string} props.title - Dashboard title
 * @param {string} props.subtitle - Dashboard subtitle/description
 * @param {string} props.logo - Logo image source (optional)
 * @param {React.ReactNode} props.primaryAction - Primary action button/element
 * @param {Function} props.onLogout - Logout handler
 * @param {React.ReactNode} props.extraActions - Additional action elements
 * @param {React.ReactNode} props.statusLegend - Optional status legend
 * @param {boolean} props.showUserInfo - Whether to show user info (default: true)
 * @param {string} props.className - Additional CSS classes
 */
export function DashboardHeader({
  title,
  subtitle,
  logo,
  primaryAction,
  onLogout,
  extraActions,
  statusLegend,
  showUserInfo = true,
  className,
}) {
  const { user } = useAuth();
  const roleLabel = user ? (ROLE_LABELS[user.role] || user.role) : '';

  return (
    <div className={cn('mb-6 sm:mb-8', className)}>
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6 mb-4 sm:mb-6">
        {/* Left: Logo and Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {logo && (
            <img 
              src={logo} 
              alt="J.A.C" 
              className="h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 flex-shrink-0 object-contain"
              onError={(e) => {
                // Fallback if logo fails to load
                console.error('Logo failed to load');
                e.target.style.display = 'none';
              }}
            />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-800 truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5 line-clamp-1">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        
        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* User Info - Hidden on mobile, shown on tablet+ */}
          {showUserInfo && user && (
            <div className="hidden md:flex flex-col items-end text-xs text-gray-600">
              <span className="font-medium text-gray-800">{user.username}</span>
              <span className="text-gray-500">{roleLabel}</span>
            </div>
          )}
          
          {/* Status Legend - Hidden on mobile, shown on tablet+ */}
          {statusLegend && (
            <div className="hidden md:flex items-center gap-3 lg:gap-4 text-xs lg:text-sm text-gray-600">
              {statusLegend}
            </div>
          )}
          
          {primaryAction && (
            <div className="flex-shrink-0">
              {primaryAction}
            </div>
          )}
          
          {extraActions && (
            <div className="flex items-center gap-2 flex-shrink-0">
              {extraActions}
            </div>
          )}
          
          {onLogout && (
            <Button 
              variant="secondary" 
              onClick={onLogout}
              size="sm"
              className="flex-shrink-0"
            >
              <span className="hidden sm:inline">Logout</span>
              <span className="sm:hidden">Out</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
