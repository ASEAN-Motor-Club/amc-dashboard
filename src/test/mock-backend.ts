/**
 * In-process mock of the parts of amc-backend that this app calls, plus the
 * Playwright route helper that stands in for Discord's authorize endpoint.
 * Integration tests point SSR's PUBLIC_API_BASE at this server; browser
 * `page.route` handles the one external redirect the browser follows.
 */

import { createServer, type Server } from 'node:http';
import type { Page } from 'playwright';
import {
  CHAT_PAYLOAD,
  DASHBOARD_PAYLOADS,
  DISCORD_CONFIG,
  ME_PAYLOAD,
  PRESENCE_PAYLOAD,
  SYNTHETIC_DISCORD_ID,
  makeBackendJwt,
  seriesPayload,
} from './fixtures/dashboard';
import type { BankResponse, LedgerItem, LedgerResponse, MeResponse } from '../lib/types';

export type DashboardEndpoint =
  keyof typeof DASHBOARD_PAYLOADS | 'bank/ledger' | 'series' | 'bank/withdraw';

/** Mutated by withdrawal tests between navigations. */
export interface WithdrawalOverride {
  status?: number;
  code?: string;
  body?: unknown;
}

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
  /** Parsed JSON body for POST/PUT calls. */
  body?: unknown;
  /** Idempotency-Key header sent with a mutation. */
  idempotencyKey?: string | null;
}

export interface MockBackendOptions {
  /** Non-200 status for POST /auth/discord/token. */
  tokenStatus?: number;
  /** Non-200 status for POST /auth/discord/link. */
  linkStatus?: number;
  /** Non-200 status for GET /auth/steam/callback. */
  steamCallbackStatus?: number;
  /** Override GET /dashboard/player payload. */
  playerAccount?: Record<string, unknown>;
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
  /** Mutable override for POST /dashboard/bank/withdraw. */
  withdraw?: WithdrawalOverride;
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
      const rawBody = Buffer.concat(body).toString('utf8');
      let parsedBody: unknown = rawBody || undefined;
      if (rawBody) {
        try {
          parsedBody = JSON.parse(rawBody);
        } catch {
          // keep the raw string
        }
      }
      requests.push({
        method: req.method ?? '',
        path: url.pathname,
        query: url.search,
        authorization: req.headers.authorization ?? null,
        body: parsedBody,
        idempotencyKey:
          typeof req.headers['idempotency-key'] === 'string'
            ? req.headers['idempotency-key']
            : null,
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

      if (req.method === 'POST' && url.pathname === '/api/auth/discord/link') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        if (options.linkStatus && options.linkStatus !== 200) {
          return json(options.linkStatus, {
            error: options.linkStatus === 409 ? 'discord_already_linked' : 'discord_link_failed',
          });
        }
        return json(200, {
          session_token: makeBackendJwt({ member: true }),
          steam_id: 765611980000001,
          discord_user: {
            id: SYNTHETIC_DISCORD_ID,
            username: 'synthetic_member',
            global_name: ME_PAYLOAD.discord_name,
            avatar: null,
          },
          player: {
            unique_id: 765611980000001,
            discord_name: ME_PAYLOAD.discord_name,
            display_name: ME_PAYLOAD.discord_name,
            verified: true,
          },
        });
      }

      if (req.method === 'GET' && url.pathname === '/api/auth/steam/login') {
        const state = url.searchParams.get('state') ?? '';
        const redirect = new URL('https://steamcommunity.com/openid/login');
        redirect.searchParams.set('openid.mode', 'checkid_setup');
        redirect.searchParams.set(
          'openid.return_to',
          `https://dashboard.aseanmotorclub.com/auth/steam/callback${state ? `?state=${state}` : ''}`,
        );
        return json(200, { redirect_url: redirect.toString() });
      }

      if (req.method === 'GET' && url.pathname === '/api/auth/steam/callback') {
        if (options.steamCallbackStatus && options.steamCallbackStatus !== 200) {
          return json(options.steamCallbackStatus, { error: 'steam_validation_failed' });
        }
        return json(200, {
          session_token: makeBackendJwt({ member: true }),
          steam_id: 765611980000001,
          player: {
            unique_id: 765611980000001,
            discord_name: null,
            display_name: 'Steam Driver',
            verified: false,
          },
        });
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/player') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        return json(
          200,
          options.playerAccount ?? {
            player_id: 765611980000001,
            language: 'en-gb',
            language_label: 'English',
            available_languages: [
              { code: 'en-gb', label: 'English' },
              { code: 'id', label: 'Bahasa Indonesia' },
              { code: 'zh-hans', label: '简体中文' },
            ],
            discord_user_id: null,
            discord_name: null,
            verified: false,
            member: true,
            social_score: 10,
            login_streak: 3,
            job_streak: 1,
            longest_job_streak: 2,
            forced_name: null,
            characters: [],
            capabilities: {
              admin: false,
              police_on_duty: false,
              gov_employee: false,
              event_staff: false,
            },
          },
        );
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

      if (
        url.pathname === '/api/dashboard/settings' ||
        url.pathname === '/api/dashboard/settings/language'
      ) {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        if (req.method === 'GET') {
          return json(200, { language: 'en-gb', label: 'English' });
        }
        if (req.method === 'PATCH') {
          const language = (parsedBody as { language?: string } | undefined)?.language ?? 'en-gb';
          const label =
            language === 'id'
              ? 'Bahasa Indonesia'
              : language === 'zh-hans'
                ? '简体中文'
                : 'English';
          return json(200, { language, label });
        }
      }

      if (req.method === 'POST' && url.pathname === '/api/dashboard/chat/preview') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        const bodyObj = (parsedBody as { text?: string; language?: string } | undefined) ?? {};
        const text = bodyObj.text ?? '';
        const language = bodyObj.language ?? 'en';
        if (language === 'off') {
          return json(200, {
            text,
            translated_text: text,
            target: 'off',
            translated: false,
          });
        }
        const translatedText =
          language === 'id'
            ? 'Halo semua, ada kerjaan?'
            : language === 'ja'
              ? 'こんにちは、仕事はありますか？'
              : 'Hello there, is there a job?';
        return json(200, {
          text,
          translated_text: translatedText,
          target: language,
          translated: true,
        });
      }

      if (req.method === 'POST' && url.pathname === '/api/dashboard/chat') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        if (!req.headers['idempotency-key']) {
          return json(400, { error: 'invalid_client_id' });
        }
        const bodyObj =
          (parsedBody as { text?: string; target_language?: string } | undefined) ?? {};
        const text = bodyObj.text ?? '';
        const targetLanguage = bodyObj.target_language ?? 'en';
        const isOff = targetLanguage === 'off';
        const translatedText = isOff
          ? null
          : targetLanguage === 'id'
            ? 'Halo semua, ada kerjaan?'
            : 'Hello there, is there a job?';
        return json(200, {
          message: {
            id: 5001,
            timestamp: '2026-12-05T10:00:00Z',
            character_name: 'TestDriver',
            text,
            translated_text: translatedText,
            detected_language: 'id',
          },
          delivered_as: 'player',
          translated: !isOff,
          latency_ms: 12,
          roster_stale: false,
        });
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/chat') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        const override = options.dashboardResponses?.chat;
        if (override?.status && override.status !== 200) {
          return json(override.status, override.body ?? { error: override.error ?? 'forbidden' });
        }
        if (override?.body) return json(200, override.body);
        const target = url.searchParams.get('target') ?? 'en';
        if (target === 'off') {
          return json(200, {
            target_language: 'off',
            messages: CHAT_PAYLOAD.messages.map((msg) => ({ ...msg, translated_text: null })),
          });
        }
        if (target === 'id') {
          return json(200, {
            target_language: 'id',
            messages: CHAT_PAYLOAD.messages.map((msg) =>
              msg.detected_language === 'id'
                ? { ...msg, translated_text: null }
                : { ...msg, translated_text: 'Ketemu di depo lima menit lagi.' },
            ),
          });
        }
        if (target !== 'en') {
          const cachedOnly = url.searchParams.get('cached_only') === 'true';
          if (cachedOnly && target === 'ko') {
            return json(200, {
              target_language: target,
              has_pending_translations: true,
              messages: CHAT_PAYLOAD.messages.map((msg) => ({
                ...msg,
                translated_text: null,
              })),
            });
          }
          return json(200, {
            target_language: target,
            has_pending_translations: false,
            messages: CHAT_PAYLOAD.messages.map((msg) => ({
              ...msg,
              translated_text: `[${target}] ${msg.text}`,
            })),
          });
        }
        return json(200, CHAT_PAYLOAD);
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/presence') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        return json(200, PRESENCE_PAYLOAD);
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/chat/stream') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        res.writeHead(200, {
          'content-type': 'text/event-stream',
          'cache-control': 'no-cache, no-transform',
          connection: 'keep-alive',
        });
        res.write(`: connected target=${url.searchParams.get('target') ?? 'default'}\n\n`);
        req.on('close', () => {
          res.end();
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/dashboard/bank/withdraw') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        if (!req.headers['idempotency-key']) {
          return json(400, { error: 'missing_idempotency_key' });
        }
        if (options.withdraw?.status && options.withdraw.status !== 200) {
          return json(
            options.withdraw.status,
            options.withdraw.body ?? {
              error: options.withdraw.code ?? 'withdrawal_failed',
            },
          );
        }
        const amount = (parsedBody as { amount?: number } | undefined)?.amount ?? 0;
        return json(
          200,
          options.withdraw?.body ?? {
            amount,
            balance_after: 125_000 - amount,
            journal_id: 7788,
            status: 'ok',
          },
        );
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/bank/ledger') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        const explicit = options.dashboardResponses?.['bank/ledger'];
        if (explicit?.status && explicit.status !== 200) {
          return json(explicit.status, explicit.body ?? { error: explicit.error ?? 'forbidden' });
        }
        const guid = url.searchParams.get('character_guid');
        const bankOverride = options.dashboardResponses?.bank;
        const bank = ((guid && bankOverride?.byGuid?.[guid]) ??
          bankOverride?.body ??
          DASHBOARD_PAYLOADS.bank) as BankResponse;
        const direction = url.searchParams.get('direction') ?? 'all';
        let items: LedgerItem[] = (bank?.ledger ?? []).map((entry, index) => ({
          id: 1000 - index,
          journal_id: 9000 - index,
          date: entry.date,
          created_at: `${entry.date}T00:00:00Z`,
          description: entry.description,
          debit: String(entry.amount < 0 ? -entry.amount : 0),
          credit: String(entry.amount > 0 ? entry.amount : 0),
          amount: entry.amount,
          account_name: entry.amount < 0 ? 'Loan' : 'Bank',
        }));
        if (direction === 'debit') items = items.filter((entry) => Number(entry.debit) > 0);
        if (direction === 'credit') items = items.filter((entry) => Number(entry.credit) > 0);
        const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
        const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 50));
        const total = items.length;
        const body: LedgerResponse = {
          character_id: 1001,
          character_name: bank?.character_name ?? null,
          character_guid: bank?.character_guid ?? null,
          items: items.slice((page - 1) * limit, page * limit),
          page,
          limit,
          total,
          has_more: page * limit < total,
        };
        return json(200, explicit?.body ?? body);
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/series') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        const override = options.dashboardResponses?.series;
        if (override?.status && override.status !== 200) {
          return json(override.status, override.body ?? { error: override.error ?? 'forbidden' });
        }
        if (override?.body) return json(200, override.body);
        const metric = url.searchParams.get('metric') ?? 'bank_balance';
        const days = Number(url.searchParams.get('days')) || 30;
        return json(200, seriesPayload(metric, days));
      }

      if (req.method === 'GET' && url.pathname === '/api/dashboard/stream') {
        if (!req.headers.authorization?.startsWith('Bearer ')) {
          return json(401, { detail: 'missing credentials' });
        }
        res.writeHead(200, {
          'content-type': 'text/event-stream',
          'cache-control': 'no-cache, no-transform',
          connection: 'keep-alive',
        });
        res.write(
          `id: 1\nevent: snapshot\ndata: ${JSON.stringify({
            active_rescue_count: 0,
            active_event_count: 0,
            character_name: null,
            character_guid: url.searchParams.get('character_guid'),
            timestamp: new Date().toISOString(),
          })}\n\n`,
        );
        req.on('close', () => {
          res.end();
        });
        return;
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
        const payload =
          byGuidBody ??
          override?.body ??
          (DASHBOARD_PAYLOADS as Record<string, unknown>)[endpoint] ??
          undefined;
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
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections?.();
        server.close((err) => (err ? reject(err) : resolve()));
      }),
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

export async function routeDiscordLinkAuthorization(page: Page, appUrl: string): Promise<void> {
  await page.route('**/auth/discord/link**', async (route) => {
    const upstream = await route.fetch({ maxRedirects: 0 });
    const location = upstream.headers()['location'] ?? '';
    if (!location || !location.startsWith('https://discord.com/')) {
      await route.fulfill({ status: 404, body: 'missing discord link redirect' });
      return;
    }
    const state = new URL(location).searchParams.get('state') ?? '';
    const callback = new URL('/auth/callback', appUrl);
    callback.searchParams.set('code', 'synthetic-link-code');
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

export async function routeSteamAuthorization(page: Page, appUrl: string): Promise<void> {
  await page.route('**/auth/steam/login**', async (route) => {
    const upstream = await route.fetch({ maxRedirects: 0 });
    const location = upstream.headers()['location'] ?? '';
    if (!location) {
      await route.fulfill({ status: 404, body: 'client-side navigation to /auth/steam/login' });
      return;
    }
    const redirectUrl = new URL(location);
    const returnTo = new URL(redirectUrl.searchParams.get('openid.return_to') ?? '');
    const callback = new URL('/auth/steam/callback', appUrl);
    const state = returnTo.searchParams.get('state') ?? '';
    if (state) callback.searchParams.set('state', state);
    callback.searchParams.set('openid.mode', 'id_res');
    callback.searchParams.set(
      'openid.claimed_id',
      'https://steamcommunity.com/openid/id/76561198012345678',
    );
    callback.searchParams.set(
      'openid.identity',
      'https://steamcommunity.com/openid/id/76561198012345678',
    );
    callback.searchParams.set('openid.op_endpoint', 'https://steamcommunity.com/openid/login');
    callback.searchParams.set('openid.return_to', returnTo.toString());

    const headers: Record<string, string> = { location: callback.toString() };
    const setCookies = upstream
      .headersArray()
      .filter((header) => header.name.toLowerCase() === 'set-cookie')
      .map((header) => header.value);
    if (setCookies.length) headers['set-cookie'] = setCookies.join(', ');
    await route.fulfill({ status: 302, headers });
  });
}
