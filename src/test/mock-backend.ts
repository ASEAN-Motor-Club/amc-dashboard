/**
 * In-process mock of the parts of amc-backend that this app calls, plus the
 * Playwright route helper that stands in for Discord's authorize endpoint.
 * Integration tests point SSR's PUBLIC_API_BASE at this server; browser
 * `page.route` handles the one external redirect the browser follows.
 */

import { createServer, type Server } from 'node:http';
import type { Page } from 'playwright';
import {
  DASHBOARD_PAYLOADS,
  DISCORD_CONFIG,
  ME_PAYLOAD,
  SYNTHETIC_DISCORD_ID,
  makeBackendJwt,
} from './fixtures/dashboard';
import type { MeResponse } from '../lib/types';

export type DashboardEndpoint = keyof typeof DASHBOARD_PAYLOADS;

export interface DashboardResponseOverride {
  /** Non-200 status, e.g. 403 with not_member, or 500 for a backend outage. */
  status?: number;
  error?: string;
  body?: unknown;
  /** Per-character bodies keyed by ?character_guid; used by the twin canary. */
  byGuid?: Record<string, unknown>;
}

export interface RecordedRequest {
  method: string;
  path: string;
  query: string;
  authorization: string | null;
}

export interface MockBackendOptions {
  /** Non-200 status for POST /auth/discord/token. */
  tokenStatus?: number;
  /** Non-200 status for GET /dashboard/me. */
  meStatus?: number;
  /** Body of the error JSON returned with meStatus. */
  meError?: string;
  /** Override the /dashboard/me success payload. */
  meBody?: MeResponse;
  /**
   * Mutable by reference: a test can change one endpoint's response between
   * navigations without restarting the SSR server.
   */
  dashboardResponses?: Partial<Record<DashboardEndpoint, DashboardResponseOverride>>;
}

export interface MockBackend {
  /** Origin without a trailing slash, e.g. http://127.0.0.1:41234 */
  url: string;
  requests: RecordedRequest[];
  close(): Promise<void>;
}

export async function startMockBackend(options: MockBackendOptions = {}): Promise<MockBackend> {
  const requests: RecordedRequest[] = [];
  const server: Server = createServer((req, res) => {
    const body: Buffer[] = [];
    req.on('data', (chunk: Buffer) => body.push(chunk));
    req.on('end', () => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      requests.push({
        method: req.method ?? '',
        path: url.pathname,
        query: url.search,
        authorization: req.headers.authorization ?? null,
      });

      const json = (status: number, value: unknown): void => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(value));
      };

      if (req.method === 'GET' && url.pathname === '/api/auth/discord/config') {
        return json(200, DISCORD_CONFIG);
      }

      if (req.method === 'POST' && url.pathname === '/api/auth/discord/token') {
        if (options.tokenStatus && options.tokenStatus !== 200) {
          return json(options.tokenStatus, { error: 'invalid_grant' });
        }
        return json(200, {
          session_token: makeBackendJwt({ member: true }),
          discord_user: {
            id: SYNTHETIC_DISCORD_ID,
            username: 'synthetic_member',
            global_name: ME_PAYLOAD.discord_name,
            avatar: null,
          },
        });
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/me') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        if (options.meStatus && options.meStatus !== 200) {
          return json(options.meStatus, { error: options.meError ?? 'forbidden' });
        }
        return json(200, options.meBody ?? ME_PAYLOAD);
      }

      if (req.method === 'GET' && url.pathname.startsWith('/api/dashboard/')) {
        const endpoint = url.pathname.slice('/api/dashboard/'.length) as DashboardEndpoint;
        const override = options.dashboardResponses?.[endpoint];
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        if (override?.status && override.status !== 200) {
          return json(override.status, override.body ?? { error: override.error ?? 'forbidden' });
        }
        const guid = url.searchParams.get('character_guid');
        const byGuidBody = guid && override?.byGuid ? override.byGuid[guid] : undefined;
        const payload = byGuidBody ?? override?.body ?? DASHBOARD_PAYLOADS[endpoint];
        if (!payload) return json(404, { error: 'not found' });
        return json(200, payload);
      }

      return json(404, { error: 'not found' });
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;

  return {
    url: `http://127.0.0.1:${port}`,
    requests,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      ),
  };
}

/**
 * Stand in for Discord's authorize endpoint by intercepting the browser's
 * request to the app's /auth/login. Chromium does not surface redirects that
 * the browser follows itself to page.route, so intercepting discord.com is
 * unreliable; fetching /auth/login without following its redirect lets us use
 * the state cookie and authorize URL the app really issued.
 */
export async function routeDiscordAuthorization(page: Page, appUrl: string): Promise<void> {
  await page.route('**/auth/login**', async (route) => {
    const upstream = await route.fetch({ maxRedirects: 0 });
    const location = upstream.headers()['location'] ?? '';
    if (!location) {
      // A client-side router fetch of a +server.ts-only route gets no redirect.
      await route.fulfill({ status: 404, body: 'client-side navigation to /auth/login' });
      return;
    }
    const state = new URL(location).searchParams.get('state') ?? '';
    const callback = new URL('/auth/callback', appUrl);
    callback.searchParams.set('code', 'synthetic-authorization-code');
    callback.searchParams.set('state', state);

    const headers: Record<string, string> = { location: callback.toString() };
    const setCookies = upstream
      .headersArray()
      .filter((header) => header.name.toLowerCase() === 'set-cookie')
      .map((header) => header.value);
    if (setCookies.length) headers['set-cookie'] = setCookies.join(', ');
    await route.fulfill({ status: 302, headers });
  });
}
