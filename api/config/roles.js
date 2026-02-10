// Role constants matching PRD and database enum
const ROLES = {
  RECEPTIONIST: 'RECEPTIONIST',
  MANAGER: 'MANAGER',
  STOREKEEPER: 'STOREKEEPER',
  ACCOUNTANT: 'ACCOUNTANT',
};

// Role hierarchy for permission checks (if needed later)
const ROLE_PERMISSIONS = {
  [ROLES.RECEPTIONIST]: ['jobs:create', 'jobs:view:limited'],
  [ROLES.MANAGER]: ['jobs:create', 'jobs:view', 'jobs:inspect', 'jobs:print'],
  [ROLES.STOREKEEPER]: ['stock:manage', 'jobs:view', 'jobs:stock'],
  [ROLES.ACCOUNTANT]: ['*'], // Full access
};

module.exports = { ROLES, ROLE_PERMISSIONS };
