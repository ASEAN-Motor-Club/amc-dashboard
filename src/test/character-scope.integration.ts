/**
 * CH-ID-02: the signed GUID selection, not the URL, decides which character's
 * data every per-character request is scoped to.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ALT_DASHBOARD_PAYLOADS,
  BANK_PAYLOAD,
  GUID_ALT,
  GUID_OTHER,
  GUID_TWIN_A,
  GUID_TWIN_B,
  ME_PAYLOAD,
  ME_PAYLOAD_TWINS,
  OTHER_CHARACTER_CANARY,
  TWIN_CANARY_A,
  TWIN_CANARY_B,
  TWIN_NAME,
  TWIN_PAYLOADS_A,
  TWIN_PAYLOADS_B,
} from './fixtures/dashboard';
import {
  startMockBackend,
  type DashboardEndpoint,
  type DashboardResponseOverride,
  type MockBackend,
  type MockBackendOptions,
} from './mock-backend';
import { TEST_SECRET, signedCharacter, signedSession } from './session-fixture';

let backend: MockBackend;
let app: ChildProcess;
let browser: Browser;
let page: Page;
let appUrl: string;
let serverLog = '';

/** Mutable by reference so tests can swap responses between navigations. */
const responses: Partial<Record<DashboardEndpoint, DashboardResponseOverride>> = {};
const backendOptions: MockBackendOptions = { dashboardResponses: responses };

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

async function gotoStable(path: string): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.goto(`${appUrl}${path}`, { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('networkidle');
      return;
    } catch (error) {
      const aborted = error instanceof Error && error.message.includes('ERR_ABORTED');
      if (attempt === 2 || !aborted) throw error;
    }
  }
}

function callsFor(endpoint: DashboardEndpoint) {
  return backend.requests.filter((request) => request.path === `/api/dashboard/${endpoint}`);
}

async function seedCookies(guid: string): Promise<void> {
  await page.context().clearCookies();
  const cookies = [signedSession(), signedCharacter(guid)];
  await page.context().addCookies(
    cookies.map((cookie) => ({
      name: cookie.name,
      value: cookie.value,
      url: appUrl,
      httpOnly: true,
      sameSite: 'Lax' as const,
    })),
  );
}

beforeAll(async () => {
  Object.assign(
    responses,
    Object.fromEntries(
      Object.entries(ALT_DASHBOARD_PAYLOADS).map(([endpoint, body]) => [endpoint, { body }]),
    ),
  );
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
  await seedCookies(GUID_ALT);
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await backend?.close();
  app?.kill('SIGTERM');
});

describe('character-scoped loads (browser)', () => {
  it('CH-ID-02 all five per-character pages send the selected GUID', async () => {
    const pages: [DashboardEndpoint, string][] = [
      ['summary', '/'],
      ['bank', '/bank'],
      ['deliveries', '/deliveries?days=7'],
      ['jobs', '/jobs'],
      ['gov', '/gov'],
    ];
    for (const [endpoint, path] of pages) {
      backend.requests.length = 0;
      await page.goto(`${appUrl}${path}`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('heading').first().waitFor({ state: 'visible' });
      const calls = callsFor(endpoint);
      expect(calls.length, endpoint).toBeGreaterThan(0);
      expect(
        calls.every(
          (request) => new URLSearchParams(request.query).get('character_guid') === GUID_ALT,
        ),
        endpoint,
      ).toBe(true);
      expect(calls.some((request) => request.query.includes('character_id'))).toBe(false);
    }
  });

  it('CH-ID-02 a forged URL GUID is ignored and commands stays unscoped', async () => {
    backend.requests.length = 0;
    await page.goto(`${appUrl}/commands?character_guid=${GUID_OTHER}`, {
      waitUntil: 'domcontentloaded',
    });
    await page.getByRole('heading', { name: 'Commands' }).waitFor({ state: 'visible' });
    expect(backend.requests.some((request) => request.query.includes(GUID_OTHER))).toBe(false);
    const calls = callsFor('commands');
    expect(calls.length).toBeGreaterThan(0);
    expect(
      calls.every((request) => !new URLSearchParams(request.query).has('character_guid')),
    ).toBe(true);
  });

  it('CH-UI-04 the second character is named and its scoped values are visible', async () => {
    await page.goto(`${appUrl}`, { waitUntil: 'domcontentloaded' });
    await expect
      .poll(async () => (await page.getByTestId('character-scope').textContent()) ?? '')
      .toContain('Viewing SecondAlt');
    expect(await page.getByTestId('home-stat-deliveries').textContent()).toContain('1');
    expect(await page.getByText('Your characters', { exact: true }).count()).toBe(1);

    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
    expect(await page.getByTestId('character-scope').textContent()).toContain('SecondAlt');
    expect(await page.getByTestId('bank-balance').textContent()).toContain('777,777');
    expect(await page.getByText(OTHER_CHARACTER_CANARY, { exact: true }).count()).toBe(1);

    await page.goto(`${appUrl}/deliveries?days=7`, { waitUntil: 'domcontentloaded' });
    expect(await page.getByTestId('character-scope').textContent()).toContain('SecondAlt');
    expect(await page.getByTestId('delivery-row').count()).toBe(1);

    await page.goto(`${appUrl}/jobs`, { waitUntil: 'domcontentloaded' });
    expect(await page.getByTestId('character-scope').textContent()).toContain('SecondAlt');
    expect(await page.getByTestId('history-row').first().textContent()).toContain(
      OTHER_CHARACTER_CANARY,
    );
    expect(await page.getByText('Active jobs (server-wide)').count()).toBe(1);

    await page.goto(`${appUrl}/gov`, { waitUntil: 'domcontentloaded' });
    expect(await page.getByTestId('character-scope').textContent()).toContain('SecondAlt');
    expect(await page.getByTestId('gov-status').textContent()).toContain(
      'Not currently an employee',
    );
  });

  it('CH-UI-04 no selection shows an empty notice and sends no character GUID', async () => {
    backendOptions.meBody = { ...ME_PAYLOAD, characters: [] };
    responses.bank = {
      body: { ...BANK_PAYLOAD, character_guid: null, character_name: null },
    };
    backend.requests.length = 0;
    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('character-empty').waitFor({ state: 'visible' });
    await expect
      .poll(async () => (await page.getByTestId('character-scope').textContent()) ?? '')
      .toContain('No character selected');
    const calls = callsFor('bank');
    expect(calls.length).toBeGreaterThan(0);
    expect(
      calls.every((request) => !new URLSearchParams(request.query).has('character_guid')),
    ).toBe(true);
    delete responses.bank;
    delete backendOptions.meBody;
  });

  it('CH-ID-02 duplicate names are disambiguated by GUID on all five pages', async () => {
    backendOptions.meBody = ME_PAYLOAD_TWINS;
    for (const endpoint of ['bank', 'deliveries', 'jobs', 'gov', 'summary'] as const) {
      responses[endpoint] = {
        byGuid: {
          [GUID_TWIN_A]: TWIN_PAYLOADS_A[endpoint],
          [GUID_TWIN_B]: TWIN_PAYLOADS_B[endpoint],
        },
      };
    }
    const pages: [DashboardEndpoint, string][] = [
      ['summary', '/'],
      ['bank', '/bank'],
      ['deliveries', '/deliveries?days=7'],
      ['jobs', '/jobs'],
      ['gov', '/gov'],
    ];
    const markers: Record<DashboardEndpoint, [string, string]> = {
      summary: ['13', '37'],
      bank: [TWIN_CANARY_A, TWIN_CANARY_B],
      deliveries: [TWIN_CANARY_A, TWIN_CANARY_B],
      jobs: [TWIN_CANARY_A, TWIN_CANARY_B],
      gov: ['111,111', '222,222'],
      commands: ['', ''],
      series: ['', ''],
      // Account-wide: never character-scoped, so no twin marker to swap.
      streak: ['', ''],
      chat: ['', ''],
      'bank/ledger': [TWIN_CANARY_A, TWIN_CANARY_B],
      'bank/withdraw': ['', ''],
    };

    try {
      for (const [expected, _other, guid] of [
        [TWIN_CANARY_A, TWIN_CANARY_B, GUID_TWIN_A],
        [TWIN_CANARY_B, TWIN_CANARY_A, GUID_TWIN_B],
      ]) {
        if (guid === GUID_TWIN_B) {
          // Switch through the real selector; with two identical names the
          // only distinguishing information is the short GUID in the option.
          let labels: string[] = [];
          for (let attempt = 0; ; attempt += 1) {
            try {
              await page.goto(`${appUrl}/bank`, { waitUntil: 'networkidle' });
              const options = page.getByTestId('character-option');
              await options.first().waitFor({ state: 'attached' });
              labels = await options.allTextContents();
              break;
            } catch (error) {
              // The dev server can still finish a client navigation after
              // networkidle, destroying the execution context mid-read.
              if (attempt >= 2 || !String(error).includes('Execution context was destroyed')) {
                throw error;
              }
            }
          }
          expect(labels[0]).toContain(TWIN_NAME);
          expect(labels[0]).toContain(GUID_TWIN_A.slice(0, 8));
          expect(labels[1]).toContain(TWIN_NAME);
          expect(labels[1]).toContain(GUID_TWIN_B.slice(0, 8));
          await page.getByTestId('character-select').selectOption(GUID_TWIN_B);
          // waitForURL alone resolves before the POST finishes: the URL is
          // already /dashboard/bank. Wait for the server-rendered new scope.
          await expect
            .poll(async () => page.getByTestId('character-scope').getAttribute('data-guid'), {
              timeout: 15_000,
            })
            .toBe(GUID_TWIN_B);
        } else {
          await seedCookies(guid);
        }

        for (const [endpoint, path] of pages) {
          backend.requests.length = 0;
          await gotoStable(path);
          await page.getByRole('heading').first().waitFor({ state: 'visible' });
          const scope = page.getByTestId('character-scope');
          await expect.poll(async () => scope.getAttribute('data-guid')).toBe(guid);
          expect(await scope.textContent()).toContain(TWIN_NAME);
          // innerText excludes the SvelteKit hydration script, which legitimately
          // contains both characters' /me data.
          const body = await page.locator('body').innerText();
          expect(body).toContain(
            expected === TWIN_CANARY_A ? markers[endpoint][0] : markers[endpoint][1],
          );
          expect(body).not.toContain(
            expected === TWIN_CANARY_A ? markers[endpoint][1] : markers[endpoint][0],
          );
          const calls = callsFor(endpoint);
          expect(calls.length, endpoint).toBeGreaterThan(0);
          expect(
            calls.every(
              (request) => new URLSearchParams(request.query).get('character_guid') === guid,
            ),
            endpoint,
          ).toBe(true);
        }
      }
    } finally {
      for (const endpoint of ['bank', 'deliveries', 'jobs', 'gov', 'summary'] as const) {
        delete responses[endpoint];
      }
      delete backendOptions.meBody;
    }
  });
});
