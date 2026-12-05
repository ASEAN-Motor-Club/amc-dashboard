import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { navItemsFromRoutes, ROUTES } from './routes';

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
    const shippedPaths = ROUTES.filter((r) => r.status === 'shipped').map((r) => r.path);
    expect(nav.map((item) => item.href)).toEqual(shippedPaths);
  });
});
