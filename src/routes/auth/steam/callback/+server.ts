import {
  SESSION_COOKIE,
  SESSION_TTL,
  STATE_COOKIE,
  cookieOptions,
  signSession,
  verifyState,
} from '$lib/server/session';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEnv, isSecureOrigin } from '../../../../env';

interface SteamCallbackResponse {
  session_token?: string;
  steam_id?: number | string;
  player?: {
    unique_id?: number;
    discord_name?: string | null;
    display_name?: string | null;
    verified?: boolean;
  } | null;
}

function memberClaim(jwt: string): boolean {
  try {
    const payload = jwt.split('.')[1];
    if (!payload) return false;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      member?: boolean;
    };
    return claims.member === true;
  } catch {
    return false;
  }
}

function subjectClaim(jwt: string): string {
  try {
    const payload = jwt.split('.')[1];
    if (!payload) return '';
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      player_id?: string | number;
      steam_id?: string | number;
    };
    return claims.sub ?? String(claims.steam_id ?? claims.player_id ?? '');
  } catch {
    return '';
  }
}

export const GET: RequestHandler = async ({ url, cookies, fetch }) => {
  const env = getEnv();
  const stateCookie = cookies.get(STATE_COOKIE);
  cookies.delete(STATE_COOKIE, { path: '/' });

  const bounce = (reason: string): never => {
    console.warn(`[dashboard-auth] steam callback rejected: ${reason}`);
    redirect(302, '/?auth=failed');
  };

  if (!env.SESSION_SECRET) return bounce('unconfigured');

  const state = url.searchParams.get('state');
  const verified = verifyState(stateCookie, env.SESSION_SECRET);
  if (!state || !verified || state !== verified.state) {
    return bounce('invalid_state');
  }

  const forwardParams = new URLSearchParams();
  for (const [key, value] of url.searchParams.entries()) {
    if (key.startsWith('openid.')) {
      forwardParams.set(key, value);
    }
  }
  if (!forwardParams.has('openid.claimed_id')) {
    return bounce('missing_openid_params');
  }

  const tokenResponse = await fetch(
    `${env.PUBLIC_API_BASE}/auth/steam/callback?${forwardParams.toString()}`,
  ).catch(() => null);
  if (!tokenResponse?.ok) return bounce('steam_validation_failed');

  const token = (await tokenResponse.json().catch(() => null)) as SteamCallbackResponse | null;
  if (!token?.session_token) return bounce('missing_session_token');

  const jwt = token.session_token;
  const sub = String(token.steam_id ?? token.player?.unique_id ?? subjectClaim(jwt));
  if (!sub) return bounce('missing_identity');

  const name = token.player?.display_name || token.player?.discord_name || 'Steam Player';

  const cookie = signSession(
    {
      sub,
      name,
      avatar: null,
      provider: 'steam',
      member: memberClaim(jwt),
      jwt,
    },
    env.SESSION_SECRET,
  );
  cookies.set(
    SESSION_COOKIE,
    cookie,
    cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), SESSION_TTL),
  );

  redirect(302, verified.next);
};
