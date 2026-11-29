/**
 * Server-side environment for the dashboard.
 *
 * Never import this module from a component: it is where the cookie signing
 * secret lives. The Discord client secret is deliberately absent — token
 * exchange happens in amc-backend.
 */

export const DEFAULTS = {
  PUBLIC_API_BASE: 'https://api.aseanmotorclub.com/api',
  DASHBOARD_PUBLIC_URL: 'https://dashboard.aseanmotorclub.com',
  DASHBOARD_GUILD_ID: '1341775494026231859',
  SESSION_SECRET: '',
} as const;

export interface DashboardEnv {
  PUBLIC_API_BASE: string;
  DASHBOARD_PUBLIC_URL: string;
  SESSION_SECRET: string;
  DASHBOARD_GUILD_ID: string;
}

function read(name: keyof DashboardEnv, fallback: string): string {
  const raw = process.env[name];
  return raw && raw.trim() ? raw : fallback;
}

/** Read at call time so tests can point the SSR server at a mock backend. */
export function getEnv(): DashboardEnv {
  return {
    PUBLIC_API_BASE: read('PUBLIC_API_BASE', DEFAULTS.PUBLIC_API_BASE).replace(/\/+$/, ''),
    DASHBOARD_PUBLIC_URL: read('DASHBOARD_PUBLIC_URL', DEFAULTS.DASHBOARD_PUBLIC_URL).replace(
      /\/+$/,
      '',
    ),
    SESSION_SECRET: read('SESSION_SECRET', DEFAULTS.SESSION_SECRET),
    DASHBOARD_GUILD_ID: read('DASHBOARD_GUILD_ID', DEFAULTS.DASHBOARD_GUILD_ID),
  };
}

export function isSecureOrigin(publicUrl: string): boolean {
  return publicUrl.startsWith('https://');
}
