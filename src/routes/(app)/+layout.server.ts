import { dashboardFetch } from '$lib/server/api';
import {
  CHARACTER_COOKIE,
  CHARACTER_TTL,
  cookieOptions,
  signCharacter,
  verifyCharacter,
} from '$lib/server/session';
import type { CharacterSummary, MeResponse } from '$lib/types';
import { redirect } from '@sveltejs/kit';
import { getEnv, isSecureOrigin } from '../../env';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ cookies, locals, url }) => {
  if (!locals.session) {
    const next = url.pathname + url.search;
    redirect(302, `/auth/login?next=${encodeURIComponent(next)}`);
  }

  const env = getEnv();
  const me = await dashboardFetch<MeResponse>('/dashboard/me', locals);
  const characters: CharacterSummary[] = me.state === 'ok' ? me.data.characters : [];

  // The Discord JWT identifies the player; only this signed, server-checked
  // selection decides whose data the dashboard shows. A forged or stale id is
  // replaced by the primary character on the next navigation.
  const selectedId = verifyCharacter(cookies.get(CHARACTER_COOKIE), env.SESSION_SECRET);
  const selected = characters.find((character) => character.id === selectedId) ?? characters[0];
  const selectedCharacter = selected ? { id: selected.id, name: selected.name } : null;

  if (selectedCharacter && selectedCharacter.id !== selectedId) {
    cookies.set(
      CHARACTER_COOKIE,
      signCharacter(selectedCharacter.id, env.SESSION_SECRET),
      cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), CHARACTER_TTL),
    );
  }

  // The JWT stays server-side: only display claims are sent to the browser.
  return {
    session: {
      sub: locals.session.sub,
      name: locals.session.name,
      avatar: locals.session.avatar,
      member: locals.session.member,
    },
    characters,
    selectedCharacter,
  };
};
