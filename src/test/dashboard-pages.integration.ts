/**
 * Browser-level integration tests for the signed-in dashboard pages. A real
 * SSR dev server serves the app; its backend calls go to an in-process mock,
 * and the session cookie is signed with the same secret the server verifies.
 * No real backend or Discord account is used.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BANK_PAYLOAD, OTHER_PLAYER_CANARY } from './fixtures/dashboard';
import {
  startMockBackend,
  type DashboardResponseOverride,
  type DashboardEndpoint,
  type MockBackend,
} from './mock-backend';
import { TEST_SECRET, signedSession } from './session-fixture';

let backend: MockBackend;
let app: ChildProcess;
let browser: Browser;
let page: Page;
let appUrl: string;
let serverLog = '';

/** Mutated by error-state tests; the mock backend reads it on every request. */
const responses: Partial<Record<DashboardEndpoint, DashboardResponseOverride>> = {};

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

async function noCanary(): Promise<void> {
  const body = (await page.locator('body').textContent()) ?? '';
  expect(body).not.toContain(OTHER_PLAYER_CANARY);
  expect(body).not.toContain('Another Player');
}

/** Every dashboard call must carry the session JWT and no player identifier. */
function assertScopedCall(endpoint: DashboardEndpoint): void {
  const calls = backend.requests.filter((request) => request.path === `/api/dashboard/${endpoint}`);
  expect(calls.length).toBeGreaterThan(0);
  expect(calls.every((request) => request.authorization?.startsWith('Bearer '))).toBe(true);
  const denied = ['player_id', 'discord_id', 'playerId', 'discordId', 'character_id'];
  expect(
    calls.some((request) => denied.some((key) => new URLSearchParams(request.query).has(key))),
  ).toBe(false);
}

beforeAll(async () => {
  backend = await startMockBackend({ dashboardResponses: responses });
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
  await page.context().addCookies([
    {
      name: session.name,
      value: session.value,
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

describe('bank page (browser)', () => {
  it("BANK-W-01 shows only this player's balance and ledger rows", async () => {
    await page.goto(`${appUrl}/dashboard/bank`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Bank' }).waitFor({ state: 'visible' });

    const balance = page.getByTestId('bank-balance');
    await balance.waitFor({ state: 'visible' });
    expect(await balance.textContent()).toContain('125,000');
    expect(await page.getByTestId('ledger-row').count()).toBe(BANK_PAYLOAD.ledger.length);
    for (const entry of BANK_PAYLOAD.ledger) {
      expect(await page.getByText(entry.description, { exact: true }).count()).toBe(1);
    }
    expect(await page.getByTestId('npl-block').count()).toBe(0);
    await noCanary();
    assertScopedCall('bank');
  });

  it('BANK-I-04 renders typed states for not_member, not_linked and a backend outage', async () => {
    responses.bank = { status: 403, error: 'not_member' };
    await page.reload({ waitUntil: 'domcontentloaded' });
    const error = page.getByTestId('fetch-error');
    await error.waitFor({ state: 'visible' });
    expect(await error.textContent()).toContain('club membership');
    expect(await error.textContent()).not.toContain('not_member');

    responses.bank = { status: 403, error: 'not_linked' };
    await page.reload({ waitUntil: 'domcontentloaded' });
    await error.waitFor({ state: 'visible' });
    expect(await error.textContent()).toContain('not linked');

    responses.bank = { status: 500 };
    await page.reload({ waitUntil: 'domcontentloaded' });
    await error.waitFor({ state: 'visible' });
    expect(await error.textContent()).toContain('HTTP 500');

    delete responses.bank;
  });
});
