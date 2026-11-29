/**
 * In-process mock of the parts of amc-backend that this app calls, plus the
 * Playwright route helper that stands in for Discord's authorize endpoint.
 * Integration tests point SSR's PUBLIC_API_BASE at this server; browser
 * `page.route` handles the one external redirect the browser follows.
 */

import { createServer, type Server } from 'node:http';
import type { Page } from 'playwright';
import {
  DISCORD_CONFIG,
  ME_PAYLOAD,
  SYNTHETIC_DISCORD_ID,
  makeBackendJwt,
} from './fixtures/dashboard';
import type { MeResponse } from '../lib/types';

export interface RecordedRequest {
  method: string;
  path: string;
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
