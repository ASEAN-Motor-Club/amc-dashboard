/**
 * Cookie builders for browser/mock-backend tests. Uses the production signing
 * helpers so a fixture cookie is byte-compatible with what the SSR server
 * verifies. Values are returned to the caller, never printed.
 */

import {
  CHARACTER_COOKIE,
  CHARACTER_COOKIE_V2,
  CHARACTER_TTL,
  SESSION_COOKIE,
  SESSION_TTL,
  STATE_COOKIE,
  STATE_TTL,
  cookieOptions,
  serializeCookie,
  signCharacter,
  signLegacyCharacter,
  signSession,
  signState,
  type SessionPayload,
} from '../lib/server/session';

export const TEST_SECRET = 'integration-test-signing-secret';

export interface CookiePair {
  name: string;
  value: string;
}

export interface SessionClaims {
  sub: string;
  name: string;
  avatar: string | null;
  member: boolean;
  jwt: string;
}

export const DEFAULT_CLAIMS: SessionClaims = {
  sub: '396519630755110912',
  name: 'Synthetic Member',
  avatar: null,
  member: true,
  jwt: 'synthetic.jwt.value',
};

/** A signed state cookie matching what /auth/login sets on an http origin. */
export function signedState(
  state: string,
  next = '/dashboard',
  secret = TEST_SECRET,
  ttl = STATE_TTL,
): CookiePair {
  return { name: STATE_COOKIE, value: signState(state, next, secret, ttl) };
}

/** A valid session cookie, signed with the same secret the test server uses. */
export function signedSession(
  claims: SessionClaims = DEFAULT_CLAIMS,
  secret = TEST_SECRET,
  ttl = SESSION_TTL,
): CookiePair {
  const payload: Omit<SessionPayload, 'exp'> = claims;
  return { name: SESSION_COOKIE, value: signSession(payload, secret, ttl) };
}

/** Expired but correctly signed — must be rejected by the guard. */
export function expiredSession(claims: SessionClaims = DEFAULT_CLAIMS): CookiePair {
  return signedSession(claims, TEST_SECRET, -1);
}

/** Signed with a different key — must be rejected as a forgery. */
export function forgedSession(claims: SessionClaims = DEFAULT_CLAIMS): CookiePair {
  return signedSession(claims, 'a-different-signing-key');
}

/** A valid V2 character-selection cookie carrying a 32-hex GUID. */
export function signedCharacter(
  guid: string,
  secret = TEST_SECRET,
  ttl = CHARACTER_TTL,
): CookiePair {
  return { name: CHARACTER_COOKIE_V2, value: signCharacter(guid, secret, ttl) };
}

/** The pre-migration numeric-id cookie, readable only for one-time migration. */
export function signedLegacyCharacter(
  id: number,
  secret = TEST_SECRET,
  ttl = CHARACTER_TTL,
): CookiePair {
  return { name: CHARACTER_COOKIE, value: signLegacyCharacter(id, secret, ttl) };
}

/** Serialised Set-Cookie string for pure attribute assertions. */
export function serialized(cookie: CookiePair, secure = false, maxAge = SESSION_TTL): string {
  return serializeCookie(cookie.name, cookie.value, cookieOptions(secure, maxAge));
}
