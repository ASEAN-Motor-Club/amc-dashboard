import type { Capabilities, NavItem } from '$lib/types';

export type RouteGroup =
  | 'Overview'
  | 'Finance'
  | 'Government'
  | 'Work'
  | 'Events'
  | 'Assistance'
  | 'Garage'
  | 'Community'
  | 'Account'
  | 'Ops';

export type RouteGate = 'public' | 'member' | 'police_or_admin' | 'event_staff' | 'admin';

export type RouteStatus = 'shipped' | 'stub';

export interface RouteEntry {
  path: string;
  labelKey: string;
  label: string;
  group: RouteGroup;
  gate: RouteGate;
  phase: string;
  status: RouteStatus;
}

export interface NavGroup {
  group: RouteGroup;
  items: RouteEntry[];
}

export const ROUTE_GROUP_ORDER: readonly RouteGroup[] = [
  'Overview',
  'Finance',
  'Government',
  'Work',
  'Garage',
  'Events',
  'Assistance',
  'Community',
  'Account',
  'Ops',
];

/**
 * Single source of truth for every route under `src/routes/(app)/`.
 *
 * Navigation and future gating read from this manifest; `src/lib/routes.test.ts`
 * fails CI if a route directory is added or removed without updating it.
 */
export const ROUTES: readonly RouteEntry[] = [
  // Overview
  {
    path: '/',
    labelKey: 'nav.dashboard',
    label: 'Dashboard',
    group: 'Overview',
    gate: 'public',
    phase: '00',
    status: 'shipped',
  },
  {
    path: '/status',
    labelKey: 'nav.status',
    label: 'Server status',
    group: 'Overview',
    gate: 'public',
    phase: '02b',
    status: 'shipped',
  },
  {
    path: '/commands',
    labelKey: 'nav.commands',
    label: 'Commands',
    group: 'Overview',
    gate: 'member',
    phase: '03',
    status: 'shipped',
  },

  // Finance
  {
    path: '/bank',
    labelKey: 'nav.bank',
    label: 'Bank',
    group: 'Finance',
    gate: 'member',
    phase: '04',
    status: 'shipped',
  },
  {
    path: '/loans',
    labelKey: 'nav.loans',
    label: 'Loans',
    group: 'Finance',
    gate: 'member',
    phase: '01b',
    status: 'shipped',
  },

  // Government
  {
    path: '/gov',
    labelKey: 'nav.gov',
    label: 'Government',
    group: 'Government',
    gate: 'member',
    phase: '02',
    status: 'shipped',
  },
  {
    path: '/economy',
    labelKey: 'nav.economy',
    label: 'Economy',
    group: 'Government',
    gate: 'member',
    phase: '02b',
    status: 'shipped',
  },
  {
    path: '/supply-chain',
    labelKey: 'nav.supplyChain',
    label: 'Supply chain',
    group: 'Government',
    gate: 'member',
    phase: '02b',
    status: 'shipped',
  },
  {
    path: '/supply-chain/[id]',
    labelKey: 'nav.supplyChainDetail',
    label: 'Supply chain event',
    group: 'Government',
    gate: 'member',
    phase: '02b',
    status: 'shipped',
  },

  // Work
  {
    path: '/deliveries',
    labelKey: 'nav.deliveries',
    label: 'Deliveries',
    group: 'Work',
    gate: 'member',
    phase: '01',
    status: 'shipped',
  },
  {
    path: '/jobs',
    labelKey: 'nav.jobs',
    label: 'Jobs',
    group: 'Work',
    gate: 'member',
    phase: '02',
    status: 'shipped',
  },
  {
    path: '/rentals',
    labelKey: 'nav.rentals',
    label: 'Rentals',
    group: 'Work',
    gate: 'member',
    phase: '03b',
    status: 'shipped',
  },

  // Garage
  {
    path: '/vehicles',
    labelKey: 'nav.vehicles',
    label: 'Vehicles',
    group: 'Garage',
    gate: 'member',
    phase: '01b',
    status: 'shipped',
  },
  {
    path: '/vehicles/[id]',
    labelKey: 'nav.vehicleDetail',
    label: 'Vehicle detail',
    group: 'Garage',
    gate: 'member',
    phase: '01b',
    status: 'shipped',
  },
  {
    path: '/vehicles/catalog',
    labelKey: 'nav.vehicleCatalog',
    label: 'Vehicle catalog',
    group: 'Garage',
    gate: 'member',
    phase: '01b',
    status: 'shipped',
  },
  {
    path: '/decals',
    labelKey: 'nav.decals',
    label: 'Decals',
    group: 'Garage',
    gate: 'member',
    phase: '01b',
    status: 'shipped',
  },
  {
    path: '/power',
    labelKey: 'nav.power',
    label: 'Power calculator',
    group: 'Garage',
    gate: 'member',
    phase: '03b',
    status: 'shipped',
  },
  {
    path: '/travel',
    labelKey: 'nav.travel',
    label: 'Travel',
    group: 'Garage',
    gate: 'member',
    phase: '05',
    status: 'shipped',
  },

  // Events
  {
    path: '/events',
    labelKey: 'nav.events',
    label: 'Events',
    group: 'Events',
    gate: 'member',
    phase: '06',
    status: 'shipped',
  },
  {
    path: '/events/[id]',
    labelKey: 'nav.eventDetail',
    label: 'Event detail',
    group: 'Events',
    gate: 'member',
    phase: '06',
    status: 'shipped',
  },
  {
    path: '/events/[id]/control',
    labelKey: 'nav.eventControl',
    label: 'Event control',
    group: 'Events',
    gate: 'event_staff',
    phase: '08',
    status: 'shipped',
  },
  {
    path: '/events/scheduled/[id]',
    labelKey: 'nav.scheduledEventDetail',
    label: 'Club event detail',
    group: 'Events',
    gate: 'member',
    phase: '08',
    status: 'shipped',
  },

  // Assistance
  {
    path: '/assistance',
    labelKey: 'nav.assistance',
    label: 'Road Assistance',
    group: 'Assistance',
    gate: 'member',
    phase: '02a',
    status: 'shipped',
  },
  {
    path: '/rescue',
    labelKey: 'nav.rescue',
    label: 'Rescue',
    group: 'Assistance',
    gate: 'member',
    phase: '05',
    status: 'stub',
  },
  {
    path: '/police',
    labelKey: 'nav.police',
    label: 'Police',
    group: 'Assistance',
    gate: 'police_or_admin',
    phase: '05',
    status: 'shipped',
  },

  // Community
  {
    path: '/radio',
    labelKey: 'nav.radio',
    label: 'AMC Radio',
    group: 'Community',
    gate: 'member',
    phase: '01d',
    status: 'shipped',
  },
  {
    path: '/chat',
    labelKey: 'nav.chat',
    label: 'Chat',
    group: 'Community',
    gate: 'member',
    phase: '01',
    status: 'shipped',
  },
  {
    path: '/community',
    labelKey: 'nav.community',
    label: 'Community',
    group: 'Community',
    gate: 'member',
    phase: '02b',
    status: 'shipped',
  },
  {
    path: '/community/criminals',
    labelKey: 'nav.criminals',
    label: 'Criminals',
    group: 'Community',
    gate: 'member',
    phase: '02b',
    status: 'shipped',
  },
  {
    path: '/streak',
    labelKey: 'nav.streak',
    label: 'Login streak',
    group: 'Community',
    gate: 'member',
    phase: '01',
    status: 'shipped',
  },
  {
    path: '/credits',
    labelKey: 'nav.credits',
    label: 'Credits',
    group: 'Community',
    gate: 'public',
    phase: '02b',
    status: 'shipped',
  },

  // Account
  {
    path: '/character',
    labelKey: 'nav.character',
    label: 'Character',
    group: 'Account',
    gate: 'member',
    phase: '01b',
    status: 'shipped',
  },
  {
    path: '/settings',
    labelKey: 'nav.settings',
    label: 'Settings',
    group: 'Account',
    gate: 'member',
    phase: '05',
    status: 'shipped',
  },

  // Ops
  {
    path: '/admin',
    labelKey: 'nav.admin',
    label: 'Admin',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'shipped',
  },
  {
    path: '/admin/players',
    labelKey: 'nav.adminPlayers',
    label: 'Admin players',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'shipped',
  },
  {
    path: '/admin/world',
    labelKey: 'nav.adminWorld',
    label: 'Admin world',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'shipped',
  },
  {
    path: '/admin/economy',
    labelKey: 'nav.adminEconomy',
    label: 'Admin economy',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'shipped',
  },
];

export function isRouteAllowed(
  gate: RouteGate,
  capabilities: Capabilities | null | undefined,
): boolean {
  switch (gate) {
    case 'public':
    case 'member':
      return true;
    case 'police_or_admin':
      return Boolean(capabilities?.police_on_duty || capabilities?.admin);
    case 'event_staff':
      return Boolean(capabilities?.event_staff || capabilities?.admin);
    case 'admin':
      return Boolean(capabilities?.admin);
  }
}

/** Top-level navigation items for shipped routes (stub routes stay hidden until shipped). */
export function navItemsFromRoutes(routes: readonly RouteEntry[] = ROUTES): NavItem[] {
  return routes
    .filter((route) => route.status === 'shipped' && !route.path.includes('['))
    .map((route) => ({ label: route.label, href: route.path }));
}

/** Ordered grouped navigation entries filtered by shipped status, non-dynamic path, and gate. */
export function navGroupsFromRoutes(
  capabilities: Capabilities | null = null,
  routes: readonly RouteEntry[] = ROUTES,
): NavGroup[] {
  const byGroup = new Map<RouteGroup, RouteEntry[]>();

  for (const route of routes) {
    if (route.status !== 'shipped' || route.path.includes('[')) continue;
    if (!isRouteAllowed(route.gate, capabilities)) continue;
    const list = byGroup.get(route.group) ?? [];
    list.push(route);
    byGroup.set(route.group, list);
  }

  return ROUTE_GROUP_ORDER.flatMap((group) => {
    const items = byGroup.get(group);
    return items && items.length > 0 ? [{ group, items }] : [];
  });
}
