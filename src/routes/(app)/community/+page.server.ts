import { fail } from '@sveltejs/kit';
import { socialEndpoints } from '$lib/api/endpoints/social';
import type {
  CommunityResponse,
  ThankActionResponse,
  ThanksListResponse,
} from '$lib/api/types/social';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;

  const [community, thanks] = await Promise.all([
    dashboardFetch<CommunityResponse>(socialEndpoints.community(guid), locals),
    dashboardFetch<ThanksListResponse>(socialEndpoints.thanks(guid), locals),
  ]);

  return {
    community,
    thanks,
    selectedCharacter,
  };
};

export const actions = {
  thank: async ({ cookies, locals, request }) => {
    if (!locals.session) {
      return fail(401, { error: 'unauthorized' });
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return fail(400, { error: 'invalid_target' });
    }

    const rawTarget = form.get('target_name');
    const rawReason = form.get('reason');
    const targetName = typeof rawTarget === 'string' ? rawTarget.trim() : '';
    const reason = typeof rawReason === 'string' ? rawReason.trim().slice(0, 200) : '';

    if (!targetName || targetName.length > 64) {
      return fail(400, { error: 'invalid_target', target_name: targetName });
    }

    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const result = await dashboardRequest<ThankActionResponse>(socialEndpoints.thank(), locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        character_guid: characterGuid,
        target_name: targetName,
        reason,
      }),
    });

    if (result.state !== 'ok') {
      if (result.state === 'unauthorized') {
        return fail(401, { error: 'unauthorized', target_name: targetName });
      }
      const status =
        result.state === 'error' && result.status >= 400 && result.status <= 599
          ? result.status
          : 502;
      return fail(status, {
        error: result.state === 'error' ? (result.code ?? 'thank_failed') : 'thank_failed',
        target_name: targetName,
      });
    }

    return {
      ok: true as const,
      recipient_name: result.data.recipient_name,
      reason: result.data.reason,
    };
  },
} satisfies Actions;
