# UI Replacement Implementation Plan

## ⚠️ CRITICAL CONSTRAINT: Reference UI Project Isolation

**The `@UIs/JUNIOR AUTO Clinic/` folder is STRICTLY for visual reference and learning purposes only.**

- **DO NOT** import, copy, or connect code from `@UIs/JUNIOR AUTO Clinic/` into the main application (`web/src/`)
- **DO NOT** use that project's components, utilities, or dependencies directly
- **DO NOT** attempt to merge or integrate the two projects - they are separate applications
- **DO** use screenshots and `changes.txt` files as visual/functional specifications
- **DO** manually replicate design patterns, layouts, and interactions by building new components from scratch
- **DO** reference the structure and component organization for planning, but implement independently

**Why:** Mixing the two projects would cause dependency conflicts, build errors, and architectural issues. The reference project uses dummy data and may have different dependencies/configurations than the production app.

---

## Implementation Overview

This plan outlines a phased approach to replace the current UI (`web/src/pages/*`) with a new design that matches the screenshots and reference UI project, while preserving all existing backend logic, API calls, and business functionality.

**Key Principles:**
- UI-only changes - zero backend modifications
- Build new components from scratch (don't import from reference project)
- Preserve all existing data flows and API integrations
- Match visual design from screenshots exactly
- Implement all enhancements listed in `changes.txt` files

---

## Phase 0 — UI Migration Scaffolding (Foundation)

**Goal:** Establish the foundation for building new UI components without breaking existing functionality.

**Scope:**
- Set up styling infrastructure (Tailwind CSS + component library approach)
- Create new component directory structure in `web/src/components/`:
  - `web/src/components/shared/` - reusable UI primitives
  - `web/src/components/dashboards/` - role-specific dashboard components
  - `web/src/components/ui/` - base UI components (buttons, inputs, cards, etc.)
- Establish UI adapter pattern: pages fetch data from existing APIs/hooks, then map to view models for new UI components
- Create type definitions for UI view models (separate from API types)

**Styling Strategy:**
- Install and configure Tailwind CSS (matches reference UI approach)
- Create isolated CSS modules or scoped styles for new components
- Keep existing `.css` files untouched until migration is complete
- Use CSS variables for theming (colors, spacing) to match reference design

**Outputs:**
- Tailwind configuration matching reference UI color palette
- Component directory structure
- Base UI component library (Button, Input, Card, Badge, etc.)
- View model type definitions

**Dependencies:**
- Tailwind CSS installation and configuration
- Decision on component library approach (build from scratch vs. use shadcn/ui patterns)

**Risks & Mitigations:**
- **CSS collisions:** Use Tailwind's scoping and CSS modules to isolate new styles
- **Build conflicts:** Ensure new dependencies don't conflict with existing ones
- **Component naming:** Use clear naming conventions to avoid conflicts with existing components

---

## Phase 1 — Shared UI Primitives + Layout System

**Goal:** Build reusable UI components that match the reference design patterns, implemented from scratch.

**Scope (replicate patterns visually, build new components):**

### Layout Components
- **PageContainer** - consistent spacing, background (`bg-gray-50`), max-widths
- **DashboardHeader** - logo + title/subtitle + action buttons + logout
  - Variants for each role (Receptionist, Manager, Storekeeper, Accountant)
  - Status legend component (for Manager dashboard)

### UI Primitives
- **StatsCard** - displays metric with label, supports color variants
- **SearchInput** - input with search icon, placeholder support
- **StatusBadge** - colored pill/badge for job/stock statuses
- **StatusFilterGroup** - horizontal group of filter chips/buttons
- **DataTable** - sortable table with:
  - Sortable column headers with indicators
  - Status badge rendering in cells
  - Empty state row
  - Hover states and row actions
- **TabNavigation** - horizontal tab bar for switching views
- **Modal/Dialog** - overlay dialogs for forms (Job form, Stock item form)
- **PrintView** - print-optimized layout component

**How it connects to existing logic:**
- All components are pure UI - they receive props and emit events
- Existing API calls and data fetching remain unchanged
- Create view model mappers:
  - `mapJobToRowVM(job)` - transforms API job to table row data
  - `mapJobsToStats(jobs)` - calculates stats from job array
  - `mapStockItemToRowVM(item)` - transforms stock API data to table format

**Dependencies:**
- Icon library (Lucide React recommended, matches reference UI)
- Tailwind CSS utility classes

**Risks & Mitigations:**
- **Component API design:** Start with simple props, extend as needed
- **Reusability:** Build components generic enough for multiple dashboards but specific enough to match design

---

## Phase 2 — Login UI Replacement

**Goal:** Replace `/login` page to match screenshot design exactly, preserving all authentication logic.

**Scope:**
- Build new `Login` component matching screenshot:
  - Centered white card with rounded corners and shadow
  - Logo display (logo + short text) from `logos/logo+short text.png`
  - Username and password input fields with proper styling
  - Green primary "Login" button
  - Error message display area
  - Demo credentials hint (optional, for development)
- Preserve existing authentication flow:
  - Use existing `login(username, password)` from `AuthContext`
  - Keep error handling and loading states
  - Maintain redirect logic after successful login

**Integration:**
- Replace `web/src/pages/Login.jsx` with new component
- Keep all existing `AuthContext` logic unchanged
- Logo asset: copy `logos/logo+short text.png` to `web/src/assets/`

**Acceptance Criteria:**
- Visual match with `UIs/login/Screenshot 2026-01-21 142315.png`
- All authentication functionality works identically
- Error states display correctly
- Loading states show during login

**Dependencies:**
- Logo asset available in `logos/` folder

---

## Phase 3 — Receptionist Dashboard Migration

**Goal:** Implement new receptionist dashboard UI with stats, filtering, and sortable table.

**Scope (per screenshots + `UIs/receptionist/changes.txt`):**

### New UI Elements (from changes.txt):
- **Stats cards:** Total Jobs, Open, In Progress, Completed
- **Filter by Status:** Horizontal filter chips (Open, Inspected, Awaiting Stock, Stock Confirmed, Invoiced, Partially Paid, Paid)

### Dashboard Components:
- **DashboardHeader** - "Receptionist Dashboard" title + "New Job" button + Logout
- **StatsCards** - 4 cards showing job statistics
- **SearchBar** - "Search by client name or plate number"
- **StatusFilterGroup** - filter chips for job statuses
- **JobsTable** - sortable table with columns:
  - Job ID (sortable)
  - Client Name (sortable)
  - Plate Number (sortable)
  - Status (with colored badge)
  - Created Date (sortable)
  - Actions (Edit button for OPEN jobs)

**Integration Notes:**
- Stats calculation: derive from existing job list (UI-only)
- Filtering: client-side filter on job array based on selected status
- Search: client-side search on client name and plate number
- Sorting: client-side sort on selected column
- "New Job" button: opens modal (reuse existing job creation logic)
- Edit action: only show for jobs with status === 'OPEN' (match existing logic)

**Data Flow:**
- Fetch jobs using existing API/hooks
- Transform to view models for display
- Apply filters/search/sort in component state
- Render using new UI components

**Acceptance Criteria:**
- Matches `UIs/receptionist/Screenshot 2026-01-21 142500.png`
- Stats update correctly based on job list
- Filtering works for all status options
- Search works for client name and plate number
- Sorting works for all sortable columns
- Job creation/edit functionality preserved

**Dependencies:**
- Existing job API endpoints provide all required fields
- Job status enum matches UI status options

---

## Phase 4 — Storekeeper Dashboard Migration

**Goal:** Replace storekeeper dashboard with tabbed interface and enhanced inventory controls.

**Scope (per screenshots + `UIs/storekeeper/changes.txt`):**

### New UI Elements (from changes.txt):
1. **Stock Tab:**
   - Stats: Total Items, In Stock, Low Stock (<10), Out of Stock, Total Value
   - Search by item name
   - Category dropdown filter
   - Stock status filter buttons (All, In Stock, Low, Out)
   - Table with **Total Value** column (new)
   - Sorting on all columns

2. **Movements Tab:**
   - Stats: Total movements, StockIn, StockOut, NetChange
   - Search functionality
   - Filtering capabilities

3. **Job Stock Tab:**
   - Match reference UI layout and behavior

### Dashboard Structure:
- **DashboardHeader** - "Store Keeper Dashboard" + "Add Stock Item" button + Logout
- **TabNavigation** - Stock / Movements / Job Stock
- **StockTab:**
  - Stats cards (5 cards)
  - Search + Category dropdown + Status filter
  - Sortable stock items table
- **MovementsTab:**
  - Stats cards (4 cards)
  - Search + filters
  - Movements table
- **JobStockTab:**
  - Job stock management interface

**Integration Notes:**
- **Total Value calculation:** If backend provides `unitPrice` and `balance`, calculate `unitPrice * balance` in UI
- **Low Stock threshold:** UI logic - items with `balance < 10` are "Low Stock"
- **Stats calculation:** Derive from stock/movements data (UI-only)
- **Category filter:** Use existing category field from stock API
- **Movement stats:** Calculate from movements array (count by type, net change)

**Data Flow:**
- Fetch stock items using existing API
- Fetch movements using existing API
- Transform to view models
- Apply filters/search/sort per tab
- Render stats and tables

**Acceptance Criteria:**
- Matches `UIs/storekeeper/Screenshot 2026-01-21 182728.png` (Stock tab)
- All stats calculate correctly
- Search and filters work on Stock tab
- Total Value column displays correctly
- Sorting works on all columns
- Movements tab stats and filtering work
- All existing stock management functionality preserved

**Dependencies:**
- Stock API provides: item name, category, unit price, balance
- Movements API provides: movement type, quantity, timestamps

---

## Phase 5 — Manager Dashboard Migration

**Goal:** Implement manager's master-detail workflow UI with tabs and print functionality.

**Scope (from screenshots + `UIs/manager/changes.txt`):**

### New UI Structure:
- **Left Sidebar:** Job list with search + status indicators
- **Right Main Area:** Job detail view with tabs:
  - Job Information
  - Work to be Done
  - Accessories
  - Quotation & Costs

### Key Features:
- Job selection from sidebar updates detail view
- Status legend in header (colored dots)
- Tab navigation for job details
- Action buttons: Save Inspection, Save Costs, Mark as Inspected, Print Job Card
- Print view matching `UIs/manager/printed job card.png`

### Outside Cost Description (from changes.txt):
- **Status:** Field already exists in backend (`job_costs.outside_cost_description`)
- **UI Implementation:**
  - Add input field for `outside_cost_description` in "Quotation & Costs" tab
  - Display `outside_cost_description` on invoice (if present in API response)
  - Field should be editable when managing job costs

### Changes from changes.txt:
- "Various cost" removed from UI (hide/remove this field if it exists)
- `outside_cost_description` added as input field in costs section
- Invoice displays description alongside outside cost price

**Integration Notes:**
- Job list sidebar: fetch jobs, display with status indicators, handle selection
- Job detail tabs: fetch job details using existing API, display in tabbed interface
- Save actions: call existing update endpoints with new UI event handlers
- Print functionality: create print-optimized component that formats job data for printing
- Outside cost description: include in cost update API calls (field already supported)

**Data Flow:**
- Fetch jobs list → display in sidebar
- On job selection → fetch job details → display in tabs
- On save → call existing update endpoints with form data
- On print → render print view component

**Acceptance Criteria:**
- Matches `UIs/manager/Screenshot 2026-01-21 165403.png` layout
- Job selection works correctly
- All tabs display correct data
- Save Inspection, Save Costs, Mark as Inspected work as before
- Print output matches `UIs/manager/printed job card.png`
- Outside cost description field appears in costs tab
- Outside cost description displays on invoice
- Various cost field removed/hidden

**Dependencies:**
- Manager API endpoints support all job detail fields
- Print CSS/styling for job card format
- `outside_cost_description` field available in API responses

---

## Phase 6 — Accountant Dashboard Migration

**Goal:** Align accountant UI with new design while preserving invoice/payment workflows.

**Scope:**
- Replicate accountant dashboard layout and tab structure (reference: `UIs/JUNIOR AUTO Clinic/src/components/accountant/*`)
- Implement tabs: Invoices, Payments, Job Costing, History (match reference structure)
- Apply changes from `UIs/accountant/changes.txt`:
  - Remove "Various cost" field from UI
  - Display `outside_cost_description` on invoice lines (if present in API response)

### Important: Invoice Rendering
- **No changes to invoice rendering logic or format**
- Invoice continues to render exactly as before
- Only display `outside_cost_description` if it exists in the invoice data from API
- If field is missing, invoice renders normally without description

**Integration Notes:**
- Fetch invoices/payments using existing API
- Display in new tabbed interface
- Invoice rendering: use existing invoice component/logic, only add description display if field exists
- Job costing: display cost breakdowns with outside cost descriptions
- Payment tracking: preserve existing payment workflow

**Data Flow:**
- Fetch accounting data (invoices, payments, costs) using existing APIs
- Transform to view models for display
- Render in tabbed interface
- Invoice rendering uses existing logic, adds description field display

**Acceptance Criteria:**
- Matches reference UI accountant dashboard layout
- All tabs display correct data
- Invoice rendering works identically to before
- Outside cost description displays on invoice (if present)
- Various cost field removed/hidden
- All existing accounting functionality preserved

**Dependencies:**
- Accounting APIs provide invoice data with `outside_cost_description` field
- Invoice rendering component/logic exists and can be extended

---

## Phase 7 — Global Polish, Validation & Rollout

**Goal:** Ensure complete visual parity, functionality preservation, and safe deployment.

### Validation Checklist

#### Visual Parity
- [ ] Login page matches `UIs/login/Screenshot 2026-01-21 142315.png`
- [ ] Receptionist dashboard matches `UIs/receptionist/Screenshot 2026-01-21 142500.png`
- [ ] Manager dashboard matches `UIs/manager/Screenshot 2026-01-21 165403.png`
- [ ] Storekeeper Stock tab matches `UIs/storekeeper/Screenshot 2026-01-21 182728.png`
- [ ] All other screenshots reviewed and matched
- [ ] Print job card matches `UIs/manager/printed job card.png`

#### Functionality Preservation
- [ ] Login authentication works identically
- [ ] Receptionist: Job creation/edit works
- [ ] Receptionist: Status filtering works
- [ ] Receptionist: Search works
- [ ] Receptionist: Table sorting works
- [ ] Storekeeper: Stock management works
- [ ] Storekeeper: Movements tracking works
- [ ] Storekeeper: Stats calculate correctly
- [ ] Manager: Job inspection workflow works
- [ ] Manager: Cost management works
- [ ] Manager: Print functionality works
- [ ] Manager: Outside cost description saves/displays correctly
- [ ] Accountant: Invoice rendering unchanged
- [ ] Accountant: Payment tracking works
- [ ] Accountant: Outside cost description displays on invoice

#### UI Enhancements (from changes.txt)
- [ ] Receptionist: Stats cards added
- [ ] Receptionist: Status filter added
- [ ] Storekeeper: Sorting and search on Stock tab
- [ ] Storekeeper: Stats on Stock tab
- [ ] Storekeeper: Total Value column added
- [ ] Storekeeper: Movements stats and filtering
- [ ] Manager: Outside cost description input field
- [ ] Manager: Various cost removed
- [ ] Manager: Outside cost description on invoice
- [ ] Login: Logo added

#### Technical Validation
- [ ] No console errors
- [ ] No build warnings
- [ ] All routes accessible with correct role permissions
- [ ] Responsive design works on mobile/tablet
- [ ] Print styles work correctly
- [ ] Loading states display properly
- [ ] Error states display properly
- [ ] Empty states display properly

#### Risk Mitigation
- [ ] Old CSS files not modified (only new components use new styles)
- [ ] Existing API calls unchanged
- [ ] No backend logic modified
- [ ] Authentication flow unchanged
- [ ] Role-based access control unchanged

### Rollout Strategy

1. **Feature Flag Approach (Recommended):**
   - Add environment variable `VITE_USE_NEW_UI=true/false`
   - Conditionally render new UI components based on flag
   - Allows instant rollback if issues arise

2. **Gradual Migration:**
   - Deploy one dashboard at a time
   - Test thoroughly before moving to next dashboard
   - Keep old components until all dashboards migrated

3. **Final Cleanup:**
   - Remove old UI components after validation complete
   - Remove unused CSS files
   - Update documentation

### Post-Deployment Monitoring

- Monitor for any UI-related errors
- Verify all user workflows function correctly
- Check print functionality
- Validate invoice rendering
- Confirm outside cost description displays correctly

---

## Component Inventory

### Shared Components (build from scratch)
- `PageContainer` - main page wrapper
- `DashboardHeader` - header with logo, title, actions
- `StatsCard` - metric display card
- `SearchInput` - search field with icon
- `StatusBadge` - colored status indicator
- `StatusFilterGroup` - filter chips/buttons
- `DataTable` - sortable data table
- `TabNavigation` - tab bar component
- `Modal` / `Dialog` - overlay dialogs
- `Button` - primary/secondary button variants
- `Input` - form input field
- `Select` - dropdown select
- `Card` - content card container

### Role-Specific Components
- `ReceptionistDashboard` - main receptionist view
- `ManagerDashboard` - main manager view
- `StorekeeperDashboard` - main storekeeper view
- `AccountantDashboard` - main accountant view
- `JobFormModal` - job creation/edit form
- `StockItemModal` - stock item form
- `JobCardPrint` - print view for job card
- `InvoiceDisplay` - invoice rendering (extend existing)

---

## Implementation Notes

### Data Mapping Strategy
- Create mapper functions to transform API responses to UI view models
- Keep API types separate from UI types
- Handle missing/null fields gracefully

### Styling Approach
- Use Tailwind CSS for utility-first styling
- Match reference UI color palette exactly
- Use CSS variables for theming
- Ensure consistent spacing and typography

### Component Architecture
- Build components as pure, reusable UI elements
- Keep business logic in page components or hooks
- Use props for data, callbacks for actions
- Maintain clear separation of concerns

### Testing Strategy
- Visual regression testing against screenshots
- Functional testing of all user workflows
- Cross-browser testing
- Print preview testing
- Mobile responsiveness testing

---

## Success Criteria

The UI replacement is successful when:
1. ✅ All screens match reference screenshots exactly
2. ✅ All functionality from original UI works identically
3. ✅ All enhancements from `changes.txt` files are implemented
4. ✅ No backend code or API contracts changed
5. ✅ No regressions in user workflows
6. ✅ Print functionality works correctly
7. ✅ Invoice rendering unchanged (except description display)
8. ✅ Outside cost description displays correctly
9. ✅ Code is maintainable and follows best practices
10. ✅ No dependencies on reference UI project code

---

## Timeline Estimate

- Phase 0: 1-2 days (scaffolding)
- Phase 1: 3-5 days (shared components)
- Phase 2: 1 day (login)
- Phase 3: 3-4 days (receptionist)
- Phase 4: 4-5 days (storekeeper)
- Phase 5: 5-6 days (manager)
- Phase 6: 3-4 days (accountant)
- Phase 7: 2-3 days (validation & polish)

**Total: ~20-30 days** (depending on team size and complexity)

---

## Final Reminder

**⚠️ DO NOT import or connect code from `@UIs/JUNIOR AUTO Clinic/`**

Build everything from scratch, using the reference project only for visual guidance and understanding the intended design patterns.
