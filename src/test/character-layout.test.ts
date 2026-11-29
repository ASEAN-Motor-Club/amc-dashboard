/**
 * Unit coverage for the layout's character-selection resolution. The load
 * function is called directly with a fake cookie jar and a stubbed /me fetch;
 * no SSR server or real backend is involved.
 */

import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CHARACTER_COOKIE,
  CHARACTER_COOKIE_V2,
  CHARACTER_TTL,
  verifyCharacter,
} from '../lib/server/session';
import type { MeResponse } from '../lib/types';
import { GUID_ALT, GUID_DRIVER, ME_PAYLOAD, ME_PAYLOAD_WITH_NULL_GUID } from './fixtures/dashboard';
import {
  DEFAULT_CLAIMS,
  TEST_SECRET,
  signedCharacter,
  signedLegacyCharacter,
} from './session-fixture';
import { createMeLoader } from '../lib/server/me';
import { load } from '../routes/(app)/+layout.server';

type LoadEvent = Parameters<typeof load>[0];
type LoadResult = {
  selectedCharacter: { guid: string; name: string } | null;
  characters: MeResponse['characters'];
};

class CookieJar {
  readonly values = new Map<string, string>();
  readonly setCalls: { name: string; value: string; options: unknown }[] = [];
  readonly deleteCalls: { name: string; options: unknown }[] = [];

  constructor(seed: Record<string, string> = {}) {
    for (const [name, value] of Object.entries(seed)) this.values.set(name, value);
  }

  get(name: string): string | undefined {
    return this.values.get(name);
  }

  set(name: string, value: string, options: unknown): void {
    this.values.set(name, value);
    this.setCalls.push({ name, value, options });
  }

  delete(name: string, options: unknown): void {
    this.values.delete(name);
    this.deleteCalls.push({ name, options });
  }
}

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };

function stubMe(body: MeResponse): void {
  vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
  vi.stubEnv('SESSION_SECRET', TEST_SECRET);
  const response = new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => response),
  );
}

async function runLoad(jar: CookieJar, body: MeResponse = ME_PAYLOAD): Promise<LoadResult> {
  stubMe(body);
  return (await load({
    cookies: jar as unknown as Cookies,
    locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
    url: new URL('http://localhost/dashboard'),
  } as LoadEvent)) as LoadResult;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('layout character selection (CH-ID-02)', () => {
  it('CH-ID-02 no cookie selects the first GUID character and signs a V2 cookie', async () => {
    const jar = new CookieJar();
    const result = await runLoad(jar);

    expect(result.selectedCharacter).toEqual({ guid: GUID_DRIVER, name: 'TestDriver' });
    expect(result.characters).toEqual(ME_PAYLOAD.characters);
    expect(verifyCharacter(jar.values.get(CHARACTER_COOKIE_V2), TEST_SECRET)).toBe(GUID_DRIVER);
    expect(jar.setCalls).toHaveLength(1);
    expect(jar.setCalls[0]?.name).toBe(CHARACTER_COOKIE_V2);
    expect(jar.setCalls[0]?.options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: CHARACTER_TTL,
    });
    expect(jar.deleteCalls).toHaveLength(0);
  });

  it('CH-ID-02 a valid V2 GUID selects the matching character without rewriting it', async () => {
    const second = signedCharacter(GUID_ALT);
    const jar = new CookieJar({ [second.name]: second.value });
    const result = await runLoad(jar);

    expect(result.selectedCharacter).toEqual({ guid: GUID_ALT, name: 'SecondAlt' });
    expect(jar.values.get(CHARACTER_COOKIE_V2)).toBe(second.value);
    expect(jar.setCalls).toHaveLength(0);
  });

  it('CH-ID-02 a foreign or forged GUID falls back to the first character and overwrites the cookie', async () => {
    const forged = signedCharacter('deadbeefdeadbeefdeadbeefdeadbeef');
    const jar = new CookieJar({ [forged.name]: forged.value });
    const result = await runLoad(jar);

    expect(result.selectedCharacter).toEqual({ guid: GUID_DRIVER, name: 'TestDriver' });
    expect(verifyCharacter(jar.values.get(CHARACTER_COOKIE_V2), TEST_SECRET)).toBe(GUID_DRIVER);
    expect(jar.setCalls).toHaveLength(1);
  });

  it('CH-ID-02 an empty character list yields no selection and no cookie', async () => {
    const jar = new CookieJar();
    const result = await runLoad(jar, { ...ME_PAYLOAD, characters: [] });

    expect(result.selectedCharacter).toBeNull();
    expect(jar.values.has(CHARACTER_COOKIE_V2)).toBe(false);
    expect(jar.setCalls).toHaveLength(0);
  });

  it('CH-ID-02 a legacy numeric-id cookie is migrated once to a signed GUID cookie', async () => {
    const legacy = signedLegacyCharacter(1002);
    const jar = new CookieJar({ [legacy.name]: legacy.value });
    const result = await runLoad(jar);

    expect(result.selectedCharacter).toEqual({ guid: GUID_ALT, name: 'SecondAlt' });
    expect(verifyCharacter(jar.values.get(CHARACTER_COOKIE_V2), TEST_SECRET)).toBe(GUID_ALT);
    expect(jar.setCalls).toHaveLength(1);
    expect(jar.setCalls[0]?.name).toBe(CHARACTER_COOKIE_V2);
    expect(jar.deleteCalls).toEqual([{ name: CHARACTER_COOKIE, options: { path: '/' } }]);
    expect(jar.values.has(CHARACTER_COOKIE)).toBe(false);
  });

  it('CH-ID-02 a null-GUID character is never selected even when listed first', async () => {
    const jar = new CookieJar();
    const result = await runLoad(jar, ME_PAYLOAD_WITH_NULL_GUID);

    expect(result.selectedCharacter).toEqual({ guid: GUID_DRIVER, name: 'TestDriver' });
    expect(result.characters.every((character) => character.guid !== null)).toBe(true);
  });

  it('CH-ID-02 a legacy id resolving to a null-GUID character is not migrated', async () => {
    const legacy = signedLegacyCharacter(1003);
    const jar = new CookieJar({ [legacy.name]: legacy.value });
    const result = await runLoad(jar, ME_PAYLOAD_WITH_NULL_GUID);

    expect(result.selectedCharacter).toEqual({ guid: GUID_DRIVER, name: 'TestDriver' });
    expect(verifyCharacter(jar.values.get(CHARACTER_COOKIE_V2), TEST_SECRET)).toBe(GUID_DRIVER);
    expect(jar.deleteCalls).toHaveLength(0);
  });
});
