import { CHARACTER_COOKIE, CHARACTER_COOKIE_V2, SESSION_COOKIE } from '$lib/server/session';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies }) => {
  cookies.delete(SESSION_COOKIE, { path: '/' });
  cookies.delete(CHARACTER_COOKIE_V2, { path: '/' });
  cookies.delete(CHARACTER_COOKIE, { path: '/' });
  redirect(303, '/');
};
