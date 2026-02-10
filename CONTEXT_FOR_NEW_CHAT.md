# Context Document for UI Migration Project

## ⚠️ CRITICAL RULES - READ FIRST

### Rule 1: Reference UI Project Isolation
**DO NOT import, copy, or connect code from `@UIs/JUNIOR AUTO Clinic/` into the main application (`web/src/`)**
- The `@UIs/JUNIOR AUTO Clinic/` folder is **STRICTLY for visual reference and learning purposes only**
- **DO NOT** use that project's components, utilities, or dependencies directly
- **DO NOT** attempt to merge or integrate the two projects - they are separate applications
- **DO** use screenshots and `changes.txt` files as visual/functional specifications
- **DO** manually replicate design patterns, layouts, and interactions by building new components from scratch
- **DO** reference the structure and component organization for planning, but implement independently

**Why:** Mixing the two projects would cause dependency conflicts, build errors, and architectural issues.

### Rule 2: Error Handling
- **First priority:** Make sure everything is set with proper error handling
- All components must include comprehensive error handling
- Network errors, API errors, validation errors must all be handled gracefully
- Display user-friendly error messages
- Log errors in development mode

### Rule 3: No Collisions
- New UI must replace existing UI so it doesn't cause collision or error
- Old CSS files should NOT be imported in new components
- Use Tailwind CSS for all new styling
- Keep new components in separate directory structure (`components/ui/`, `components/shared/`, `components/dashboards/`)

### Rule 4: Professional Design
- Make it professional and add anything that makes it more professional
- Match reference UI design exactly
- Use consistent spacing, typography, and colors
- Add professional details like:
  - Refresh buttons
  - Last updated timestamps
  - Results counts
  - Clear filters functionality
  - User info display

### Rule 5: Database Alignment
- New UI must connect to database perfectly without any confusion or misalignment
- Use existing API endpoints - DO NOT modify backend
- Use data mappers to transform API responses to UI view models
- Preserve all existing business logic
- Zero backend changes allowed

### Rule 6: Mobile & Tablet Friendly
- **Especially tablet friendly** - optimize for tablet experience
- All components must be fully responsive
- Use responsive breakpoints: mobile (< 640px), tablet (640px-1024px), desktop (> 1024px)
- Touch-friendly targets (min 44x44px)
- Horizontal scroll for tables on mobile
- Responsive text sizes and spacing

---

## Project Structure

### Main Application
- **Location:** `web/src/`
- **Tech Stack:** React 19.2.0, Vite, React Router DOM 7.12.0
- **Styling:** Tailwind CSS v3.4.0
- **Icons:** Lucide React

### Reference UI Project (Visual Reference Only)
- **Location:** `UIs/JUNIOR AUTO Clinic/`
- **Purpose:** Visual reference and learning - DO NOT import from here
- **Contains:** Screenshots, component examples, dummy data implementation

### UI Reference Folders
- **Location:** `UIs/`
- **Contains:**
  - `login/` - Login screen reference
  - `receptionist/` - Receptionist dashboard reference
  - `manager/` - Manager dashboard reference
  - `storekeeper/` - Storekeeper dashboard reference
  - `accountant/` - Accountant dashboard reference
- **Each folder contains:**
  - Screenshots showing final UI design
  - `changes.txt` file describing UI changes and enhancements

---

## Implementation Plan Reference

**File:** `UIs/implementation.md`

This file contains the complete phased implementation plan:
- Phase 0: UI Migration Scaffolding ✅ COMPLETE
- Phase 1: Shared UI Primitives + Layout System ✅ COMPLETE
- Phase 2: Login UI Replacement ✅ COMPLETE
- Phase 3: Receptionist Dashboard Migration ✅ COMPLETE
- Phase 4: Storekeeper Dashboard Migration ⏳ NEXT
- Phase 5: Manager Dashboard Migration ⏳ PENDING
- Phase 6: Accountant Dashboard Migration ⏳ PENDING
- Phase 7: Global Polish, Validation & Rollout ⏳ PENDING

---

## What Has Been Completed

### Phase 0 ✅
- Tailwind CSS installed and configured
- Component directory structure created
- Base UI components created (Button, Input, Select, Card, Badge, StatusBadge, LoadingSpinner, ErrorMessage, EmptyState)
- Utility functions (cn, errorHandler, mappers, tableHelpers)
- Type definitions
- CSS updated with Tailwind directives

### Phase 1 ✅
- DataTable component (sortable, with status badges, empty states)
- TabNavigation component
- Modal component
- DashboardHeader component
- PrintView component
- StatusLegend component
- Table helper utilities

### Phase 2 ✅
- Login page replaced with new UI
- Logo added (logo+short text.png)
- Matches reference screenshot exactly
- All authentication logic preserved

### Phase 3 ✅
- Receptionist Dashboard completely replaced
- Stats cards added (Total, Open, In Progress, Completed)
- Search functionality
- Status filter chips
- Sortable table
- JobFormModal component created
- All API calls preserved
- All business logic preserved

### Responsive Improvements ✅
- All components made responsive (mobile, tablet, desktop)
- Logo fixed to use `logo png.png` (circular J.A.C logo)
- User info display added
- Refresh button added
- Last updated timestamp
- Results count display
- Clear filters button
- Professional details throughout

---

## Key Files to Reference

### Implementation Plan
- `UIs/implementation.md` - Complete phased implementation plan

### Change Specifications
- `UIs/login/change.md.txt` - Login changes (logo added)
- `UIs/receptionist/changes.txt` - Stats + filter by status
- `UIs/storekeeper/changes.txt` - Sorting, search, stats, Total Value column
- `UIs/manager/changes.txt` - Outside cost description, various cost removed
- `UIs/accountant/changes.txt` - Various cost removed, outside cost description

### Screenshots (Visual Reference)
- `UIs/login/Screenshot 2026-01-21 142315.png` - Login design
- `UIs/receptionist/Screenshot 2026-01-21 142500.png` - Receptionist dashboard
- `UIs/manager/Screenshot 2026-01-21 165403.png` - Manager dashboard
- `UIs/manager/printed job card.png` - Print job card design
- `UIs/storekeeper/Screenshot 2026-01-21 182728.png` - Storekeeper dashboard
- Additional screenshots in each dashboard folder

### Current Application Structure
- `web/src/pages/Login.jsx` - ✅ New UI (Phase 2 complete)
- `web/src/pages/ReceptionistDashboard.jsx` - ✅ New UI (Phase 3 complete)
- `web/src/pages/ManagerDashboard.jsx` - ⏳ Old UI (needs Phase 5)
- `web/src/pages/StorekeeperDashboard.jsx` - ⏳ Old UI (needs Phase 4)
- `web/src/pages/AccountantDashboard.jsx` - ⏳ Old UI (needs Phase 6)

### Component Library (Reusable)
- `web/src/components/ui/` - Base UI components (Button, Input, Select, Card, Badge, StatusBadge, LoadingSpinner, ErrorMessage, EmptyState, Modal)
- `web/src/components/shared/` - Shared dashboard components (StatsCard, SearchInput, StatusFilterGroup, StatusLegend, DataTable, TabNavigation, DashboardHeader, PrintView)
- `web/src/components/dashboards/` - Role-specific components (JobFormModal)
- `web/src/components/layouts/` - Layout components (PageContainer)

### Utilities
- `web/src/utils/cn.js` - Class name merger
- `web/src/utils/errorHandler.js` - Error handling utilities
- `web/src/utils/mappers.js` - Data transformation functions
- `web/src/utils/tableHelpers.js` - Table sorting/filtering utilities

### Types
- `web/src/types/index.js` - Type definitions, JobStatus enum, STATUS_CONFIG

### Configuration
- `web/tailwind.config.js` - Tailwind configuration with design system colors
- `web/postcss.config.js` - PostCSS configuration
- `web/src/index.css` - Global styles with Tailwind directives

### Assets
- `web/src/assets/logo-login.png` - Login logo (logo+short text.png)
- `web/src/assets/logo-navbar.png` - Navbar logo (logo png.png) ✅ CORRECT ONE

### Documentation
- `web/PHASE0_SETUP.md` - Phase 0 completion details
- `web/PHASE1_COMPLETE.md` - Phase 1 completion details
- `web/PHASE2_COMPLETE.md` - Phase 2 completion details
- `web/PHASE3_COMPLETE.md` - Phase 3 completion details
- `web/RESPONSIVE_IMPROVEMENTS.md` - Responsive design improvements

---

## Current Status

### Completed Phases ✅
1. **Phase 0** - UI Migration Scaffolding
2. **Phase 1** - Shared UI Primitives + Layout System
3. **Phase 2** - Login UI Replacement
4. **Phase 3** - Receptionist Dashboard Migration
5. **Responsive Improvements** - Mobile, tablet, desktop optimization

### Next Phase ⏳
**Phase 4: Storekeeper Dashboard Migration**

**Requirements from `UIs/storekeeper/changes.txt`:**
1. Added sorting and search feature on 'stock' tab
2. Added stats of stock on 'stock' tab:
   - Stats: totalitems, in stock, low stock(<10), out of stock, total value
3. Added new column on 'stock' table called total value
4. On 'movement' tab:
   - Stats: total movements, stockin, stockout, netchange
   - Filtering and search

**Reference Screenshots:**
- `UIs/storekeeper/Screenshot 2026-01-21 182728.png` - Stock tab
- Additional screenshots in `UIs/storekeeper/` folder

**Current Storekeeper Dashboard:**
- Location: `web/src/pages/StorekeeperDashboard.jsx`
- Uses old UI - needs complete replacement
- Preserve all existing API calls and business logic

---

## Important Technical Details

### API Endpoints (DO NOT MODIFY)
- `GET /jobs` - Get all jobs
- `GET /jobs/:id` - Get job details
- `POST /jobs` - Create job
- `PATCH /jobs/:id` - Update job
- Stock endpoints (check existing StorekeeperDashboard.jsx)
- Movement endpoints (check existing StorekeeperDashboard.jsx)

### Data Mappers Available
- `mapJobToRowVM(job)` - Transform job to table row
- `mapJobsToStats(jobs)` - Calculate job statistics
- `mapStockItemToRowVM(item)` - Transform stock item to table row
- `mapStockItemsToStats(items)` - Calculate stock statistics
- `mapMovementToRowVM(movement)` - Transform movement to table row
- `mapMovementsToStats(movements)` - Calculate movement statistics

### Table Helpers Available
- `sortData(data, field, direction)` - Sort array by field
- `filterBySearch(data, query, fields)` - Filter by search query
- `filterByStatus(data, statusField, status)` - Filter by status
- `applyFilters(data, filters)` - Combine multiple filters

### Design System Colors
- Primary: `#267c38` (green)
- Primary Dark: `#1f6630`
- Primary Darker: `#1a5527`
- Status colors defined in `STATUS_CONFIG` (green, blue, yellow, orange, purple, pink, teal)

### Responsive Breakpoints
- Mobile: < 640px (sm)
- Tablet: 640px - 1024px (sm - lg)
- Desktop: > 1024px (lg+)

---

## Component Usage Examples

### Using DashboardHeader
```jsx
import { DashboardHeader } from '../components/shared/DashboardHeader';
import { Button } from '../components/ui/Button';
import logoNavbar from '../assets/logo-navbar.png';

<DashboardHeader
  title="Dashboard Title"
  subtitle="Dashboard description"
  logo={logoNavbar}  // ✅ Use logo-navbar.png
  primaryAction={<Button>New Item</Button>}
  onLogout={handleLogout}
  showUserInfo={true}
/>
```

### Using StatsCard
```jsx
import { StatsCard } from '../components/shared/StatsCard';

<StatsCard label="Total Items" value={100} color="default" />
<StatsCard label="In Stock" value={75} color="green" />
```

### Using DataTable
```jsx
import { DataTable } from '../components/shared/DataTable';

const columns = [
  { field: 'id', label: 'ID', sortable: true },
  { field: 'name', label: 'Name', sortable: true },
  { field: 'status', label: 'Status', type: 'status', sortable: true },
];

<DataTable
  data={data}
  columns={columns}
  sortField={sortField}
  sortDirection={sortDirection}
  onSort={handleSort}
/>
```

### Using TabNavigation
```jsx
import { TabNavigation } from '../components/shared/TabNavigation';

const tabs = [
  { id: 'stock', label: 'Stock' },
  { id: 'movements', label: 'Movements' },
];

<TabNavigation
  tabs={tabs}
  activeTab={activeTab}
  onTabChange={setActiveTab}
/>
```

---

## Database Schema Notes

### Outside Cost Description
- **Status:** Field already exists in backend (`job_costs.outside_cost_description`)
- **UI Implementation:** 
  - Add input field in Manager dashboard "Quotation & Costs" tab
  - Display on invoice if present in API response
  - Field is already supported by backend - just needs UI display

### Invoice Rendering
- **Important:** Invoice rendering stays unchanged
- Only add `outside_cost_description` display if field exists in API response
- Do not modify invoice calculation logic

---

## Checklist for Next Phase (Phase 4: Storekeeper)

When implementing Phase 4, ensure:

- [ ] Read `UIs/storekeeper/changes.txt` for all requirements
- [ ] Review `UIs/storekeeper/Screenshot 2026-01-21 182728.png` for visual reference
- [ ] Check existing `web/src/pages/StorekeeperDashboard.jsx` for API calls
- [ ] Create new StorekeeperDashboard using shared components
- [ ] Implement Stock tab with:
  - [ ] Stats cards (Total Items, In Stock, Low Stock, Out of Stock, Total Value)
  - [ ] Search by item name
  - [ ] Category dropdown filter
  - [ ] Stock status filter (All, In Stock, Low, Out)
  - [ ] Sortable table with Total Value column
- [ ] Implement Movements tab with:
  - [ ] Stats cards (Total movements, StockIn, StockOut, NetChange)
  - [ ] Search functionality
  - [ ] Filtering
- [ ] Implement Job Stock tab (match reference UI)
- [ ] Use `mapStockItemToRowVM()` and `mapStockItemsToStats()` for data
- [ ] Use `mapMovementToRowVM()` and `mapMovementsToStats()` for movements
- [ ] Preserve all existing API calls
- [ ] Make fully responsive (mobile, tablet, desktop)
- [ ] Add professional details (refresh, timestamps, etc.)
- [ ] Test error handling
- [ ] Verify no collisions with old UI
- [ ] Test database alignment

---

## Important Reminders

1. **Never import from `@UIs/JUNIOR AUTO Clinic/`** - Build everything from scratch
2. **Always preserve existing API calls** - Zero backend changes
3. **Use data mappers** - Transform API data to UI view models
4. **Error handling first** - Every component needs proper error handling
5. **Mobile & tablet friendly** - Especially tablet optimization
6. **Professional details** - Add refresh buttons, timestamps, counts, etc.
7. **No collisions** - New components in separate directories
8. **Match screenshots exactly** - Visual parity is critical
9. **Use correct logo** - `logo-navbar.png` for dashboards, `logo-login.png` for login

---

## Quick Reference: Component Locations

### Base UI Components
- `web/src/components/ui/Button.jsx`
- `web/src/components/ui/Input.jsx`
- `web/src/components/ui/Select.jsx`
- `web/src/components/ui/Card.jsx`
- `web/src/components/ui/Badge.jsx`
- `web/src/components/ui/StatusBadge.jsx`
- `web/src/components/ui/LoadingSpinner.jsx`
- `web/src/components/ui/ErrorMessage.jsx`
- `web/src/components/ui/EmptyState.jsx`
- `web/src/components/ui/Modal.jsx`

### Shared Components
- `web/src/components/shared/StatsCard.jsx`
- `web/src/components/shared/SearchInput.jsx`
- `web/src/components/shared/StatusFilterGroup.jsx`
- `web/src/components/shared/StatusLegend.jsx`
- `web/src/components/shared/DataTable.jsx`
- `web/src/components/shared/TabNavigation.jsx`
- `web/src/components/shared/DashboardHeader.jsx`
- `web/src/components/shared/PrintView.jsx`

### Layout Components
- `web/src/components/layouts/PageContainer.jsx`

### Dashboard-Specific Components
- `web/src/components/dashboards/JobFormModal.jsx`

---

## When Starting New Phase

1. Read the corresponding `changes.txt` file in `UIs/[dashboard]/changes.txt`
2. Review all screenshots in `UIs/[dashboard]/` folder
3. Check existing dashboard file in `web/src/pages/[Dashboard].jsx` to understand API calls
4. Create new dashboard using shared components
5. Implement all features from `changes.txt`
6. Make it responsive (mobile, tablet, desktop)
7. Add professional details
8. Test error handling
9. Verify database alignment
10. Build and test

---

**Last Updated:** Phase 3 Complete + Responsive Improvements
**Next Phase:** Phase 4 - Storekeeper Dashboard Migration
