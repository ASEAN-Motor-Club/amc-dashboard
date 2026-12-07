import { describe, expect, it } from 'vitest';
import {
  CHARACTER_COOKIE,
  CHARACTER_COOKIE_V2,
  CHARACTER_TTL,
  SESSION_COOKIE,
  SESSION_TTL,
  STATE_COOKIE,
  STATE_TTL,
  cookieOptions,
  isCharacterGuid,
  serializeCookie,
  signCharacter,
  signLegacyCharacter,
  signSession,
  signState,
  validateNext,
  verifyCharacter,
  verifyLegacyCharacter,
  verifySession,
  verifyState,
} from './session';

const SECRET = 'unit-test-signing-secret';
const OTHER_SECRET = 'a-different-signing-secret';

describe('signed state and session cookies', () => {
  it('AUTH-W-01 round-trips state and session payloads', () => {
    const state = signState('random-state', '/', SECRET);
    expect(verifyState(state, SECRET)).toMatchObject({
      state: 'random-state',
      next: '/',
    });

    const session = signSession(
      {
        sub: 'synthetic-user-id',
        name: 'Test Member',
        avatar: null,
        member: true,
        jwt: 'synthetic.jwt.value',
      },
      SECRET,
    );
    expect(verifySession(session, SECRET)).toMatchObject({
      sub: 'synthetic-user-id',
      name: 'Test Member',
      member: true,
      jwt: 'synthetic.jwt.value',
    });

    expect(verifyState(state, OTHER_SECRET)).toBeNull();
    expect(verifySession(session, OTHER_SECRET)).toBeNull();
  });

  it('AUTH-W-02 rejects tampered and expired cookies', () => {
    const state = signState('random-state', '/', SECRET);
    const tampered = `${state.slice(0, -1)}${state.endsWith('a') ? 'b' : 'a'}`;
    expect(verifyState(tampered, SECRET)).toBeNull();

    const session = signSession(
      {
        sub: 'synthetic-user-id',
        name: 'Test Member',
        avatar: null,
        member: true,
        jwt: 'synthetic.jwt.value',
      },
      SECRET,
    );
    expect(verifySession(session, SECRET)).not.toBeNull();

    const expiredState = signState('random-state', '/', SECRET, -1);
    const expiredSession = signSession(
      {
        sub: 'synthetic-user-id',
        name: 'Test Member',
        avatar: null,
        member: true,
        jwt: 'synthetic.jwt.value',
      },
      SECRET,
      -1,
    );
    expect(verifyState(expiredState, SECRET)).toBeNull();
    expect(verifySession(expiredSession, SECRET)).toBeNull();
  });

  it('AUTH-W-03 rejects open-redirect next values', () => {
    for (const bad of [
      '//evil.example',
      'https://evil.example',
      'http://evil.example',
      '/\\evil.example',
      '/%2f%2fevil.example',
      '/%5c%5cevil.example',
      'dashboard',
      '',
    ]) {
      expect(validateNext(bad), String(bad)).toBeNull();
    }
    expect(validateNext('/')).toBe('/');
    expect(validateNext('/bank?days=7')).toBe('/bank?days=7');
  });

  it('AUTH-W-04 sets HttpOnly, Secure, SameSite=Lax, Path=/ and the right TTLs', () => {
    expect(STATE_TTL).toBe(600);
    expect(SESSION_TTL).toBe(86400);
    expect(CHARACTER_TTL).toBe(SESSION_TTL);
    expect(CHARACTER_COOKIE).toBe('amc_dashboard_character');
    expect(CHARACTER_COOKIE_V2).toBe('amc_dashboard_character_v2');

    const state = serializeCookie(STATE_COOKIE, 'value', cookieOptions(true, STATE_TTL));
    expect(state).toContain(`${STATE_COOKIE}=value`);
    expect(state).toContain('HttpOnly');
    expect(state).toContain('Secure');
    expect(state).toContain('SameSite=Lax');
    expect(state).toContain('Path=/');
    expect(state).toContain('Max-Age=600');

    const session = serializeCookie(SESSION_COOKIE, 'value', cookieOptions(false, SESSION_TTL));
    expect(session).toContain('HttpOnly');
    expect(session).toContain('Max-Age=86400');
    expect(session).not.toContain('; Secure');

    expect(cookieOptions(true, STATE_TTL)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    });
  });

  it('CH-U-01 a signed 32-hex GUID round-trips and rejects forgery, expiry and malformed values', () => {
    const guid = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
    const cookie = signCharacter(guid, SECRET);
    expect(verifyCharacter(cookie, SECRET)).toBe(guid);
    expect(verifyCharacter(cookie, OTHER_SECRET)).toBeNull();

    const tampered = `${cookie.slice(0, -1)}${cookie.endsWith('a') ? 'b' : 'a'}`;
    expect(verifyCharacter(tampered, SECRET)).toBeNull();
    expect(verifyCharacter(signCharacter(guid, SECRET, -1), SECRET)).toBeNull();

    expect(verifyCharacter('0', SECRET)).toBeNull();
    expect(verifyCharacter('abc', SECRET)).toBeNull();
    expect(verifyCharacter(undefined, SECRET)).toBeNull();
    // Correctly signed but not a 32-hex GUID must be rejected.
    expect(verifyCharacter(signCharacter('1002', SECRET), SECRET)).toBeNull();
    expect(verifyCharacter(signCharacter('z'.repeat(32), SECRET), SECRET)).toBeNull();
    expect(verifyCharacter(signCharacter(guid.toUpperCase(), SECRET), SECRET)).toBe(
      guid.toUpperCase(),
    );
  });

  it('CH-ID-02 isCharacterGuid accepts exactly 32 hex characters', () => {
    expect(isCharacterGuid('a1b2c3d4e5f60718293a4b5c6d7e8f90')).toBe(true);
    expect(isCharacterGuid('A1B2C3D4E5F60718293A4B5C6D7E8F90')).toBe(true);
    for (const bad of ['', '1002', 'a'.repeat(31), 'a'.repeat(33), 'g'.repeat(32), null, 1002]) {
      expect(isCharacterGuid(bad)).toBe(false);
    }
  });

  it('CH-ID-02 the legacy numeric-id cookie is readable only for one-time migration', () => {
    const legacy = signLegacyCharacter(1002, SECRET);
    expect(verifyLegacyCharacter(legacy, SECRET)).toBe(1002);
    expect(verifyLegacyCharacter(legacy, OTHER_SECRET)).toBeNull();
    expect(verifyLegacyCharacter(signLegacyCharacter(0, SECRET), SECRET)).toBeNull();
    expect(verifyLegacyCharacter(signLegacyCharacter(1.5, SECRET), SECRET)).toBeNull();
    // The V2 verifier must never accept a legacy payload, even correctly signed.
    expect(verifyCharacter(legacy, SECRET)).toBeNull();
    // Nor may the legacy verifier consume a V2 GUID cookie.
    expect(
      verifyLegacyCharacter(signCharacter('a1b2c3d4e5f60718293a4b5c6d7e8f90', SECRET), SECRET),
    ).toBeNull();
  });

  it('round-trips link state mode and steam provider in session claims', () => {
    const linkState = signState('link-state', '/settings', SECRET, STATE_TTL, 'link');
    expect(verifyState(linkState, SECRET)).toMatchObject({
      state: 'link-state',
      next: '/settings',
      mode: 'link',
    });

    const steamSession = signSession(
      {
        sub: '76561198012345678',
        name: 'Steam Driver',
        avatar: null,
        provider: 'steam',
        member: true,
        jwt: 'steam.jwt.value',
      },
      SECRET,
    );
    expect(verifySession(steamSession, SECRET)).toMatchObject({
      sub: '76561198012345678',
      name: 'Steam Driver',
      avatar: null,
      provider: 'steam',
      member: true,
    });
  });
});
