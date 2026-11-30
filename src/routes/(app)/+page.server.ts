import { characterPath, dashboardFetch } from '$lib/server/api';
import {
  CHARACTER_COOKIE,
  CHARACTER_COOKIE_V2,
  CHARACTER_TTL,
  cookieOptions,
  isCharacterGuid,
  signCharacter,
  validateNext,
} from '$lib/server/session';
import type { SummaryResponse } from '$lib/types';
import { fail, redirect } from '@sveltejs/kit';
import { getEnv, isSecureOrigin } from '../../env';
import type { Actions, PageServerLoad } from './$types';

// Identity and counts both come from JWT-scoped backend calls; nothing from the URL.
// `/` is also the signed-out landing page, so no backend call happens without a session.
export const load: PageServerLoad = async ({ locals, parent, url }) => {
  if (!locals.session || url.searchParams.get('auth') === 'failed') {
    return { guest: true as const, me: null, summary: null };
  }

  const { selectedCharacter } = await parent();
  const [me, summary] = await Promise.all([
    locals.me(),
    dashboardFetch<SummaryResponse>(
      characterPath('/dashboard/summary', selectedCharacter?.guid ?? null),
      locals,
    ),
  ]);
  return { guest: false as const, me, summary };
};

/** Selection lives in a signed cookie; the URL is never allowed to set identity. */
export const actions = {
  default: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');

    const form = await request.formData();
    const raw = form.get('character_guid');
    const guid = isCharacterGuid(raw) ? raw.toLowerCase() : null;
    const next = validateNext(form.get('next')) ?? '/';

    if (guid === null) return fail(400, { error: 'invalid_character' });

    // Re-check the GUID against the live /me list for this JWT: a signed cookie
    // from another player is never accepted just because it parses, and a
    // legacy numeric id is not accepted as an alias.
    const me = await locals.me();
    if (
      me.state !== 'ok' ||
      !me.data.characters.some(
        (character) => character.guid !== null && character.guid.toLowerCase() === guid,
      )
    ) {
      return fail(400, { error: 'invalid_character' });
    }

    const env = getEnv();
    // Setting the versioned cookie retires the legacy numeric-id cookie.
    cookies.delete(CHARACTER_COOKIE, { path: '/' });
    cookies.set(
      CHARACTER_COOKIE_V2,
      signCharacter(guid, env.SESSION_SECRET),
      cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), CHARACTER_TTL),
    );
    redirect(303, next);
  },
} satisfies Actions;
