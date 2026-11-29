/**
 * Unit coverage for the layout's character-selection resolution. The load
 * function is called directly with a fake cookie jar and a stubbed /me fetch;
 * no SSR server or real backend is involved.
 */

import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHARACTER_COOKIE, CHARACTER_TTL, verifyCharacter } from '../lib/server/session';
import type { MeResponse } from '../lib/types';
import { ME_PAYLOAD } from './fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from './session-fixture';
import { load } from '../routes/(app)/+layout.server';

type LoadEvent = Parameters<typeof load>[0];

class CookieJar {
  readonly values = new Map<string, string>();
  readonly setCalls: { name: string; value: string; options: unknown }[] = [];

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

async function runLoad(jar: CookieJar, body: MeResponse = ME_PAYLOAD) {
  stubMe(body);
  return (await load({
    cookies: jar as unknown as Cookies,
    locals: { session: SESSION },
    url: new URL('http://localhost/dashboard'),
  } as LoadEvent)) as {
    selectedCharacter: { id: number; name: string } | null;
    characters: MeResponse['characters'];
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('layout character selection (CH-U-02)', () => {
  it('CH-U-02 no cookie selects the first character and sets a signed cookie', async () => {
    const jar = new CookieJar();
    const result = await runLoad(jar);

    expect(result.selectedCharacter).toEqual({ id: 1001, name: 'TestDriver' });
    expect(result.characters).toEqual(ME_PAYLOAD.characters);
    const written = jar.values.get(CHARACTER_COOKIE);
    expect(verifyCharacter(written, TEST_SECRET)).toBe(1001);
    expect(jar.setCalls).toHaveLength(1);
    expect(jar.setCalls[0]?.options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: CHARACTER_TTL,
    });
  });

  it('CH-U-02 a valid cookie selects the matching character without rewriting it', async () => {
    const second = signedCharacter(1002);
    const jar = new CookieJar({ [second.name]: second.value });
    const result = await runLoad(jar);

    expect(result.selectedCharacter).toEqual({ id: 1002, name: 'SecondAlt' });
    expect(jar.values.get(CHARACTER_COOKIE)).toBe(second.value);
    expect(jar.setCalls).toHaveLength(0);
  });

  it('CH-U-02 a forged id falls back to the first character and overwrites the cookie', async () => {
    const forged = signedCharacter(9001);
    const jar = new CookieJar({ [forged.name]: forged.value });
    const result = await runLoad(jar);

    expect(result.selectedCharacter).toEqual({ id: 1001, name: 'TestDriver' });
    expect(verifyCharacter(jar.values.get(CHARACTER_COOKIE), TEST_SECRET)).toBe(1001);
    expect(jar.setCalls).toHaveLength(1);
  });

  it('CH-U-02 an empty character list yields no selection and no cookie', async () => {
    const jar = new CookieJar();
    const result = await runLoad(jar, { ...ME_PAYLOAD, characters: [] });

    expect(result.selectedCharacter).toBeNull();
    expect(jar.values.has(CHARACTER_COOKIE)).toBe(false);
    expect(jar.setCalls).toHaveLength(0);
  });
});
