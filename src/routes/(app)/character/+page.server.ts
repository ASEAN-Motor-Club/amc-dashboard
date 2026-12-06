import { settingsEndpoints } from '$lib/api/endpoints';
import type {
  CharacterLocationResponse,
  CharacterRenameResponse,
  CharacterSheetResponse,
} from '$lib/api/types/settings';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const [sheet, location] = await Promise.all([
    dashboardFetch<CharacterSheetResponse>(settingsEndpoints.character(guid), locals),
    dashboardFetch<CharacterLocationResponse>(settingsEndpoints.characterLocation(guid), locals),
  ]);
  return { sheet, location };
};

export const actions = {
  rename: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const formData = await request.formData();
    const rawName = formData.get('name');
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    if (!name || name.includes('(')) {
      return fail(422, { action: 'rename' as const, error: 'invalid_name' });
    }

    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const response = await dashboardRequest<CharacterRenameResponse>(
      settingsEndpoints.rename(),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          character_guid: characterGuid,
          name,
        }),
      },
    );

    if (response.state !== 'ok') {
      const status = response.state === 'error' ? response.status : 401;
      return fail(status >= 400 ? status : 400, {
        action: 'rename' as const,
        error: response.state === 'error' ? (response.code ?? 'rename_failed') : 'unauthorized',
        ...(response.state === 'error' && response.retry_after_s !== undefined
          ? { retry_after_s: response.retry_after_s }
          : {}),
      });
    }

    return { action: 'rename' as const, result: response.data };
  },
} satisfies Actions;
