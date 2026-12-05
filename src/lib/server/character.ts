import type { Cookies } from '@sveltejs/kit';
import { getEnv } from '../../env';
import type { RequestLocals } from './api';
import type { MeResult } from './me';
import { CHARACTER_COOKIE_V2, isCharacterGuid, verifyCharacter } from './session';

type CharacterLookupLocals = RequestLocals & { me: () => Promise<MeResult> };

/**
 * Resolve the signed character selection against the memoised /me list.
 *
 * Pages get the selection through `parent()`; actions have no parent, so they
 * re-resolve it here exactly as the layout does. A forged, foreign or expired
 * GUID is ignored and the first selectable character wins, matching the
 * layout's fallback.
 */
export async function selectedCharacterGuid(
  locals: CharacterLookupLocals,
  cookies: Cookies,
): Promise<string | null> {
  const me = await locals.me();
  const cookieGuid = verifyCharacter(cookies.get(CHARACTER_COOKIE_V2), getEnv().SESSION_SECRET);

  const knownGuids =
    me.state === 'ok'
      ? me.data.characters
          .map((character) => character.guid?.toLowerCase())
          .filter((guid): guid is string => typeof guid === 'string' && isCharacterGuid(guid))
      : [];

  return cookieGuid !== null && knownGuids.includes(cookieGuid.toLowerCase())
    ? cookieGuid
    : (knownGuids[0] ?? null);
}
