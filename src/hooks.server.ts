import { SESSION_COOKIE, verifySession } from '$lib/server/session';
import type { Handle } from '@sveltejs/kit';
import { getEnv } from './env';

export const handle: Handle = async ({ event, resolve }) => {
  const secret = getEnv().SESSION_SECRET;
  const cookie = event.cookies.get(SESSION_COOKIE);
  event.locals.session = secret ? verifySession(cookie, secret) : null;
  return resolve(event);
};
