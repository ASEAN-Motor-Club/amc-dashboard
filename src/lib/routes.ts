import type { NavItem } from '$lib/types';

export type RouteGroup =
  'Overview' | 'Economy' | 'Work' | 'Character' | 'Community' | 'Events' | 'Ops' | 'Settings';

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

/**
 * Single source of truth for every route under `src/routes/(app)/`.
 *
 * Navigation and future gating read from this manifest; `src/lib/routes.test.ts`
 * fails CI if a route directory is added or removed without updating it.
 */
export const ROUTES: readonly RouteEntry[] = [
  // Shipped routes (ordered to preserve the existing top navigation bar)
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
    path: '/bank',
    labelKey: 'nav.bank',
    label: 'Bank',
    group: 'Economy',
    gate: 'member',
    phase: '04',
    status: 'shipped',
  },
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
    path: '/chat',
    labelKey: 'nav.chat',
    label: 'Chat',
    group: 'Community',
    gate: 'member',
    phase: '01',
    status: 'shipped',
  },
  {
    path: '/streak',
    labelKey: 'nav.streak',
    label: 'Login streak',
    group: 'Character',
    gate: 'member',
    phase: '01',
    status: 'shipped',
  },
  {
    path: '/gov',
    labelKey: 'nav.gov',
    label: 'Gov record',
    group: 'Work',
    gate: 'member',
    phase: '02',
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

  // Phase 01b stubs (6)
  {
    path: '/loans',
    labelKey: 'nav.loans',
    label: 'Loans',
    group: 'Economy',
    gate: 'member',
    phase: '01b',
    status: 'stub',
  },
  {
    path: '/character',
    labelKey: 'nav.character',
    label: 'Character',
    group: 'Character',
    gate: 'member',
    phase: '01b',
    status: 'stub',
  },
  {
    path: '/vehicles',
    labelKey: 'nav.vehicles',
    label: 'Vehicles',
    group: 'Character',
    gate: 'member',
    phase: '01b',
    status: 'stub',
  },
  {
    path: '/vehicles/[id]',
    labelKey: 'nav.vehicleDetail',
    label: 'Vehicle detail',
    group: 'Character',
    gate: 'member',
    phase: '01b',
    status: 'stub',
  },
  {
    path: '/vehicles/catalog',
    labelKey: 'nav.vehicleCatalog',
    label: 'Vehicle catalog',
    group: 'Character',
    gate: 'member',
    phase: '01b',
    status: 'stub',
  },
  {
    path: '/decals',
    labelKey: 'nav.decals',
    label: 'Decals',
    group: 'Character',
    gate: 'member',
    phase: '01b',
    status: 'stub',
  },

  // Phase 02b stubs (7)
  {
    path: '/status',
    labelKey: 'nav.status',
    label: 'Server status',
    group: 'Overview',
    gate: 'public',
    phase: '02b',
    status: 'stub',
  },
  {
    path: '/economy',
    labelKey: 'nav.economy',
    label: 'Economy',
    group: 'Economy',
    gate: 'member',
    phase: '02b',
    status: 'stub',
  },
  {
    path: '/supply-chain',
    labelKey: 'nav.supplyChain',
    label: 'Supply chain',
    group: 'Economy',
    gate: 'member',
    phase: '02b',
    status: 'stub',
  },
  {
    path: '/supply-chain/[id]',
    labelKey: 'nav.supplyChainDetail',
    label: 'Supply chain event',
    group: 'Economy',
    gate: 'member',
    phase: '02b',
    status: 'stub',
  },
  {
    path: '/community',
    labelKey: 'nav.community',
    label: 'Community',
    group: 'Community',
    gate: 'member',
    phase: '02b',
    status: 'stub',
  },
  {
    path: '/community/criminals',
    labelKey: 'nav.criminals',
    label: 'Criminals',
    group: 'Community',
    gate: 'member',
    phase: '02b',
    status: 'stub',
  },
  {
    path: '/credits',
    labelKey: 'nav.credits',
    label: 'Credits',
    group: 'Community',
    gate: 'public',
    phase: '02b',
    status: 'stub',
  },

  // Phase 03b stubs (2)
  {
    path: '/power',
    labelKey: 'nav.power',
    label: 'Power calculator',
    group: 'Work',
    gate: 'member',
    phase: '03b',
    status: 'stub',
  },
  {
    path: '/rentals',
    labelKey: 'nav.rentals',
    label: 'Rentals',
    group: 'Work',
    gate: 'member',
    phase: '03b',
    status: 'stub',
  },

  // Phase 05 stubs (4)
  {
    path: '/settings',
    labelKey: 'nav.settings',
    label: 'Settings',
    group: 'Settings',
    gate: 'member',
    phase: '05',
    status: 'stub',
  },
  {
    path: '/travel',
    labelKey: 'nav.travel',
    label: 'Travel',
    group: 'Character',
    gate: 'member',
    phase: '05',
    status: 'stub',
  },
  {
    path: '/rescue',
    labelKey: 'nav.rescue',
    label: 'Rescue',
    group: 'Community',
    gate: 'member',
    phase: '05',
    status: 'stub',
  },
  {
    path: '/police',
    labelKey: 'nav.police',
    label: 'Police',
    group: 'Ops',
    gate: 'police_or_admin',
    phase: '05',
    status: 'stub',
  },

  // Phase 06 stubs (2)
  {
    path: '/events',
    labelKey: 'nav.events',
    label: 'Events',
    group: 'Events',
    gate: 'member',
    phase: '06',
    status: 'stub',
  },
  {
    path: '/events/[id]',
    labelKey: 'nav.eventDetail',
    label: 'Event detail',
    group: 'Events',
    gate: 'member',
    phase: '06',
    status: 'stub',
  },

  // Phase 07 stubs (4)
  {
    path: '/admin',
    labelKey: 'nav.admin',
    label: 'Admin',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'stub',
  },
  {
    path: '/admin/players',
    labelKey: 'nav.adminPlayers',
    label: 'Admin players',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'stub',
  },
  {
    path: '/admin/world',
    labelKey: 'nav.adminWorld',
    label: 'Admin world',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'stub',
  },
  {
    path: '/admin/economy',
    labelKey: 'nav.adminEconomy',
    label: 'Admin economy',
    group: 'Ops',
    gate: 'admin',
    phase: '07',
    status: 'stub',
  },

  // Phase 08 stub (1)
  {
    path: '/events/[id]/control',
    labelKey: 'nav.eventControl',
    label: 'Event control',
    group: 'Events',
    gate: 'event_staff',
    phase: '08',
    status: 'stub',
  },
];

/** Top-level navigation items for shipped routes (stub routes stay hidden until shipped). */
export function navItemsFromRoutes(routes: readonly RouteEntry[] = ROUTES): NavItem[] {
  return routes
    .filter((route) => route.status === 'shipped' && !route.path.includes('['))
    .map((route) => ({ label: route.label, href: route.path }));
}
