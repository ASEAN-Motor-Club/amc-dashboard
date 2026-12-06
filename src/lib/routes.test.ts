import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  navGroupsFromRoutes,
  navItemsFromRoutes,
  ROUTE_GROUP_ORDER,
  ROUTES,
  type RouteEntry,
} from './routes';

const APP_ROUTES_DIR = resolve(import.meta.dirname, '../routes/(app)');

function discoverAppRoutes(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      // Catch-all 404 route is not a feature route in the manifest.
      if (entry === '[...path]') continue;
      found.push(...discoverAppRoutes(full));
    } else if (entry === '+page.svelte') {
      const rel = relative(APP_ROUTES_DIR, dir).replaceAll('\\', '/');
      found.push(rel === '' ? '/' : `/${rel}`);
    }
  }
  return found.sort();
}

describe('routes manifest drift check', () => {
  it('matches every route directory under src/routes/(app)/ with no drift', () => {
    const onDisk = discoverAppRoutes(APP_ROUTES_DIR);
    const manifest = ROUTES.map((r) => r.path).sort();

    const missingFromManifest = onDisk.filter((p) => !manifest.includes(p));
    const missingOnDisk = manifest.filter((p) => !onDisk.includes(p));

    expect(missingFromManifest, 'route dirs missing from src/lib/routes.ts').toEqual([]);
    expect(missingOnDisk, 'routes.ts paths with no +page.svelte directory').toEqual([]);
  });

  it('has unique paths and hides stub routes from top-level navigation', () => {
    const paths = ROUTES.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);

    const nav = navItemsFromRoutes();
    const shippedPaths = ROUTES.filter((r) => r.status === 'shipped' && !r.path.includes('[')).map(
      (r) => r.path,
    );
    expect(nav.map((item) => item.href)).toEqual(shippedPaths);
  });

  it('navGroupsFromRoutes groups shipped non-dynamic routes in canonical order and respects gates', () => {
    const groups = navGroupsFromRoutes(null);
    const groupNames = groups.map((g) => g.group);
    const expectedOrder = ROUTE_GROUP_ORDER.filter((g) => groupNames.includes(g));
    expect(groupNames).toEqual(expectedOrder);
    expect(groups.flatMap((g) => g.items).every((r) => r.status === 'shipped')).toBe(true);
    expect(groups.flatMap((g) => g.items).some((r) => r.path.includes('['))).toBe(false);

    const synthetic: RouteEntry[] = [
      {
        path: '/public',
        labelKey: 'a',
        label: 'Public',
        group: 'Overview',
        gate: 'public',
        phase: '01',
        status: 'shipped',
      },
      {
        path: '/member',
        labelKey: 'b',
        label: 'Member',
        group: 'Finance',
        gate: 'member',
        phase: '01',
        status: 'shipped',
      },
      {
        path: '/police',
        labelKey: 'c',
        label: 'Police',
        group: 'Assistance',
        gate: 'police_or_admin',
        phase: '01',
        status: 'shipped',
      },
      {
        path: '/events/[id]/control',
        labelKey: 'd',
        label: 'Dynamic',
        group: 'Events',
        gate: 'event_staff',
        phase: '01',
        status: 'shipped',
      },
      {
        path: '/events-control',
        labelKey: 'e',
        label: 'Event Control',
        group: 'Events',
        gate: 'event_staff',
        phase: '01',
        status: 'shipped',
      },
      {
        path: '/admin',
        labelKey: 'f',
        label: 'Admin',
        group: 'Ops',
        gate: 'admin',
        phase: '01',
        status: 'shipped',
      },
      {
        path: '/stub',
        labelKey: 'g',
        label: 'Stub',
        group: 'Ops',
        gate: 'public',
        phase: '02',
        status: 'stub',
      },
    ];

    expect(
      navGroupsFromRoutes(
        { admin: false, police_on_duty: false, gov_employee: false, event_staff: false },
        synthetic,
      ).flatMap((g) => g.items.map((i) => i.path)),
    ).toEqual(['/public', '/member']);

    expect(
      navGroupsFromRoutes(
        { admin: false, police_on_duty: true, gov_employee: false, event_staff: true },
        synthetic,
      ).flatMap((g) => g.items.map((i) => i.path)),
    ).toEqual(['/public', '/member', '/events-control', '/police']);

    expect(
      navGroupsFromRoutes(
        { admin: true, police_on_duty: false, gov_employee: false, event_staff: false },
        synthetic,
      ).flatMap((g) => g.items.map((i) => i.path)),
    ).toEqual(['/public', '/member', '/events-control', '/police', '/admin']);
  });
});
