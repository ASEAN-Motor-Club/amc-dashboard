/**
 * B+C+D+F: SSR pagination, per-request /me memoisation, SVG charts and the
 * withdrawal action. A real SSR dev server + in-process backend; no real JWT.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BANK_PAYLOAD, GUID_DRIVER, ME_PAYLOAD } from './fixtures/dashboard';
import {
  startMockBackend,
  type DashboardEndpoint,
  type DashboardResponseOverride,
  type MockBackend,
  type WithdrawalOverride,
} from './mock-backend';
import { TEST_SECRET, signedSession } from './session-fixture';

let backend: MockBackend;
let app: ChildProcess;
let browser: Browser;
let page: Page;
let appUrl: string;
let serverLog = '';

const responses: Partial<Record<DashboardEndpoint, DashboardResponseOverride>> = {};
const withdraw: WithdrawalOverride = {};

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

function callsTo(path: string) {
  return backend.requests.filter((request) => request.path === path);
}

beforeAll(async () => {
  backend = await startMockBackend({ dashboardResponses: responses, withdraw });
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
  await page
    .context()
    .addCookies([
      { name: session.name, value: session.value, url: appUrl, httpOnly: true, sameSite: 'Lax' },
    ]);
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await backend?.close();
  app?.kill('SIGTERM');
});

describe('performance (CH-C-01)', () => {
  it('CH-C-01 layout and overview share a single /me call per SSR request', async () => {
    backend.requests.length = 0;
    await page.goto(`${appUrl}`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('home-stats').waitFor({ state: 'visible' });

    const meCalls = callsTo('/api/dashboard/me');
    expect(meCalls).toHaveLength(1);
    expect(meCalls[0]?.authorization).toMatch(/^Bearer /);
    expect(await page.getByTestId('characters').textContent()).toContain(
      ME_PAYLOAD.characters[0]?.name,
    );
  });
});

describe('ledger pagination (CH-B-01, CH-B-02)', () => {
  it('CH-B-01 page/limit/direction come from the URL and drive a JWT-scoped SSR fetch', async () => {
    responses.bank = {
      body: {
        character_guid: GUID_DRIVER,
        character_name: 'TestDriver',
        ledger: [
          { date: '2026-11-28', description: 'Credit A', amount: 100 },
          { date: '2026-11-27', description: 'Debit A', amount: -50 },
          { date: '2026-11-26', description: 'Credit B', amount: 200 },
          { date: '2026-11-25', description: 'Debit B', amount: -20 },
          { date: '2026-11-24', description: 'Credit C', amount: 300 },
        ],
      },
    };
    try {
      backend.requests.length = 0;
      await page.goto(`${appUrl}/bank?page=2&limit=2&direction=credit`, {
        waitUntil: 'domcontentloaded',
      });
      await page.getByTestId('ledger-row').first().waitFor({ state: 'visible' });

      const ledgerCalls = callsTo('/api/dashboard/bank/ledger');
      expect(ledgerCalls.length).toBeGreaterThan(0);
      const query = new URLSearchParams(ledgerCalls[0]?.query ?? '');
      expect(query.get('page')).toBe('2');
      expect(query.get('limit')).toBe('2');
      expect(query.get('direction')).toBe('credit');
      expect(query.get('character_guid')).toBe(GUID_DRIVER);
      expect(ledgerCalls.every((call) => call.authorization?.startsWith('Bearer '))).toBe(true);
      expect(await page.getByTestId('ledger-row').count()).toBe(1);
      expect(await page.getByTestId('ledger-position').textContent()).toContain('of 3');

      // Client-side Prev navigation must re-run the SSR load with the JWT and
      // preserve the active series window.
      backend.requests.length = 0;
      const next = page.getByTestId('ledger-next');
      expect(await next.count()).toBe(0); // page 2 of 3 credits is the last page
      const prev = page.getByTestId('ledger-prev');
      expect(await prev.count()).toBe(1);
      await prev.click();
      await page.waitForURL('**/bank?page=1&limit=2&direction=credit&series=30');
      await expect.poll(async () => page.getByTestId('ledger-row').count()).toBe(2);
      const followUps = callsTo('/api/dashboard/bank/ledger');
      expect(followUps.length).toBeGreaterThan(0);
      expect(followUps.every((call) => call.authorization?.startsWith('Bearer '))).toBe(true);
    } finally {
      delete responses.bank;
    }
  });
});

describe('charts (CH-D-04)', () => {
  it('CH-D-04 bank, deliveries and gov pages render dependency-free SVG charts', async () => {
    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('bank-balance-sparkline').waitFor({ state: 'visible' });
    await page.getByTestId('bank-cashflow-bars').waitFor({ state: 'visible' });
    expect(
      await page.getByTestId('bank-balance-sparkline').locator('title').textContent(),
    ).toContain('Bank balance');

    await page.goto(`${appUrl}/deliveries`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('delivery-earnings-bars').waitFor({ state: 'visible' });
    expect(await page.getByTestId('delivery-earnings-bars').locator('desc').count()).toBe(1);
  });

  it('CH-D-03 gov series switches between 30, 90 and 365 days', async () => {
    await page.goto(`${appUrl}/gov`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('gov-series-chart').waitFor({ state: 'visible' });
    const link = page.getByTestId('gov-series-90');
    expect(await link.getAttribute('aria-current')).toBeNull();

    backend.requests.length = 0;
    await link.click();
    await page.waitForURL('**/gov?days=90');
    const seriesCalls = callsTo('/api/dashboard/series');
    const govCalls = seriesCalls.filter(
      (call) => new URLSearchParams(call.query).get('metric') === 'gov',
    );
    expect(govCalls.length).toBeGreaterThan(0);
    expect(new URLSearchParams(govCalls[0]?.query ?? '').get('days')).toBe('90');
    await expect
      .poll(async () => await page.getByTestId('gov-series-90').getAttribute('aria-current'))
      .toBe('page');
    expect(await page.getByTestId('gov-series-chart').locator('title').textContent()).toContain(
      '90',
    );
  });

  it('CH-D-05 bank balance switches between 30, 90 and 365 days', async () => {
    await page.goto(`${appUrl}/bank`, { waitUntil: 'networkidle' });
    await page.getByTestId('bank-balance-sparkline').waitFor({ state: 'visible' });
    const link = page.getByTestId('balance-series-90');
    expect(await link.getAttribute('aria-current')).toBeNull();

    backend.requests.length = 0;
    await link.click();
    await page.waitForURL('**/bank?**series=90**');
    const balanceCalls = callsTo('/api/dashboard/series').filter(
      (call) => new URLSearchParams(call.query).get('metric') === 'bank_balance',
    );
    expect(balanceCalls.length).toBeGreaterThan(0);
    expect(new URLSearchParams(balanceCalls[0]?.query ?? '').get('days')).toBe('90');
    await expect
      .poll(async () => await page.getByTestId('balance-series-90').getAttribute('aria-current'))
      .toBe('page');
    expect(
      await page.getByTestId('bank-balance-sparkline').locator('title').textContent(),
    ).toContain('90');
  });
});

describe('withdrawals (CH-F-02)', () => {
  async function openBank(): Promise<void> {
    await page.goto(`${appUrl}/bank`, { waitUntil: 'networkidle' });
    await page.getByTestId('withdraw-form').waitFor({ state: 'visible' });
    backend.requests.length = 0;
  }

  it('P0-6 authenticated shell is not stuck loading / aria-busy when idle', async () => {
    await openBank();
    expect(await page.getByTestId('main-content').getAttribute('aria-busy')).toBe('false');
    expect(await page.locator('.loading-bar').count()).toBe(0);
  });

  it('CH-F-01 a small withdrawal requires confirm click then posts JSON with a generated Idempotency-Key', async () => {
    delete withdraw.status;
    delete withdraw.code;
    await openBank();
    await page.getByTestId('withdraw-amount').fill('25');
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-review').waitFor({ state: 'visible' });
    expect(callsTo('/api/dashboard/bank/withdraw')).toHaveLength(0);

    await page.getByTestId('withdraw-confirm').click();
    await page.getByTestId('withdraw-success').waitFor({ state: 'visible', timeout: 15_000 });

    const post = callsTo('/api/dashboard/bank/withdraw');
    expect(post).toHaveLength(1);
    expect(post[0]?.authorization).toMatch(/^Bearer /);
    expect(post[0]?.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
    const body = post[0]?.body as {
      character_guid: string;
      amount: number;
      confirmation_code?: string;
    };
    expect(body.character_guid).toBe(GUID_DRIVER);
    expect(body.amount).toBe(25);
    expect(body.confirmation_code).toBeUndefined();
  });

  it('P0-01 the hidden attempt_id is sent verbatim as the Idempotency-Key', async () => {
    delete withdraw.status;
    delete withdraw.code;
    delete withdraw.body;
    await openBank();
    await page.getByTestId('withdraw-amount').fill('25');
    // Rotated on amount entry - read the field the form will actually submit.
    const attemptId = await page.getByTestId('withdraw-attempt-id').inputValue();
    expect(attemptId).toMatch(/^[0-9a-f-]{36}$/i);

    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-confirm').click();
    await page.getByTestId('withdraw-success').waitFor({ state: 'visible', timeout: 15_000 });

    const post = callsTo('/api/dashboard/bank/withdraw');
    expect(post).toHaveLength(1);
    expect(post[0]?.idempotencyKey).toBe(attemptId);
  });

  it('P0-01 two rapid submits produce one money-moving POST', async () => {
    delete withdraw.status;
    delete withdraw.code;
    delete withdraw.body;
    await openBank();
    await page.getByTestId('withdraw-amount').fill('25');
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-review').waitFor({ state: 'visible' });

    // Two synchronous submissions in one browser task: the second must be
    // cancelled by the in-flight submit guard rather than moving money twice.
    await page.evaluate(() => {
      const form = document.querySelector('[data-testid="withdraw-form"]') as HTMLFormElement;
      form.requestSubmit();
      form.requestSubmit();
    });
    await page.getByTestId('withdraw-success').waitFor({ state: 'visible', timeout: 15_000 });

    expect(callsTo('/api/dashboard/bank/withdraw')).toHaveLength(1);
    expect(await page.getByTestId('withdraw-submit').isEnabled()).toBe(true);
  });

  it('P0-02 over-balance amounts fail locally before any money-moving POST', async () => {
    await openBank();
    await page.getByTestId('withdraw-amount').fill('200000');
    await page.getByTestId('withdraw-submit').click();
    await expect
      .poll(async () => page.getByTestId('withdraw-error').textContent())
      .toContain('balance');
    expect(callsTo('/api/dashboard/bank/withdraw')).toHaveLength(0);
    expect(await page.getByTestId('withdraw-error').getAttribute('data-source')).toBe('client');
  });

  it('P0-4 terminal failure (offline) rotates Idempotency-Key so retry without editing amount succeeds', async () => {
    delete withdraw.body;
    withdraw.status = 409;
    withdraw.code = 'offline';
    await openBank();
    await page.getByTestId('withdraw-amount').fill('25');
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-confirm').click();
    await expect
      .poll(async () => page.getByTestId('withdraw-error').textContent())
      .toContain('online');

    const firstKey = callsTo('/api/dashboard/bank/withdraw')[0]?.idempotencyKey;
    expect(firstKey).toBeTruthy();

    // Player logs in; backend now succeeds. Retry WITHOUT touching amount input.
    delete withdraw.status;
    delete withdraw.code;
    await expect
      .poll(async () => page.getByTestId('withdraw-submit').isEnabled(), { timeout: 15_000 })
      .toBe(true);
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-confirm').click();
    await page.getByTestId('withdraw-success').waitFor({ state: 'visible', timeout: 15_000 });

    const posts = callsTo('/api/dashboard/bank/withdraw');
    expect(posts).toHaveLength(2);
    expect(posts[1]?.idempotencyKey).not.toBe(firstKey);
  });

  it('P0-02 a failed confirmation keeps the entered code and the same attempt id', async () => {
    responses.bank = { body: { ...BANK_PAYLOAD, balance: 5_000_000 } };
    withdraw.status = 400;
    withdraw.code = 'confirmation_required';
    withdraw.body = { error: 'confirmation_required', confirmation_code: 'ABC123' };
    await openBank();
    await page.getByTestId('withdraw-amount').fill('1500000');
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-confirm-amount').fill('1500000');
    await page.getByTestId('withdraw-confirm').click();
    await page.getByTestId('withdraw-challenge').waitFor({ state: 'visible', timeout: 15_000 });

    const first = callsTo('/api/dashboard/bank/withdraw')[0];
    expect(first?.idempotencyKey).toBeTruthy();
    expect(await page.getByTestId('withdraw-attempt-id').inputValue()).toBe(first?.idempotencyKey);

    await expect
      .poll(async () => page.getByTestId('withdraw-submit').isEnabled(), { timeout: 15_000 })
      .toBe(true);
    await page.getByTestId('withdraw-confirmation').fill('WRONG1');
    await page.getByTestId('withdraw-submit').click();
    await expect
      .poll(async () => callsTo('/api/dashboard/bank/withdraw').length, { timeout: 15_000 })
      .toBe(2);
    await expect
      .poll(async () => page.getByTestId('withdraw-error').textContent())
      .toContain('confirmation code');

    expect(await page.getByTestId('withdraw-confirmation').inputValue()).toBe('WRONG1');
    const posts = callsTo('/api/dashboard/bank/withdraw');
    expect(posts).toHaveLength(2);
    expect(posts[1]?.idempotencyKey).toBe(first?.idempotencyKey);
    expect(await page.getByTestId('withdraw-attempt-id').inputValue()).toBe(first?.idempotencyKey);
    expect((posts[1]?.body as { confirmation_code?: string }).confirmation_code).toBe('WRONG1');

    delete withdraw.status;
    delete withdraw.code;
    delete withdraw.body;
    delete responses.bank;
  });

  it('CH-F-01 / P0-5 a large amount requires typed-amount confirm, issues code in same view, and completes on same key', async () => {
    responses.bank = { body: { ...BANK_PAYLOAD, balance: 5_000_000 } };
    withdraw.status = 400;
    withdraw.code = 'confirmation_required';
    withdraw.body = {
      error: 'confirmation_required',
      confirmation_code: 'ABC123',
    };
    await openBank();
    await page.getByTestId('withdraw-amount').fill('1500000');
    expect(await page.getByTestId('withdraw-confirmation').count()).toBe(0);

    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-confirm-amount').fill('1500000');
    await page.getByTestId('withdraw-confirm').click();
    await page.getByTestId('withdraw-challenge').waitFor({ state: 'visible', timeout: 15_000 });
    expect(await page.getByTestId('withdraw-confirmation-code').textContent()).toContain('ABC123');
    expect(await page.getByTestId('withdraw-error').count()).toBe(0);
    const posts = callsTo('/api/dashboard/bank/withdraw');
    expect(posts).toHaveLength(1);
    const firstKey = posts[0]?.idempotencyKey;
    expect(await page.getByTestId('withdraw-attempt-id').inputValue()).toBe(firstKey);

    delete withdraw.status;
    delete withdraw.code;
    delete withdraw.body;
    await page.getByTestId('withdraw-confirmation').fill('ABC123');
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-success').waitFor({ state: 'visible', timeout: 15_000 });
    const confirmed = callsTo('/api/dashboard/bank/withdraw');
    const body = confirmed[1]?.body as {
      confirmation_code?: string;
    };
    expect(body.confirmation_code).toBe('ABC123');
    // The confirmation resumes the same backend attempt, not a fresh one.
    expect(confirmed[1]?.idempotencyKey).toBe(firstKey);
    delete responses.bank;
  });

  it('CH-F-02 insufficient funds and outages render distinct error states', async () => {
    delete withdraw.body;
    withdraw.status = 409;
    withdraw.code = 'insufficient_funds';
    await openBank();
    await page.getByTestId('withdraw-amount').fill('25');
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-confirm').click();
    await expect
      .poll(async () => page.getByTestId('withdraw-error').textContent())
      .toContain('balance');

    withdraw.status = 503;
    delete withdraw.code;
    await openBank();
    await page.getByTestId('withdraw-amount').fill('25');
    await page.getByTestId('withdraw-submit').click();
    await page.getByTestId('withdraw-confirm').click();
    await expect
      .poll(async () => page.getByTestId('withdraw-error').textContent())
      .toContain('could not be completed');
    delete withdraw.status;
  });
});
