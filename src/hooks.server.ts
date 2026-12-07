import { SESSION_COOKIE, verifySession } from '$lib/server/session';
import { createMeLoader } from '$lib/server/me';
import { normalizeTheme, THEME_COOKIE, themeColorFor } from '$lib/theme/themes';
import type { Handle } from '@sveltejs/kit';
import { getEnv } from './env';

export const handle: Handle = async ({ event, resolve }) => {
  const secret = getEnv().SESSION_SECRET;
  const cookie = event.cookies.get(SESSION_COOKIE);
  event.locals.session = secret ? verifySession(cookie, secret) : null;
  // One loader per request: layout, page loads and actions share the same
  // in-flight promise, so the JWT-scoped /me call happens exactly once.
  event.locals.me = createMeLoader(event.locals);

  const theme = normalizeTheme(event.cookies.get(THEME_COOKIE));
  const themeColor = themeColorFor(theme);

  const response = await resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace('%amc.theme%', theme).replace('%amc.themeColor%', themeColor),
  });

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('X-Frame-Options', 'DENY');

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.toLowerCase().startsWith('text/html') && !response.headers.has('cache-control')) {
    response.headers.set('Cache-Control', 'private, no-store');
  }

  return response;
};
