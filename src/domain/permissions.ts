import type { DemoRoleId, ModuleKey, PermissionAction } from './types';

export interface RoleDefinition {
  id: DemoRoleId;
  label: string;
  shortLabel: string;
  description: string;
  isAdmin: boolean;
  defaultLanding: string;
  permissions: Record<ModuleKey, PermissionAction[]>;
}

const ALL_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'approve',
  'review',
  'archive',
  'export',
  'configure',
];

const STANDARD_ADMIN_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'approve',
  'review',
  'archive',
  'export',
];

export const ROLES: Record<DemoRoleId, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    description: 'Full access across all branches, modules, approvals, exports, and system settings.',
    isAdmin: true,
    defaultLanding: '/',
    permissions: {
      dashboard: ALL_ACTIONS,
      products: ALL_ACTIONS,
      schedules: ALL_ACTIONS,
      meters: ALL_ACTIONS,
      inventory: ALL_ACTIONS,
      orders: ALL_ACTIONS,
      billing: ALL_ACTIONS,
      reports: ALL_ACTIONS,
      communications: ALL_ACTIONS,
      settings: ALL_ACTIONS,
    },
  },
  business_admin: {
    id: 'business_admin',
    label: 'Business Admin',
    shortLabel: 'Business Admin',
    description: 'Manages daily plant operations, approvals, billing, reports, and branch settings.',
    isAdmin: true,
    defaultLanding: '/',
    permissions: {
      dashboard: ['view', 'export'],
      products: STANDARD_ADMIN_ACTIONS,
      schedules: STANDARD_ADMIN_ACTIONS,
      meters: STANDARD_ADMIN_ACTIONS,
      inventory: STANDARD_ADMIN_ACTIONS,
      orders: STANDARD_ADMIN_ACTIONS,
      billing: STANDARD_ADMIN_ACTIONS,
      reports: ['view', 'export'],
      communications: ['view', 'create', 'edit', 'export'],
      settings: ['view', 'edit', 'configure'],
    },
  },
  plant_owner: {
    id: 'plant_owner',
    label: 'Plant Owner',
    shortLabel: 'Plant Owner',
    description: 'Executive visibility into output, energy usage, cold stock, revenue, and approvals.',
    isAdmin: true,
    defaultLanding: '/',
    permissions: {
      dashboard: ['view', 'export'],
      products: ['view', 'create', 'edit', 'approve', 'export'],
      schedules: ['view', 'approve', 'export'],
      meters: ['view', 'approve', 'review', 'export'],
      inventory: ['view', 'approve', 'review', 'export'],
      orders: ['view', 'approve', 'export'],
      billing: ['view', 'approve', 'export'],
      reports: ['view', 'export'],
      communications: ['view', 'create', 'export'],
      settings: ['view', 'edit'],
    },
  },
  shift_supervisor: {
    id: 'shift_supervisor',
    label: 'Shift Supervisor',
    shortLabel: 'Supervisor',
    description: 'Schedules shifts, assigns operators, logs batch output and electricity meter readings.',
    isAdmin: false,
    defaultLanding: '/schedules',
    permissions: {
      dashboard: ['view'],
      products: ['view'],
      schedules: ['view', 'create', 'edit', 'approve', 'export'],
      meters: ['view', 'create', 'edit', 'review', 'export'],
      inventory: ['view', 'create', 'review'],
      orders: ['view'],
      billing: [],
      reports: ['view', 'export'],
      communications: ['view', 'create'],
      settings: ['view'],
    },
  },
  stock_clerk: {
    id: 'stock_clerk',
    label: 'Stock Clerk',
    shortLabel: 'Stock Clerk',
    description: 'Performs manual batch review, manages accepted/held/waste quantities and cold storage.',
    isAdmin: false,
    defaultLanding: '/inventory',
    permissions: {
      dashboard: ['view'],
      products: ['view'],
      schedules: ['view'],
      meters: ['view'],
      inventory: ['view', 'create', 'edit', 'review', 'export'],
      orders: ['view'],
      billing: [],
      reports: ['view', 'export'],
      communications: ['view', 'create'],
      settings: ['view'],
    },
  },
  delivery_coordinator: {
    id: 'delivery_coordinator',
    label: 'Delivery Coordinator',
    shortLabel: 'Dispatch',
    description: 'Reserves accepted stock, assigns vehicles, manages partial dispatches and manifests.',
    isAdmin: false,
    defaultLanding: '/orders',
    permissions: {
      dashboard: ['view'],
      products: ['view'],
      schedules: ['view'],
      meters: [],
      inventory: ['view'],
      orders: ['view', 'create', 'edit', 'approve', 'export'],
      billing: ['view'],
      reports: ['view', 'export'],
      communications: ['view', 'create', 'edit'],
      settings: ['view'],
    },
  },
  accounts: {
    id: 'accounts',
    label: 'Accounts',
    shortLabel: 'Accounts',
    description: 'Creates invoices, posts receipts, tracks utility cost per unit, and runs cost reports.',
    isAdmin: false,
    defaultLanding: '/billing',
    permissions: {
      dashboard: ['view', 'export'],
      products: ['view', 'edit'],
      schedules: ['view'],
      meters: ['view', 'export'],
      inventory: ['view'],
      orders: ['view', 'export'],
      billing: ['view', 'create', 'edit', 'approve', 'archive', 'export'],
      reports: ['view', 'export'],
      communications: ['view', 'create', 'edit'],
      settings: ['view'],
    },
  },
  employee: {
    id: 'employee',
    label: 'Employee',
    shortLabel: 'Employee',
    description: 'Read-only view of daily schedules, products, stock status, and dispatch queue.',
    isAdmin: false,
    defaultLanding: '/',
    permissions: {
      dashboard: ['view'],
      products: ['view'],
      schedules: ['view'],
      meters: ['view'],
      inventory: ['view'],
      orders: ['view'],
      billing: [],
      reports: ['view'],
      communications: ['view'],
      settings: [],
    },
  },
};

export const ROLE_LIST: RoleDefinition[] = Object.values(ROLES);

export function hasPermission(
  role: DemoRoleId,
  module: ModuleKey,
  action: PermissionAction
): boolean {
  const def = ROLES[role];
  if (!def) return false;
  return def.permissions[module]?.includes(action) ?? false;
}

export function canAccessModule(role: DemoRoleId, module: ModuleKey): boolean {
  return hasPermission(role, module, 'view');
}
