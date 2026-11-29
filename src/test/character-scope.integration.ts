/**
 * CH-UI-03: the signed character selection, not the URL, decides which
 * character's data every per-character request is scoped to.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALT_DASHBOARD_PAYLOADS } from './fixtures/dashboard';
import { startMockBackend, type DashboardEndpoint, type MockBackend } from './mock-backend';
import { TEST_SECRET, signedCharacter, signedSession } from './session-fixture';

let backend: MockBackend;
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

function callsFor(endpoint: DashboardEndpoint) {
  return backend.requests.filter((request) => request.path === `/api/dashboard/${endpoint}`);
}

beforeAll(async () => {
  backend = await startMockBackend({
    dashboardResponses: Object.fromEntries(
      Object.entries(ALT_DASHBOARD_PAYLOADS).map(([endpoint, body]) => [endpoint, { body }]),
    ),
  });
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
  const session = signedSession();
  const character = signedCharacter(1002);
  await page.context().addCookies([
    {
      name: session.name,
      value: session.value,
      url: appUrl,
      httpOnly: true,
      sameSite: 'Lax',
    },
    {
      name: character.name,
      value: character.value,
      url: appUrl,
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await backend?.close();
  app?.kill('SIGTERM');
});

describe('character-scoped loads (browser)', () => {
  it('CH-UI-03 all five per-character pages send the selected id', async () => {
    const pages: [DashboardEndpoint, string][] = [
      ['summary', '/dashboard'],
      ['bank', '/dashboard/bank'],
      ['deliveries', '/dashboard/deliveries?days=7'],
      ['jobs', '/dashboard/jobs'],
      ['gov', '/dashboard/gov'],
    ];
    for (const [endpoint, path] of pages) {
      backend.requests.length = 0;
      await page.goto(`${appUrl}${path}`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('heading').first().waitFor({ state: 'visible' });
      const calls = callsFor(endpoint);
      expect(calls.length, endpoint).toBeGreaterThan(0);
      expect(
        calls.every((request) => new URLSearchParams(request.query).get('character_id') === '1002'),
        endpoint,
      ).toBe(true);
    }
  });

  it('CH-UI-03 a forged URL id is ignored and commands stays unscoped', async () => {
    backend.requests.length = 0;
    await page.goto(`${appUrl}/dashboard/commands?character_id=9001`, {
      waitUntil: 'domcontentloaded',
    });
    await page.getByRole('heading', { name: 'Commands' }).waitFor({ state: 'visible' });
    expect(backend.requests.some((request) => request.query.includes('9001'))).toBe(false);
    const calls = callsFor('commands');
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((request) => !new URLSearchParams(request.query).has('character_id'))).toBe(
      true,
    );
  });
});
