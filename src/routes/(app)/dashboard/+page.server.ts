import { characterPath, dashboardFetch } from '$lib/server/api';
import {
  CHARACTER_COOKIE,
  CHARACTER_TTL,
  cookieOptions,
  signCharacter,
  validateNext,
} from '$lib/server/session';
import type { MeResponse, SummaryResponse } from '$lib/types';
import { fail, redirect } from '@sveltejs/kit';
import { getEnv, isSecureOrigin } from '../../../env';
import type { Actions, PageServerLoad } from './$types';

// Identity and counts both come from JWT-scoped backend calls; nothing from the URL.
export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  return {
    me: await dashboardFetch<MeResponse>('/dashboard/me', locals),
    summary: await dashboardFetch<SummaryResponse>(
      characterPath('/dashboard/summary', selectedCharacter?.id ?? null),
      locals,
    ),
  };
};

/** Selection lives in a signed cookie; the URL is never allowed to set identity. */
export const actions = {
  default: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');

    const form = await request.formData();
    const raw = form.get('character_id');
    const id = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : null;
    const next = validateNext(form.get('next')) ?? '/dashboard';

    if (id === null || !Number.isInteger(id) || id <= 0) {
      return fail(400, { error: 'invalid_character' });
    }

    // Re-check the id against the live /me list for this JWT: a signed cookie
    // from another player is never accepted just because it parses.
    const me = await dashboardFetch<MeResponse>('/dashboard/me', locals);
    if (me.state !== 'ok' || !me.data.characters.some((character) => character.id === id)) {
      return fail(400, { error: 'invalid_character' });
    }

    const env = getEnv();
    cookies.set(
      CHARACTER_COOKIE,
      signCharacter(id, env.SESSION_SECRET),
      cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), CHARACTER_TTL),
    );
    redirect(303, next);
  },
} satisfies Actions;
