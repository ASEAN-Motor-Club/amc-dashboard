import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { settingsEndpoints } from '$lib/api/endpoints/settings';
import { createMeLoader } from '$lib/server/me';
import { GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import { actions as characterActions } from '../../../routes/(app)/character/+page.server';
import { actions as settingsActions } from '../../../routes/(app)/settings/+page.server';
import { load as deliveriesLoad } from '../../../routes/(app)/deliveries/+page.server';

type CharacterRenameEvent = Parameters<typeof characterActions.rename>[0];
type SettingsLanguageEvent = Parameters<typeof settingsActions.language>[0];
type DeliveriesLoadEvent = Parameters<typeof deliveriesLoad>[0];

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };

function makeCookies(): Cookies {
  const cookie = signedCharacter(GUID_DRIVER);
  return {
    get: (name: string) => (name === cookie.name ? cookie.value : undefined),
  } as unknown as Cookies;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('settingsEndpoints', () => {
  it('builds character-scoped and account paths cleanly', () => {
    expect(settingsEndpoints.character(GUID_DRIVER)).toBe(
      `/dashboard/character?character_guid=${encodeURIComponent(GUID_DRIVER)}`,
    );
    expect(settingsEndpoints.characterLocation(GUID_DRIVER)).toBe(
      `/dashboard/character/location?character_guid=${encodeURIComponent(GUID_DRIVER)}`,
    );
    expect(settingsEndpoints.sessions(GUID_DRIVER, 7, 25)).toBe(
      `/dashboard/sessions?days=7&limit=25&character_guid=${encodeURIComponent(GUID_DRIVER)}`,
    );
    expect(settingsEndpoints.deliveriesSummary(GUID_DRIVER, 90)).toBe(
      `/dashboard/deliveries/summary?days=90&character_guid=${encodeURIComponent(GUID_DRIVER)}`,
    );
    expect(settingsEndpoints.rename()).toBe('/dashboard/character/rename');
    expect(settingsEndpoints.language()).toBe('/dashboard/settings/language');
    expect(settingsEndpoints.player()).toBe('/dashboard/player');
  });
});

describe('character rename server action', () => {
  it('rejects empty or parenthesis names client-side before calling backend', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const form = new FormData();
    form.set('name', 'Bad(Name');
    const request = new Request('http://localhost/character?/rename', {
      method: 'POST',
      body: form,
    });

    const result = (await characterActions.rename({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request,
    } as CharacterRenameEvent)) as { status: number; data: Record<string, unknown> };

    expect(result.status).toBe(422);
    expect(result.data.error).toBe('invalid_name');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('forwards rename payload and returns backend result on 200', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/dashboard/me')) {
          return new Response(JSON.stringify(ME_PAYLOAD), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({
            status: 'ok',
            character_guid: GUID_DRIVER,
            old_name: 'Alpha',
            name: 'RoadRunner',
            custom_name: null,
            online: true,
            mod_notified: true,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const form = new FormData();
    form.set('name', 'RoadRunner');
    const request = new Request('http://localhost/character?/rename', {
      method: 'POST',
      body: form,
    });

    const result = (await characterActions.rename({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request,
    } as CharacterRenameEvent)) as { action: string; result: { name: string } };

    expect(result.action).toBe('rename');
    expect(result.result.name).toBe('RoadRunner');
  });

  it('preserves retry_after_s on 429 cooldown', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    vi.stubEnv('SESSION_SECRET', TEST_SECRET);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.endsWith('/dashboard/me')) {
          return new Response(JSON.stringify(ME_PAYLOAD), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ error: 'rename_cooldown', retry_after_s: 120 }), {
          status: 429,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );

    const form = new FormData();
    form.set('name', 'RoadRunner');
    const request = new Request('http://localhost/character?/rename', {
      method: 'POST',
      body: form,
    });

    const result = (await characterActions.rename({
      cookies: makeCookies(),
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request,
    } as CharacterRenameEvent)) as { status: number; data: Record<string, unknown> };

    expect(result.status).toBe(429);
    expect(result.data.error).toBe('rename_cooldown');
    expect(result.data.retry_after_s).toBe(120);
  });
});

describe('settings language server action', () => {
  it('patches /dashboard/settings/language and returns updated label', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    let calledUrl = '';
    let calledMethod = '';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        calledUrl =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        calledMethod = init?.method ?? 'GET';
        return new Response(JSON.stringify({ language: 'id', label: 'Bahasa Indonesia' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );

    const form = new FormData();
    form.set('language', 'id');
    const request = new Request('http://localhost/settings?/language', {
      method: 'POST',
      body: form,
    });

    const result = (await settingsActions.language({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      request,
    } as SettingsLanguageEvent)) as { action: string; languageResult: { language: string } };

    expect(calledUrl).toBe('https://api.test.invalid/api/dashboard/settings/language');
    expect(calledMethod).toBe('PATCH');
    expect(result.action).toBe('language');
    expect(result.languageResult.language).toBe('id');
  });
});

describe('deliveries page server load', () => {
  it('parses tab and fetches deliveries, series, summary, and sessions in parallel', async () => {
    vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
    const requestedPaths: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url = new URL(
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
        );
        requestedPaths.push(url.pathname + url.search);
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );

    const result = (await deliveriesLoad({
      locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
      parent: async () => ({
        selectedCharacter: { guid: GUID_DRIVER, name: 'Alpha' },
      }),
      url: new URL('http://localhost/deliveries?days=7&tab=sessions'),
    } as unknown as DeliveriesLoadEvent)) as { tab: string; days: number };

    expect(result.tab).toBe('sessions');
    expect(result.days).toBe(7);
    expect(requestedPaths).toEqual([
      `/api/dashboard/deliveries?days=7&limit=50&character_guid=${GUID_DRIVER}`,
      `/api/dashboard/series?metric=deliveries&days=30&character_guid=${GUID_DRIVER}`,
      `/api/dashboard/deliveries/summary?days=7&character_guid=${GUID_DRIVER}`,
      `/api/dashboard/sessions?days=7&limit=50&character_guid=${GUID_DRIVER}`,
    ]);
  });
});
