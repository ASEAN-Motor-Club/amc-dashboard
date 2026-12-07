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
import { formatAmount } from '$lib/format';
import {
  BANK_PAYLOAD,
  CHAT_EMPTY_PAYLOAD,
  COMMANDS_PAYLOAD,
  DELIVERIES_PAYLOAD,
  GUID_DRIVER,
  GOV_PAYLOAD,
  JOBS_PAYLOAD,
  OTHER_PLAYER_CANARY,
  STREAK_PAYLOAD,
} from './fixtures/dashboard';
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
  const denied = ['player_id', 'discord_id', 'playerId', 'discordId'];
  // Commands is the one endpoint that stays server-wide; the five
  // per-character endpoints now carry the signed selection explicitly.
  if (endpoint === 'commands') denied.push('character_guid');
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

describe('legacy dashboard URLs', () => {
  it('redirect /dashboard and /dashboard/<section> to the root-relative paths', async () => {
    const root = await fetch(`${appUrl}/dashboard`, { redirect: 'manual' });
    expect(root.status).toBe(301);
    expect(root.headers.get('location')).toBe('/');

    const bank = await fetch(`${appUrl}/dashboard/bank?days=7`, { redirect: 'manual' });
    expect(bank.status).toBe(301);
    expect(bank.headers.get('location')).toBe('/bank?days=7');
  });

  it('rejects protocol-relative and backslash injection in legacy paths', async () => {
    for (const path of [
      '/dashboard/%2F%2Fevil.example',
      '/dashboard//evil.example',
      '/dashboard/%5Cevil.example',
      '/dashboard/%2F%5Cevil.example',
    ]) {
      const response = await fetch(`${appUrl}${path}`, { redirect: 'manual' });
      expect(response.status, path).toBe(301);
      expect(response.headers.get('location'), path).toBe('/');
    }
  });
});

describe('bank page (browser)', () => {
  it("BANK-W-01 shows only this player's balance and ledger rows", async () => {
    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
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

describe('remaining dashboard pages (browser)', () => {
  it('DEL-W-01 renders one delivery row per payload row and preserves the range and series', async () => {
    await page.goto(`${appUrl}/deliveries?days=7&series=90`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Deliveries' }).waitFor({ state: 'visible' });
    expect(await page.getByTestId('delivery-row').count()).toBe(
      DELIVERIES_PAYLOAD.deliveries.length,
    );
    expect(await page.getByTestId('delivery-total-count').textContent()).toContain(
      String(DELIVERIES_PAYLOAD.totals.count),
    );
    const seven = page.getByTestId('range-link').filter({ hasText: '7 days' });
    expect(await seven.getAttribute('aria-current')).toBe('page');
    expect(await seven.getAttribute('href')).toBe('/deliveries?days=7&series=90');
    await noCanary();
    assertScopedCall('deliveries');
  });

  it('JOB-W-01 and JOB-W-03 render progress and a no-history state', async () => {
    await page.goto(`${appUrl}/jobs`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Jobs', exact: true }).waitFor({ state: 'visible' });
    expect(await page.getByTestId('active-job').count()).toBe(JOBS_PAYLOAD.active.length);
    expect(await page.getByTestId('history-row').count()).toBe(JOBS_PAYLOAD.history.length);
    const bar = page.getByTestId('job-progress').first();
    expect(await bar.getAttribute('style')).toContain('40%');
    await noCanary();
    assertScopedCall('jobs');

    responses.jobs = {
      status: 200,
      body: {
        ...JOBS_PAYLOAD,
        character_guid: GUID_DRIVER,
        active: [],
        history: [],
      },
    };
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByTestId('history-empty').waitFor({ state: 'visible' });
    delete responses.jobs;
  });

  it('GOV-W-01 and GOV-W-02 render the chart and the inactive explanation', async () => {
    await page.goto(`${appUrl}/gov`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('gov-bar').first().waitFor({ state: 'visible' });
    expect(await page.getByTestId('gov-bar').count()).toBe(GOV_PAYLOAD.monthly.length);
    expect(await page.getByTestId('gov-month-row').count()).toBe(GOV_PAYLOAD.monthly.length);
    assertScopedCall('gov');

    responses.gov = { status: 200, body: { ...GOV_PAYLOAD, is_employee: false, until: null } };
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByTestId('gov-inactive').waitFor({ state: 'visible' });
    expect(await page.getByTestId('fetch-error').count()).toBe(0);
    delete responses.gov;
  });

  it('OVW-W-01 the overview renders the streak, headline stats and a slice of each feature', async () => {
    await page.goto(`${appUrl}`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('home-stats').waitFor({ state: 'visible' });

    // Streak is on the home page and is account-wide.
    expect(await page.getByTestId('streak-current').textContent()).toContain(
      String(STREAK_PAYLOAD.current_streak),
    );
    expect(await page.getByTestId('streak-tag').textContent()).toContain(STREAK_PAYLOAD.name_tag!);

    // Headline numbers come from the endpoint that owns them.
    expect(await page.getByTestId('home-stat-balance').textContent()).toContain(
      formatAmount(BANK_PAYLOAD.balance),
    );
    expect(await page.getByTestId('home-stat-earned').textContent()).toContain(
      formatAmount(DELIVERIES_PAYLOAD.totals.payment + DELIVERIES_PAYLOAD.totals.subsidy),
    );
    expect(await page.getByTestId('home-stat-jobs').textContent()).toContain(
      String(JOBS_PAYLOAD.active.length),
    );

    // One slice of the feature pages, never the whole history.
    expect(await page.getByTestId('home-delivery-row').count()).toBe(
      DELIVERIES_PAYLOAD.deliveries.length,
    );
    expect(await page.getByTestId('home-job').count()).toBe(
      Math.min(3, JOBS_PAYLOAD.active.length),
    );
    expect(await page.getByTestId('home-balance').textContent()).toContain(
      formatAmount(BANK_PAYLOAD.balance),
    );

    for (const href of ['/streak', '/bank', '/deliveries', '/jobs', '/gov', '/commands']) {
      expect(await page.locator(`a[href="${href}"]`).count()).toBeGreaterThan(0);
    }

    for (const endpoint of ['summary', 'bank', 'deliveries', 'jobs'] as const) {
      assertScopedCall(endpoint);
    }
    assertScopedCall('streak');
    await noCanary();
  });

  it('OVW-W-02 a failed section degrades alone: the streak still renders', async () => {
    responses.bank = { status: 500 };
    await page.goto(`${appUrl}`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('home-stats').waitFor({ state: 'visible' });
    await page.getByTestId('fetch-error').first().waitFor({ state: 'visible' });
    // The streak card and the delivery slice are unaffected.
    expect(await page.getByTestId('streak-current').isVisible()).toBe(true);
    expect(await page.getByTestId('home-delivery-row').count()).toBe(
      DELIVERIES_PAYLOAD.deliveries.length,
    );
    // The balance tile falls back to a dash instead of a fake zero.
    expect(await page.getByTestId('home-stat-balance').textContent()).toContain('—');
    delete responses.bank;
  });

  it('CMD-W-01 row count equals the payload and web badges mark panel commands', async () => {
    // Wait for hydration before driving the reactive deprecated filter.
    await page.goto(`${appUrl}/commands`, { waitUntil: 'networkidle' });
    await page.getByTestId('command-row').first().waitFor({ state: 'visible' });
    expect(await page.getByTestId('command-row').count()).toBe(3);
    expect(await page.getByTestId('web-badge').count()).toBe(2);
    // CH-CMD-01: production webPanel values carry /dashboard; the component
    // strips it without producing /dashboard/dashboard anywhere.
    expect(await page.locator('a[href^="/dashboard"]').count()).toBe(0);
    const badgeHrefs = await page
      .getByTestId('web-badge')
      .evaluateAll((badges: Element[]) => badges.map((badge) => badge.getAttribute('href')));
    expect(badgeHrefs).toEqual(
      COMMANDS_PAYLOAD.commands
        .filter((command) => command.webPanel)
        .map((command) => command.webPanel!.replace(/^\/dashboard/, '')),
    );
    await page.getByTestId('deprecated-filter').check();
    expect(await page.getByTestId('command-row').count()).toBe(COMMANDS_PAYLOAD.commands.length);
    await page.getByTestId('command-search').fill('balance');
    expect(await page.getByTestId('command-row').count()).toBe(1);
    expect(await page.getByTestId('command-row').first().textContent()).toContain('/bank');
    await page.getByTestId('command-search').fill('');
    await noCanary();
    assertScopedCall('commands');
  });
});

describe('app shell accessibility and route states', () => {
  it('A11Y-NAV-01 marks only the active section with aria-current=page', async () => {
    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
    const nav = page.getByTestId('dashboard-nav');
    await nav.waitFor({ state: 'visible' });

    expect(await nav.getByRole('link', { name: 'Bank' }).getAttribute('aria-current')).toBe('page');
    expect(
      await nav.getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current'),
    ).toBeNull();
    expect(await nav.getByRole('link', { name: 'Deliveries' }).getAttribute('aria-current')).toBe(
      null,
    );
  });

  it('A11Y-SKIP-01 the skip link is the first tab stop and moves focus to main', async () => {
    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Tab');

    const first = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element) return null;
      const style = getComputedStyle(element);
      return {
        text: element.textContent?.trim() ?? '',
        href: element.getAttribute('href'),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    });
    expect(first?.text).toBe('Skip to content');
    expect(first?.href).toBe('#main-content');
    expect(first?.outlineStyle).not.toBe('none');
    expect(first?.outlineWidth).not.toBe('0px');

    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('main-content');
  });

  it('ERR-01 an unknown route returns a real 404 instead of a 200 placeholder', async () => {
    const response = await page.goto(`${appUrl}/this-route-does-not-exist`, {
      waitUntil: 'domcontentloaded',
    });
    expect(response?.status()).toBe(404);
    expect(await page.getByRole('heading', { level: 1 }).textContent()).toContain('Page not found');
    expect(await page.getByText('Coming soon').count()).toBe(0);
  });

  it('ERR-02 a failed series fetch shows a partial error and leaves no silent chart', async () => {
    responses.series = { status: 500 };
    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
    // The page's primary data still renders.
    await page.getByTestId('bank-balance').waitFor({ state: 'visible' });
    const error = page.getByTestId('fetch-error');
    await error.waitFor({ state: 'visible' });
    expect(await error.textContent()).toContain('balance series');
    expect(await page.getByTestId('bank-balance-sparkline').count()).toBe(0);
    delete responses.series;
  });

  it('ERR-03 an empty ledger renders an empty state, not a broken table', async () => {
    responses.bank = { status: 200, body: { ...BANK_PAYLOAD, ledger: [] } };
    await page.goto(`${appUrl}/bank`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('ledger-empty').waitFor({ state: 'visible' });
    expect(await page.getByTestId('ledger-row').count()).toBe(0);
    delete responses.bank;
  });
});

describe('login streak page (browser)', () => {
  it('STREAK-W-01 renders the account-wide streak with no character scope', async () => {
    await page.goto(`${appUrl}/streak`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Login streak', exact: true }).waitFor({
      state: 'visible',
    });

    expect(await page.getByTestId('streak-current').textContent()).toContain(
      String(STREAK_PAYLOAD.current_streak),
    );
    expect(await page.getByTestId('streak-tag').textContent()).toContain(
      STREAK_PAYLOAD.name_tag as string,
    );
    expect(await page.getByTestId('streak-next-shield').textContent()).toContain(
      `${STREAK_PAYLOAD.shield_every_days - STREAK_PAYLOAD.next_shield_in} of ${STREAK_PAYLOAD.shield_every_days}`,
    );
    await noCanary();

    // The streak belongs to the account: the request must never carry a
    // character selection, so switching characters cannot change it.
    const calls = backend.requests.filter((request) => request.path === '/api/dashboard/streak');
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((call) => call.authorization?.startsWith('Bearer '))).toBe(true);
    expect(calls.some((call) => new URLSearchParams(call.query).has('character_guid'))).toBe(false);
  });

  it('STREAK-I-04 renders the typed membership error instead of raw codes', async () => {
    responses.streak = { status: 403, error: 'not_member' };
    await page.goto(`${appUrl}/streak`, { waitUntil: 'domcontentloaded' });
    const error = page.getByTestId('fetch-error');
    await error.waitFor({ state: 'visible' });
    expect(await error.textContent()).toContain('club membership');
    expect(await error.textContent()).not.toContain('not_member');
    delete responses.streak;
  });
});

describe('live chat page (browser)', () => {
  it('CHAT-W-01 renders recent messages with the translation first and the original behind a toggle', async () => {
    // Wait for hydration: the toggle is a client-only handler.
    await page.goto(`${appUrl}/chat`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Chat', exact: true }).waitFor({ state: 'visible' });
    const log = page.getByTestId('chat-log');
    await log.waitFor({ state: 'visible' });

    expect(await page.getByTestId('chat-message').count()).toBe(2);
    const text = await log.textContent();
    expect(text).toContain('Hi everyone, is there a job to the Harbour?');
    // The translation is labelled for screen readers, not just visually implied.
    expect(text).toContain('Translation:');
    // The source text stays behind a per-row "Show original" toggle.
    expect(text).not.toContain('Halo semua, ada job ke Pelabuhan?');
    await page.getByTestId('chat-original-toggle').first().click();
    await page.getByText('Halo semua, ada job ke Pelabuhan?').waitFor({ state: 'visible' });
    expect(await log.textContent()).toContain('Halo semua, ada job ke Pelabuhan?');
    // Untranslated messages render the original only.
    expect(text).toContain('Meeting at the depot in five minutes.');
    // The feed is a polite live region, not a static list.
    expect(await log.getAttribute('role')).toBe('log');
    expect(await log.getAttribute('aria-live')).toBe('polite');
  });

  it('CHAT-W-04 the composer previews, sends with an idempotency key, and echoes once', async () => {
    await page.goto(`${appUrl}/chat`, { waitUntil: 'networkidle' });
    const presenceStrip = page.getByTestId('chat-composer-presence');
    await presenceStrip.waitFor({ state: 'visible' });
    expect(await presenceStrip.textContent()).toContain('TestDriver');
    expect(await presenceStrip.textContent()).toContain('In game — character chat');

    const input = page.getByTestId('chat-input');
    await input.fill('Halo semua');
    // Debounced preview reaches the action and names what will be sent.
    await expect
      .poll(() => page.getByTestId('chat-sends-as').textContent(), { timeout: 5000 })
      .toContain('Sends as (EN):');

    await page.getByTestId('chat-send').click();
    await page.getByTestId('chat-own').waitFor({ state: 'visible' });

    // The optimistic echo was reconciled with the send response, not duplicated.
    const sentRows = page.getByTestId('chat-message').filter({ hasText: 'Halo semua' });
    expect(await sentRows.count()).toBe(1);
    expect(await page.getByTestId('chat-sent-as').textContent()).toContain(
      'Hello there, is there a job?',
    );
    expect(await input.inputValue()).toBe('');

    const calls = backend.requests.filter(
      (request) => request.method === 'POST' && request.path === '/api/dashboard/chat',
    );
    expect(calls).toHaveLength(1);
    expect(calls[0].idempotencyKey).toBeTruthy();
    expect((calls[0].body as { client_id?: string }).client_id).toBe(calls[0].idempotencyKey);
    expect((calls[0].body as { idempotency_key?: string }).idempotency_key).toBe(
      calls[0].idempotencyKey,
    );
    expect((calls[0].body as { target_language?: string }).target_language).toBe('en');
  });

  it('CHAT-W-05 the language selector PATCHes and reloads the history', async () => {
    await page.goto(`${appUrl}/chat`, { waitUntil: 'networkidle' });
    const chatLoads = () =>
      backend.requests.filter(
        (request) => request.method === 'GET' && request.path === '/api/dashboard/chat',
      ).length;
    const before = chatLoads();

    await page.getByTestId('chat-language').selectOption('id');
    await expect
      .poll(() =>
        backend.requests.some(
          (request) =>
            request.method === 'PATCH' &&
            request.path === '/api/dashboard/settings/language' &&
            (request.body as { language?: string }).language === 'id',
        ),
      )
      .toBe(true);
    // A successful save reloads the feed so it re-renders in the new language.
    await expect.poll(chatLoads).toBeGreaterThan(before);
    expect(await page.getByTestId('chat-language').inputValue()).toBe('id');
  });

  it('CHAT-W-06 extended read languages (ja/off) skip PATCH settings, forward ?target=, and persist across reload', async () => {
    await page.goto(`${appUrl}/chat`, { waitUntil: 'networkidle' });
    const patchCountBefore = backend.requests.filter(
      (request) =>
        request.method === 'PATCH' && request.path === '/api/dashboard/settings/language',
    ).length;

    await page.getByTestId('chat-language').selectOption('ja');
    await expect
      .poll(() =>
        backend.requests.some(
          (request) =>
            request.method === 'GET' &&
            request.path === '/api/dashboard/chat' &&
            new URLSearchParams(request.query).get('target') === 'ja',
        ),
      )
      .toBe(true);
    await expect
      .poll(() =>
        backend.requests.some(
          (request) =>
            request.method === 'GET' &&
            request.path === '/api/dashboard/chat/stream' &&
            new URLSearchParams(request.query).get('target') === 'ja',
        ),
      )
      .toBe(true);

    const patchCountAfter = backend.requests.filter(
      (request) =>
        request.method === 'PATCH' && request.path === '/api/dashboard/settings/language',
    ).length;
    expect(patchCountAfter).toBe(patchCountBefore);

    // Reloading remembers 'ja' via amc_chat_target cookie on SSR.
    await page.reload({ waitUntil: 'networkidle' });
    expect(await page.getByTestId('chat-language').inputValue()).toBe('ja');

    // Reset back to 'en' so subsequent tests start cleanly.
    await page.getByTestId('chat-language').selectOption('en');
    await expect.poll(() => page.getByTestId('chat-language').inputValue()).toBe('en');
  });

  it('CHAT-W-07 outgoing language selector updates preview, sends target_language, and filters work', async () => {
    await page.goto(`${appUrl}/chat`, { waitUntil: 'networkidle' });

    // Global Show originals toggle reveals source text without clicking row toggles.
    await page.getByTestId('chat-show-originals').click();
    expect(await page.getByTestId('chat-log').textContent()).toContain(
      'Halo semua, ada job ke Pelabuhan?',
    );
    await page.getByTestId('chat-show-originals').click();

    // Filter narrows rows and clears cleanly.
    await page.getByTestId('chat-filter').fill('depot');
    expect(await page.getByTestId('chat-message').count()).toBe(1);
    expect(await page.getByTestId('chat-filter-count').textContent()).toContain('1/2');
    await page.getByTestId('chat-filter-clear').click();
    expect(await page.getByTestId('chat-message').count()).toBe(2);

    // Outgoing language selector updates debounced preview and POST body.
    const outgoingSelect = page.getByTestId('chat-outgoing-language');
    expect(await outgoingSelect.inputValue()).toBe('en');
    const input = page.getByTestId('chat-input');
    await input.fill('Hello everyone');
    await outgoingSelect.selectOption('id');
    await expect
      .poll(() => page.getByTestId('chat-sends-as').textContent(), { timeout: 5000 })
      .toContain('Sends as (ID):');

    await page.getByTestId('chat-send').click();
    await page.getByTestId('chat-own').waitFor({ state: 'visible' });

    const sendCalls = backend.requests.filter(
      (request) => request.method === 'POST' && request.path === '/api/dashboard/chat',
    );
    const latestSend = sendCalls.at(-1);
    expect((latestSend?.body as { target_language?: string }).target_language).toBe('id');

    // Reset outgoing target to 'off' and verify 'Sends as typed' preview.
    await outgoingSelect.selectOption('off');
    await input.fill('Raw text');
    await expect
      .poll(() => page.getByTestId('chat-sends-as').textContent(), { timeout: 5000 })
      .toContain('Sends as typed');
  });

  it('CHAT-W-08 initial SSR uses cached_only and hydrates pending translations in background', async () => {
    await page.goto(`${appUrl}/chat?target=ko`, { waitUntil: 'domcontentloaded' });
    await expect
      .poll(() => page.getByTestId('chat-log').textContent(), { timeout: 5000 })
      .toContain('[ko] Halo semua, ada job ke Pelabuhan?');

    const ssrCachedCalls = backend.requests.filter(
      (request) =>
        request.method === 'GET' &&
        request.path === '/api/dashboard/chat' &&
        new URLSearchParams(request.query).get('target') === 'ko' &&
        new URLSearchParams(request.query).get('cached_only') === 'true',
    );
    const fullHydrateCalls = backend.requests.filter(
      (request) =>
        request.method === 'GET' &&
        request.path === '/api/dashboard/chat' &&
        new URLSearchParams(request.query).get('target') === 'ko' &&
        !new URLSearchParams(request.query).has('cached_only'),
    );
    expect(ssrCachedCalls.length).toBeGreaterThanOrEqual(1);
    expect(fullHydrateCalls.length).toBeGreaterThanOrEqual(1);
  });

  it('CHAT-W-02 an empty feed renders the empty state, not a blank panel', async () => {
    responses.chat = { status: 200, body: CHAT_EMPTY_PAYLOAD };
    await page.goto(`${appUrl}/chat`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('chat-empty').waitFor({ state: 'visible' });
    expect(await page.getByTestId('chat-message').count()).toBe(0);
    delete responses.chat;
  });

  it('CHAT-E-03 a failed chat fetch shows the error state', async () => {
    responses.chat = { status: 500 };
    await page.goto(`${appUrl}/chat`, { waitUntil: 'domcontentloaded' });
    const error = page.getByTestId('fetch-error');
    await error.waitFor({ state: 'visible' });
    expect(await error.textContent()).toContain('live chat');
    delete responses.chat;
  });
});
