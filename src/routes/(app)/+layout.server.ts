import { presenceEndpoints } from '$lib/api/endpoints';
import type { PresenceResponse } from '$lib/api/types';
import { LOCALE_COOKIE, normalizeLocale } from '$lib/i18n';
import { normalizeTheme, THEME_COOKIE } from '$lib/theme/themes';
import { dashboardFetch } from '$lib/server/api';
import {
  CHARACTER_COOKIE,
  CHARACTER_COOKIE_V2,
  CHARACTER_TTL,
  SESSION_COOKIE,
  cookieOptions,
  isCharacterGuid,
  signCharacter,
  verifyCharacter,
  verifyLegacyCharacter,
} from '$lib/server/session';
import type { CharacterSummary } from '$lib/types';
import { redirect } from '@sveltejs/kit';
import { getEnv, isSecureOrigin } from '../../env';
import type { LayoutServerLoad } from './$types';

type SelectableCharacter = CharacterSummary & { guid: string };

function redirectToLogin(url: URL): never {
  // Never carry a failed-auth marker into `next`: after a successful login
  // the callback would land on it again and bounce the user straight back
  // to the login page.
  const nextUrl = new URL(url);
  nextUrl.searchParams.delete('auth');
  const next = nextUrl.pathname + nextUrl.search;
  redirect(302, `/auth/login?next=${encodeURIComponent(next)}`);
}

export const load: LayoutServerLoad = async ({ cookies, locals, url }) => {
  const locale = normalizeLocale(cookies.get(LOCALE_COOKIE));
  const theme = normalizeTheme(cookies.get(THEME_COOKIE));
  const authFailed = url.searchParams.get('auth') === 'failed';
  if (!locals.session || (authFailed && url.pathname === '/')) {
    // `/` doubles as the public landing page; every other app route requires
    // a session and bounces through Discord login.
    if (url.pathname === '/') {
      return {
        session: null,
        characters: [],
        selectedCharacter: null,
        capabilities: null,
        presence: null,
        locale,
        theme,
      };
    }
    redirectToLogin(url);
  }

  const env = getEnv();
  const me = await locals.me();
  if (me.state === 'unauthorized') {
    cookies.delete(SESSION_COOKIE, { path: '/' });
    if (url.pathname === '/') {
      return {
        session: null,
        characters: [],
        selectedCharacter: null,
        capabilities: null,
        presence: null,
        locale,
        theme,
      };
    }
    redirectToLogin(url);
  }
  // Characters whose GUID is null (or malformed) have no stable identity:
  // they are excluded from the selector and can never become the selection.
  const selectable: SelectableCharacter[] =
    me.state === 'ok'
      ? me.data.characters.filter(
          (character): character is SelectableCharacter =>
            character.guid !== null && isCharacterGuid(character.guid),
        )
      : [];

  // Only this signed, server-checked GUID decides whose data the dashboard
  // shows. A foreign, forged or stale GUID falls back to the first character.
  const cookieGuid = verifyCharacter(cookies.get(CHARACTER_COOKIE_V2), env.SESSION_SECRET);
  const knownGuids = new Set(selectable.map((character) => character.guid));
  let selectedGuid =
    cookieGuid !== null && knownGuids.has(cookieGuid.toLowerCase()) ? cookieGuid : null;
  let migratedLegacy = false;

  if (selectedGuid === null) {
    // One-time migration: read the old signed numeric id and resolve it against
    // the same /me list, then re-sign it as a GUID in the versioned cookie.
    const legacyId = verifyLegacyCharacter(cookies.get(CHARACTER_COOKIE), env.SESSION_SECRET);
    if (legacyId !== null) {
      const legacyMatch = selectable.find((character) => character.id === legacyId);
      if (legacyMatch) {
        selectedGuid = legacyMatch.guid;
        migratedLegacy = true;
      }
    }
    if (selectedGuid === null) selectedGuid = selectable[0]?.guid ?? null;
  }

  const selected = selectable.find((character) => character.guid === selectedGuid) ?? null;
  const selectedCharacter = selected ? { guid: selected.guid, name: selected.name } : null;

  if (migratedLegacy) cookies.delete(CHARACTER_COOKIE, { path: '/' });
  if (selectedCharacter && (selectedCharacter.guid !== cookieGuid || migratedLegacy)) {
    cookies.set(
      CHARACTER_COOKIE_V2,
      signCharacter(selectedCharacter.guid, env.SESSION_SECRET),
      cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), CHARACTER_TTL),
    );
  }

  const capabilities = me.state === 'ok' ? (me.data.capabilities ?? null) : null;
  let presence: PresenceResponse | null = null;
  if (me.state === 'ok') {
    try {
      const presenceResult = await dashboardFetch<PresenceResponse>(
        presenceEndpoints.presence(selectedCharacter?.guid ?? null),
        locals,
      );
      if (presenceResult.state === 'ok') {
        presence = presenceResult.data;
      }
    } catch {
      presence = null;
    }
  }

  // The JWT stays server-side: only display claims are sent to the browser.
  return {
    session: {
      sub: locals.session.sub,
      name: locals.session.name,
      avatar: locals.session.avatar,
      provider: locals.session.provider ?? 'discord',
      member: locals.session.member,
    },
    characters: selectable,
    selectedCharacter,
    capabilities,
    presence,
    locale,
    theme,
  };
};
