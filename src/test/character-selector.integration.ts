/**
 * Browser coverage for the character-selection action. SSR calls an in-process
 * mock backend; the browser only sees signed cookies and rendered pages.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BANK_PAYLOAD,
  GUID_ALT,
  GUID_DRIVER,
  GUID_OTHER,
  ME_PAYLOAD,
  OTHER_CHARACTER_CANARY,
} from './fixtures/dashboard';
import { startMockBackend, type MockBackend } from './mock-backend';
import {
  TEST_SECRET,
  signedCharacter,
  signedLegacyCharacter,
  signedSession,
} from './session-fixture';
import { CHARACTER_COOKIE, CHARACTER_COOKIE_V2, verifyCharacter } from '../lib/server/session';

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

async function cookieValue(name: string): Promise<string | undefined> {
  const cookies = await page.context().cookies();
  return cookies.find((cookie) => cookie.name === name)?.value;
}

async function seedCookies(...pairs: { name: string; value: string }[]): Promise<void> {
  await page.context().clearCookies();
  await page.context().addCookies(
    pairs.map((pair) => ({
      name: pair.name,
      value: pair.value,
      url: appUrl,
      httpOnly: true,
      sameSite: 'Lax' as const,
    })),
  );
}

beforeAll(async () => {
  backend = await startMockBackend({
    dashboardResponses: {
      bank: {
        body: {
          ...BANK_PAYLOAD,
          character_guid: GUID_ALT,
          character_name: 'SecondAlt',
          balance: 777_777,
          ledger: [{ date: '2026-11-28', description: OTHER_CHARACTER_CANARY, amount: 900 }],
        },
      },
    },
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
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await backend?.close();
  app?.kill('SIGTERM');
});

describe('character selection (browser)', () => {
  it('CH-UI-02 switching character persists the GUID and reloads the current page', async () => {
    await seedCookies(signedSession(), signedCharacter(GUID_DRIVER));

    await page.goto(`${appUrl}/dashboard/bank`, { waitUntil: 'networkidle' });
    await page.getByTestId('active-character').waitFor({ state: 'visible' });
    expect(await page.getByTestId('active-character').textContent()).toContain('TestDriver');
    expect(ME_PAYLOAD.characters).toHaveLength(2);

    await page.getByTestId('character-select').selectOption(GUID_ALT);
    await page.waitForURL(`${appUrl}/dashboard/bank`, { timeout: 15_000 });
    await expect
      .poll(async () => (await page.getByTestId('active-character').textContent()) ?? '')
      .toContain('SecondAlt');

    expect(verifyCharacter(await cookieValue(CHARACTER_COOKIE_V2), TEST_SECRET)).toBe(GUID_ALT);
    const body = (await page.locator('body').textContent()) ?? '';
    expect(body).toContain('777,777');
    expect(body).toContain(OTHER_CHARACTER_CANARY);
  });

  it('CH-ID-02 a legacy numeric-id cookie is migrated once to a signed GUID cookie', async () => {
    await seedCookies(signedSession(), signedLegacyCharacter(1002));

    await page.goto(`${appUrl}/dashboard/bank`, { waitUntil: 'networkidle' });
    await expect
      .poll(async () => (await page.getByTestId('active-character').textContent()) ?? '')
      .toContain('SecondAlt');

    const cookies = await page.context().cookies();
    const v2 = cookies.find((cookie) => cookie.name === CHARACTER_COOKIE_V2);
    expect(v2).toBeDefined();
    expect(verifyCharacter(v2?.value, TEST_SECRET)).toBe(GUID_ALT);
    expect(cookies.find((cookie) => cookie.name === CHARACTER_COOKIE)).toBeUndefined();

    const firstWrite = v2?.value;
    await page.reload({ waitUntil: 'networkidle' });
    expect(
      (await page.context().cookies()).find((cookie) => cookie.name === CHARACTER_COOKIE_V2)?.value,
    ).toBe(firstWrite);
    expect(await page.getByTestId('active-character').textContent()).toContain('SecondAlt');
  });

  it('CH-ID-02 a forged but well-formed GUID is rejected without changing the cookie', async () => {
    await seedCookies(signedSession(), signedCharacter(GUID_ALT));
    await page.goto(`${appUrl}/dashboard/bank`, { waitUntil: 'networkidle' });
    const before = await cookieValue(CHARACTER_COOKIE_V2);
    expect(verifyCharacter(before, TEST_SECRET)).toBe(GUID_ALT);
    backend.requests.length = 0;

    const result = await page.evaluate(async (guid) => {
      const form = new FormData();
      form.set('character_guid', guid);
      form.set('next', '/dashboard/bank');
      const response = await fetch('/dashboard', {
        method: 'POST',
        body: form,
        headers: { Accept: 'application/json' },
      });
      return (await response.json()) as { type: string; status: number; data: unknown };
    }, GUID_OTHER);
    // SvelteKit wraps action failures in a 200 JSON envelope for fetch clients.
    expect(result.type).toBe('failure');
    expect(result.status).toBe(400);
    expect(JSON.stringify(result.data)).toContain('invalid_character');
    expect(await cookieValue(CHARACTER_COOKIE_V2)).toBe(before);
    expect(backend.requests.some((request) => request.query.includes(GUID_OTHER))).toBe(false);
  });
});
