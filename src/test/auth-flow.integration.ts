/**
 * Browser-level auth flows against a real SSR server. SSR's backend calls go
 * to an in-process mock; the only external browser redirect (Discord) is
 * intercepted with page.route. No real backend or Discord account is used.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ME_PAYLOAD, OTHER_PLAYER_CANARY } from './fixtures/dashboard';
import {
  routeDiscordAuthorization,
  routeDiscordLinkAuthorization,
  routeSteamAuthorization,
  startMockBackend,
  type MockBackend,
  type MockBackendOptions,
} from './mock-backend';
import { TEST_SECRET, signedSession } from './session-fixture';
import { CHARACTER_COOKIE, CHARACTER_COOKIE_V2, SESSION_COOKIE } from '../lib/server/session';

let backend: MockBackend;
const backendOptions: MockBackendOptions = {};
let app: ChildProcess;
let browser: Browser;
let page: Page;
let appUrl: string;
let serverLog = '';

async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((done) => probe.listen(0, '127.0.0.1', done));
  const port = (probe.address() as AddressInfo).port;
  await new Promise<void>((done) => probe.close(() => done()));
  return port;
}

async function waitForServer(url: string, timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${url}/`, { redirect: 'manual' });
      if (response.status < 500) return;
    } catch {
      // not listening yet
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`SSR dev server never became ready at ${url}\n${serverLog}`);
}

beforeAll(async () => {
  backend = await startMockBackend(backendOptions);
  const port = await freePort();
  appUrl = `http://127.0.0.1:${port}`;

  app = spawn(
    process.execPath,
    [
      resolve(process.cwd(), 'node_modules/vite/bin/vite.js'),
      'dev',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: 'development',
        PUBLIC_API_BASE: `${backend.url}/api`,
        DASHBOARD_PUBLIC_URL: appUrl,
        SESSION_SECRET: TEST_SECRET,
        DASHBOARD_GUILD_ID: '1341775494026231859',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  app.stdout?.on('data', (chunk: Buffer) => (serverLog += chunk.toString()));
  app.stderr?.on('data', (chunk: Buffer) => (serverLog += chunk.toString()));

  browser = await chromium.launch({ headless: true });
  page = await browser.newPage();
  await waitForServer(appUrl);
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await backend?.close();
  app?.kill('SIGTERM');
});

describe('dashboard auth (browser)', () => {
  it('AUTH-W-08 the landing Sign in link must do a document load, not a client-side 404', async () => {
    await routeDiscordAuthorization(page, appUrl);
    await page.goto(`${appUrl}/`, { waitUntil: 'networkidle' });
    const link = page.getByRole('link', { name: 'Sign in with Discord' });
    await link.waitFor({ state: 'visible' });
    await link.click();
    // /auth/login is a +server.ts endpoint (a redirect), not a page. A
    // SvelteKit client-side navigation renders 404; only a real document
    // request follows the redirect through the callback into the dashboard.
    await page.waitForURL(`${appUrl}`, { timeout: 15_000 });
    expect(await page.getByRole('heading', { name: 'Overview' }).isVisible()).toBe(true);
    await page.unroute('**/auth/login**');
  });

  it('AUTH-W-05 completes the code -> callback -> dashboard login', async () => {
    await routeDiscordAuthorization(page, appUrl);
    await page.goto(`${appUrl}/auth/login?next=%2F`, { waitUntil: 'domcontentloaded' });
    await page.waitForURL(`${appUrl}`, { timeout: 15_000 });

    await page.getByRole('heading', { name: 'Overview' }).waitFor({ state: 'visible' });
    expect(await page.getByRole('heading', { name: 'Overview' }).isVisible()).toBe(true);
    const displayName = page.getByText(ME_PAYLOAD.discord_name ?? 'Synthetic Member', {
      exact: true,
    });
    await displayName.waitFor({ state: 'visible' });
    expect(await displayName.isVisible()).toBe(true);
    for (const character of ME_PAYLOAD.characters) {
      const entry = page.getByTestId('characters').getByText(character.name, { exact: true });
      await entry.waitFor({ state: 'visible' });
      expect(await entry.isVisible()).toBe(true);
    }
    expect(await page.getByText(OTHER_PLAYER_CANARY).count()).toBe(0);

    // The callback really exchanged the code, and /me was fetched with a Bearer header.
    expect(
      backend.requests.some(
        (request) => request.method === 'POST' && request.path === '/api/auth/discord/token',
      ),
    ).toBe(true);
    expect(
      backend.requests.find((request) => request.path === '/api/dashboard/me')?.authorization,
    ).toMatch(/^Bearer /);
    await page.unroute('**/auth/login**');
  });

  it('AUTH-W-06 bounces bad state and provider errors without reflecting Discord text', async () => {
    // Chromium can abort the first navigation while the dev server is still
    // settling; a callback that redirects immediately is especially prone to
    // surfacing ERR_ABORTED even though the redirect itself succeeded.
    for (let attempt = 0; ; attempt += 1) {
      try {
        await page.goto(`${appUrl}/auth/callback?code=synthetic&state=not-the-issued-state`, {
          waitUntil: 'domcontentloaded',
        });
        break;
      } catch (error) {
        if (attempt >= 2 || !String(error).includes('ERR_ABORTED')) throw error;
      }
    }
    let landed = new URL(page.url());
    expect(landed.pathname).toBe('/');
    expect(landed.searchParams.get('auth')).toBe('failed');
    expect(await page.getByRole('alert').textContent()).toContain('Sign-in failed');

    const canary = 'ACCESS_DENIED_CANARY_SHOULD_NOT_APPEAR';
    await page.goto(
      `${appUrl}/auth/callback?error=access_denied&error_description=${encodeURIComponent(canary)}`,
      { waitUntil: 'domcontentloaded' },
    );
    landed = new URL(page.url());
    expect(landed.pathname).toBe('/');
    expect(landed.searchParams.get('auth')).toBe('failed');
    const body = (await page.locator('body').textContent()) ?? '';
    expect(body).not.toContain(canary);
    expect(body).not.toContain('access_denied');
  });

  it('AUTH-W-07 redirects an unauthenticated deep link with a local next', async () => {
    await page.context().clearCookies();
    // Chromium does not expose browser-followed redirects to page.route, so
    // assert the guard's own Location header at the SSR boundary instead.
    const response = await fetch(`${appUrl}/bank?days=7`, { redirect: 'manual' });
    expect(response.status).toBe(302);
    const location = new URL(response.headers.get('location') ?? '', appUrl);
    expect(location.pathname).toBe('/auth/login');
    expect(location.searchParams.get('next')).toBe('/bank?days=7');
  });

  it('AUTH-W-09 strips a failed-auth marker from the login next', async () => {
    await page.context().clearCookies();
    const response = await fetch(`${appUrl}/bank?auth=failed&days=7`, { redirect: 'manual' });
    expect(response.status).toBe(302);
    const location = new URL(response.headers.get('location') ?? '', appUrl);
    expect(location.pathname).toBe('/auth/login');
    expect(location.searchParams.get('next')).toBe('/bank?days=7');
  });

  it('STRUCT-01 has no horizontal overflow at 390px', async () => {
    await page.context().clearCookies();
    const session = signedSession();
    await page.context().addCookies([
      {
        name: session.name,
        value: session.value,
        url: appUrl,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);

    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });

    try {
      await page.goto(`${appUrl}`, { waitUntil: 'domcontentloaded' });
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.body.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(metrics.clientWidth).toBe(390);
      expect(metrics.scrollWidth).toBe(metrics.clientWidth);
    } finally {
      await cdp.send('Emulation.clearDeviceMetricsOverride').catch(() => undefined);
    }
  });

  it('serves public 404 with security headers for unknown routes even when unauthenticated', async () => {
    const response = await fetch(`${appUrl}/does-not-exist`, { redirect: 'manual' });
    expect(response.status).toBe(404);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(response.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(response.headers.get('permissions-policy')).toBe(
      'camera=(), microphone=(), geolocation=()',
    );
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('rejects GET /auth/logout and clears session and character cookies on POST /auth/logout', async () => {
    const getRes = await fetch(`${appUrl}/auth/logout`, { redirect: 'manual' });
    expect(getRes.status).toBe(405);

    const session = signedSession();
    const postRes = await fetch(`${appUrl}/auth/logout`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        cookie: `${session.name}=${encodeURIComponent(session.value)}`,
      },
    });
    expect(postRes.status).toBe(303);
    expect(new URL(postRes.headers.get('location') ?? '', appUrl).pathname).toBe('/');
    const setCookies = postRes.headers.getSetCookie();
    for (const cookieName of [SESSION_COOKIE, CHARACTER_COOKIE_V2, CHARACTER_COOKIE]) {
      expect(
        setCookies.some((c) => c.startsWith(`${cookieName}=`) && c.includes('Max-Age=0')),
        cookieName,
      ).toBe(true);
    }
  });

  it('clears the session cookie and redirects to login when /me returns 401', async () => {
    const session = signedSession();
    backendOptions.meStatus = 401;
    try {
      const response = await fetch(`${appUrl}/bank`, {
        redirect: 'manual',
        headers: {
          cookie: `${session.name}=${encodeURIComponent(session.value)}`,
        },
      });
      expect(response.status).toBe(302);
      const location = new URL(response.headers.get('location') ?? '', appUrl);
      expect(location.pathname).toBe('/auth/login');
      expect(location.searchParams.get('next')).toBe('/bank');
      const setCookies = response.headers.getSetCookie();
      expect(
        setCookies.some((c) => c.startsWith(`${SESSION_COOKIE}=`) && c.includes('Max-Age=0')),
      ).toBe(true);
    } finally {
      delete backendOptions.meStatus;
    }
  });

  it('completes Steam OpenID login and one-click Link Discord on /settings', async () => {
    await page.context().clearCookies();
    await routeSteamAuthorization(page, appUrl);
    await routeDiscordLinkAuthorization(page, appUrl);

    await page.goto(`${appUrl}/`, { waitUntil: 'networkidle' });
    const steamBtn = page.getByTestId('steam-login-button');
    await steamBtn.waitFor({ state: 'visible' });
    await steamBtn.click();

    await page.waitForURL(`${appUrl}/`, { timeout: 15_000 });
    await page.getByRole('heading', { name: 'Overview' }).waitFor({ state: 'visible' });
    await page.getByTestId('steam-avatar-badge').waitFor({ state: 'visible' });
    expect(
      backend.requests.some((r) => r.method === 'GET' && r.path === '/api/auth/steam/callback'),
    ).toBe(true);

    // Navigate to /settings and link Discord in one click
    await page.goto(`${appUrl}/settings`, { waitUntil: 'domcontentloaded' });
    const linkBtn = page.getByTestId('link-discord-button');
    await linkBtn.waitFor({ state: 'visible' });
    await linkBtn.click();

    await page.waitForURL(`${appUrl}/settings?discord=linked`, { timeout: 15_000 });
    await page.getByTestId('discord-link-status').waitFor({ state: 'visible' });
    expect(await page.getByTestId('discord-link-status').textContent()).toContain(
      'Discord account linked successfully.',
    );
    expect(
      backend.requests.some((r) => r.method === 'POST' && r.path === '/api/auth/discord/link'),
    ).toBe(true);

    await page.unroute('**/auth/steam/login**');
    await page.unroute('**/auth/discord/link**');
  });
});
