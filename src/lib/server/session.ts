import { createHmac, timingSafeEqual } from 'node:crypto';

export const STATE_COOKIE = 'amc_dashboard_state';
export const SESSION_COOKIE = 'amc_dashboard_session';
/** Signed, HttpOnly selection of the character whose data the dashboard shows. */
export const CHARACTER_COOKIE = 'amc_dashboard_character';
export const STATE_TTL = 600;
export const SESSION_TTL = 86400;
export const CHARACTER_TTL = SESSION_TTL;

export interface StatePayload {
  state: string;
  next: string;
  exp: number;
}

export interface SessionPayload {
  /** Discord user id. */
  sub: string;
  name: string;
  avatar: string | null;
  member: boolean;
  /** Backend JWT. Server-side only; used as a Bearer header by dashboardFetch. */
  jwt: string;
  exp: number;
}

export interface CookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: 'lax';
  path: '/';
  maxAge: number;
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function sign(value: Record<string, unknown>, secret: string): string {
  const body = Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
  const mac = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${mac}`;
}

function verify<T>(token: string | undefined, secret: string): T | null {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;

  const expected = Buffer.from(createHmac('sha256', secret).update(parts[0]).digest('base64url'));
  const actual = Buffer.from(parts[1]);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  try {
    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as T & {
      exp?: number;
    };
    if (!payload || typeof payload.exp !== 'number' || payload.exp <= nowSeconds()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function signState(
  state: string,
  next: string,
  secret: string,
  ttl: number = STATE_TTL,
): string {
  return sign({ state, next, exp: nowSeconds() + ttl }, secret);
}

export function verifyState(cookie: string | undefined, secret: string): StatePayload | null {
  return verify<StatePayload>(cookie, secret);
}

export function signSession(
  claims: Omit<SessionPayload, 'exp'>,
  secret: string,
  ttl: number = SESSION_TTL,
): string {
  return sign({ ...claims, exp: nowSeconds() + ttl }, secret);
}

export function verifySession(cookie: string | undefined, secret: string): SessionPayload | null {
  return verify<SessionPayload>(cookie, secret);
}

interface CharacterPayload {
  id: number;
}

/** Sign a positive integer character id with the same HMAC scheme as sessions. */
export function signCharacter(id: number, secret: string, ttl: number = CHARACTER_TTL): string {
  return sign({ id, exp: nowSeconds() + ttl }, secret);
}

/**
 * Verify a character-selection cookie. Only a signed positive integer is
 * accepted; a forged, expired or malformed value resolves to no selection.
 */
export function verifyCharacter(cookie: string | undefined, secret: string): number | null {
  const payload = verify<CharacterPayload>(cookie, secret);
  if (!payload || !Number.isInteger(payload.id) || payload.id <= 0) return null;
  return payload.id;
}

/**
 * Open-redirect guard. Only absolute local paths are accepted: no protocol-relative
 * URL, no backslash (browsers may normalise it to a slash), no encoded leading
 * slash/backslash and no control characters.
 */
export function validateNext(candidate: unknown): string | null {
  if (typeof candidate !== 'string' || candidate.length === 0) return null;
  if (!candidate.startsWith('/') || candidate.startsWith('//')) return null;
  if (candidate.includes('\\')) return null;
  if (/^\/%(2f|5c)/i.test(candidate)) return null;
  if (
    [...candidate].some((char) => {
      const code = char.charCodeAt(0);
      return code < 0x20 || code === 0x7f;
    })
  ) {
    return null;
  }
  return candidate;
}

/** One source of truth for both SvelteKit `cookies.set` and the cookie attribute tests. */
export function cookieOptions(secure: boolean, maxAge: number): CookieOptions {
  return { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge };
}

/** Serialised form used by the pure attribute tests. */
export function serializeCookie(name: string, value: string, options: CookieOptions): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'HttpOnly',
    `Max-Age=${options.maxAge}`,
    `Path=${options.path}`,
    'SameSite=Lax',
  ];
  if (options.secure) parts.push('Secure');
  return parts.join('; ');
}
