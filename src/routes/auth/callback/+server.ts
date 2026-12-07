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
import { getEnv, isSecureOrigin } from '../../../env';

interface TokenResponse {
  session_token?: string;
  discord_user?: {
    id?: string;
    username?: string;
    global_name?: string | null;
    avatar?: string | null;
  };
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
    };
    return claims.sub ?? String(claims.player_id ?? '');
  } catch {
    return '';
  }
}

export const GET: RequestHandler = async ({ url, cookies, fetch, locals }) => {
  const env = getEnv();
  const stateCookie = cookies.get(STATE_COOKIE);
  cookies.delete(STATE_COOKIE, { path: '/' });

  // Every failure is one generic bounce. The reason is logged server-side only;
  // provider-supplied error text is never reflected into the response.
  const bounce = (reason: string, to: string = '/?auth=failed'): never => {
    console.warn(`[dashboard-auth] callback rejected: ${reason}`);
    redirect(302, to);
  };

  if (!env.SESSION_SECRET) return bounce('unconfigured');

  const verified = verifyState(stateCookie, env.SESSION_SECRET);
  const isLinkMode = verified?.mode === 'link';
  const failTarget = isLinkMode ? '/settings?discord=link_failed' : '/?auth=failed';

  if (url.searchParams.has('error')) return bounce('provider_error', failTarget);

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state || !verified || state !== verified.state) {
    return bounce('invalid_state', failTarget);
  }

  const configResponse = await fetch(`${env.PUBLIC_API_BASE}/auth/discord/config`).catch(
    () => null,
  );
  if (!configResponse?.ok) return bounce('config_unavailable', failTarget);
  const config = (await configResponse.json().catch(() => null)) as {
    redirect_uri?: string;
  } | null;
  if (!config?.redirect_uri) return bounce('config_unavailable', failTarget);

  if (isLinkMode) {
    if (!locals.session?.jwt) return bounce('missing_session', failTarget);

    const linkResponse = await fetch(`${env.PUBLIC_API_BASE}/auth/discord/link`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${locals.session.jwt}`,
      },
      body: JSON.stringify({ code, redirect_uri: config.redirect_uri }),
    }).catch(() => null);

    if (linkResponse?.status === 409) {
      redirect(302, '/settings?discord=already_linked');
    }
    if (!linkResponse?.ok) return bounce('discord_link_failed', failTarget);

    const token = (await linkResponse.json().catch(() => null)) as TokenResponse | null;
    if (!token?.session_token) return bounce('missing_session_token', failTarget);

    const jwt = token.session_token;
    const discordUser = token.discord_user;
    const cookie = signSession(
      {
        sub: discordUser?.id || locals.session.sub,
        name: discordUser?.global_name || discordUser?.username || locals.session.name,
        avatar: discordUser?.avatar ?? locals.session.avatar,
        provider: locals.session.provider ?? 'steam',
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
    redirect(302, '/settings?discord=linked');
  }

  const tokenResponse = await fetch(`${env.PUBLIC_API_BASE}/auth/discord/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code, redirect_uri: config.redirect_uri }),
  }).catch(() => null);
  if (!tokenResponse?.ok) return bounce('token_exchange_failed');

  const token = (await tokenResponse.json().catch(() => null)) as TokenResponse | null;
  if (!token?.session_token) return bounce('missing_session_token');

  const jwt = token.session_token;
  const discordUser = token.discord_user;
  const sub = discordUser?.id || subjectClaim(jwt);
  if (!sub) return bounce('missing_identity');

  const cookie = signSession(
    {
      sub,
      name: discordUser?.global_name || discordUser?.username || 'Club member',
      avatar: discordUser?.avatar ?? null,
      provider: 'discord',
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
