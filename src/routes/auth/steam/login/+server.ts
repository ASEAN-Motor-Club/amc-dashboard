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
import { getEnv, isSecureOrigin } from '../../../../env';

export const GET: RequestHandler = async ({ url, cookies, fetch }) => {
  const env = getEnv();
  if (!env.SESSION_SECRET) error(503, 'Dashboard sign-in is not configured');

  const state = randomBytes(32).toString('base64url');
  const next = validateNext(url.searchParams.get('next')) ?? '/';

  const loginResponse = await fetch(
    `${env.PUBLIC_API_BASE}/auth/steam/login?state=${encodeURIComponent(state)}`,
  ).catch(() => null);
  if (!loginResponse?.ok) error(502, 'Steam sign-in configuration unavailable');

  const data = (await loginResponse.json().catch(() => null)) as {
    redirect_url?: string;
  } | null;
  if (!data?.redirect_url) error(502, 'Steam sign-in configuration incomplete');

  cookies.set(
    STATE_COOKIE,
    signState(state, next, env.SESSION_SECRET),
    cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), STATE_TTL),
  );

  redirect(302, data.redirect_url);
};
