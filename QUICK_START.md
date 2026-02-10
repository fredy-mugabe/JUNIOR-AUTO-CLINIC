# Quick Start Guide for New Chat Session

## 🚨 CRITICAL RULES (Read First!)

1. **NEVER import from `@UIs/JUNIOR AUTO Clinic/`** - Build from scratch
2. **Error handling first** - Every component needs it
3. **No collisions** - New UI replaces old, no mixing
4. **Professional design** - Match screenshots exactly
5. **Database alignment** - Use existing APIs, no backend changes
6. **Mobile & tablet friendly** - Especially tablet optimization

## 📋 Current Status

✅ **Completed:**
- Phase 0: Scaffolding
- Phase 1: Shared components
- Phase 2: Login UI
- Phase 3: Receptionist Dashboard
- Responsive improvements

⏳ **Next:**
- Phase 4: Storekeeper Dashboard

## 📁 Key Files to Read

1. **`CONTEXT_FOR_NEW_CHAT.md`** - Full context document (READ THIS FIRST)
2. **`UIs/implementation.md`** - Complete implementation plan
3. **`UIs/storekeeper/changes.txt`** - Phase 4 requirements
4. **`UIs/storekeeper/Screenshot 2026-01-21 182728.png`** - Visual reference
5. **`web/src/pages/StorekeeperDashboard.jsx`** - Current implementation (to understand API calls)

## 🎯 Phase 4 Requirements

From `UIs/storekeeper/changes.txt`:
- Stock tab: Stats (Total Items, In Stock, Low Stock, Out of Stock, Total Value)
- Stock tab: Search + Category filter + Status filter + Sorting
- Stock tab: Total Value column in table
- Movements tab: Stats (Total movements, StockIn, StockOut, NetChange)
- Movements tab: Search + Filtering
- Job Stock tab: Match reference UI

## 🛠️ Available Components

All in `web/src/components/`:
- **ui/**: Button, Input, Select, Card, Badge, StatusBadge, Modal, etc.
- **shared/**: StatsCard, SearchInput, StatusFilterGroup, DataTable, TabNavigation, DashboardHeader
- **dashboards/**: JobFormModal (example)

## 📦 Available Utilities

- `mapStockItemToRowVM()` - Transform stock item
- `mapStockItemsToStats()` - Calculate stock stats
- `mapMovementToRowVM()` - Transform movement
- `mapMovementsToStats()` - Calculate movement stats
- `sortData()`, `applyFilters()` - Table helpers

## 🎨 Design System

- Primary color: `#267c38` (green)
- Logo: `web/src/assets/logo-navbar.png` (for dashboards)
- Responsive: mobile (< 640px), tablet (640px-1024px), desktop (> 1024px)

## ✅ Checklist for Phase 4

- [ ] Read `CONTEXT_FOR_NEW_CHAT.md` fully
- [ ] Review `UIs/storekeeper/changes.txt`
- [ ] Check existing StorekeeperDashboard.jsx for API calls
- [ ] Create new StorekeeperDashboard with TabNavigation (Stock/Movements/Job Stock)
- [ ] Implement all stats, search, filters, sorting
- [ ] Make responsive (especially tablet)
- [ ] Add professional details
- [ ] Test error handling
- [ ] Verify database alignment

---

**For complete details, read: `CONTEXT_FOR_NEW_CHAT.md`**
