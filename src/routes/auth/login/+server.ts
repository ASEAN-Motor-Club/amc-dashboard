import { randomBytes } from 'node:crypto';
import { error, redirect } from '@sveltejs/kit';
import {
  STATE_COOKIE,
  STATE_TTL,
  cookieOptions,
  signState,
  validateNext,
} from '$lib/server/session';
import type { RequestHandler } from './$types';
import { getEnv, isSecureOrigin } from '../../../env';

const AUTHORIZE_URL = 'https://discord.com/oauth2/authorize';

export const GET: RequestHandler = async ({ url, cookies, fetch }) => {
  const env = getEnv();
  if (!env.SESSION_SECRET) error(503, 'Dashboard sign-in is not configured');

  const configResponse = await fetch(`${env.PUBLIC_API_BASE}/auth/discord/config`);
  if (!configResponse.ok) error(502, 'Sign-in configuration unavailable');

  const config = (await configResponse.json()) as {
    client_id?: string;
    redirect_uri?: string;
    scopes?: string[];
  };
  if (!config.client_id || !config.redirect_uri) error(502, 'Sign-in configuration incomplete');

  const state = randomBytes(32).toString('base64url');
  const next = validateNext(url.searchParams.get('next')) ?? '/dashboard';

  cookies.set(
    STATE_COOKIE,
    signState(state, next, env.SESSION_SECRET),
    cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), STATE_TTL),
  );

  const authorize = new URL(AUTHORIZE_URL);
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('client_id', config.client_id);
  // Byte-exact value advertised by the backend; never construct it here.
  authorize.searchParams.set('redirect_uri', config.redirect_uri);
  authorize.searchParams.set('scope', (config.scopes ?? ['identify', 'guilds']).join(' '));
  authorize.searchParams.set('state', state);

  redirect(302, authorize.toString());
};
