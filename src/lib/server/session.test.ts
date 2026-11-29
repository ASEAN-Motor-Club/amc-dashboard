import { describe, expect, it } from 'vitest';
import {
  CHARACTER_COOKIE,
  CHARACTER_TTL,
  SESSION_COOKIE,
  SESSION_TTL,
  STATE_COOKIE,
  STATE_TTL,
  cookieOptions,
  serializeCookie,
  signCharacter,
  signSession,
  signState,
  validateNext,
  verifyCharacter,
  verifySession,
  verifyState,
} from './session';

const SECRET = 'unit-test-signing-secret';
const OTHER_SECRET = 'a-different-signing-secret';

describe('signed state and session cookies', () => {
  it('AUTH-W-01 round-trips state and session payloads', () => {
    const state = signState('random-state', '/dashboard', SECRET);
    expect(verifyState(state, SECRET)).toMatchObject({
      state: 'random-state',
      next: '/dashboard',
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
    const state = signState('random-state', '/dashboard', SECRET);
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

    const expiredState = signState('random-state', '/dashboard', SECRET, -1);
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
    expect(validateNext('/dashboard')).toBe('/dashboard');
    expect(validateNext('/dashboard/bank?days=7')).toBe('/dashboard/bank?days=7');
  });

  it('AUTH-W-04 sets HttpOnly, Secure, SameSite=Lax, Path=/ and the right TTLs', () => {
    expect(STATE_TTL).toBe(600);
    expect(SESSION_TTL).toBe(86400);
    expect(CHARACTER_TTL).toBe(SESSION_TTL);
    expect(CHARACTER_COOKIE).toBe('amc_dashboard_character');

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

  it('CH-U-01 signed character ids round-trip and reject forgery, expiry and invalid ids', () => {
    const cookie = signCharacter(1002, SECRET);
    expect(verifyCharacter(cookie, SECRET)).toBe(1002);
    expect(verifyCharacter(cookie, OTHER_SECRET)).toBeNull();

    const tampered = `${cookie.slice(0, -1)}${cookie.endsWith('a') ? 'b' : 'a'}`;
    expect(verifyCharacter(tampered, SECRET)).toBeNull();
    expect(verifyCharacter(signCharacter(1002, SECRET, -1), SECRET)).toBeNull();

    expect(verifyCharacter('0', SECRET)).toBeNull();
    expect(verifyCharacter('abc', SECRET)).toBeNull();
    expect(verifyCharacter(undefined, SECRET)).toBeNull();
    // Even correctly signed values must be positive integers.
    expect(verifyCharacter(signCharacter(0, SECRET), SECRET)).toBeNull();
    expect(verifyCharacter(signCharacter(-1, SECRET), SECRET)).toBeNull();
    expect(verifyCharacter(signCharacter(1.5, SECRET), SECRET)).toBeNull();
  });
});
