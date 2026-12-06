import { rescueEndpoints } from '$lib/api/endpoints/rescue';
import type {
  AssistanceStatusResponse,
  PoliceBoardResponse,
  PoliceDutyResponse,
} from '$lib/api/types/rescue';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter, capabilities } = await parent();
  const guid = selectedCharacter?.guid ?? null;

  const [police, assistanceStatus] = await Promise.all([
    dashboardFetch<PoliceBoardResponse>(rescueEndpoints.police(guid), locals),
    dashboardFetch<AssistanceStatusResponse>(rescueEndpoints.assistanceStatus(guid), locals),
  ]);

  return {
    police,
    assistanceStatus,
    capabilities,
  };
};

export const actions = {
  toggleDuty: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const onDuty = formData.get('on_duty') === 'true';
    const confirmCriminalReset = formData.get('confirm_criminal_reset') === 'true';

    const res = await dashboardRequest<PoliceDutyResponse>(rescueEndpoints.policeDuty(), locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        character_guid: characterGuid,
        on_duty: onDuty,
        confirm_criminal_reset: confirmCriminalReset,
      }),
    });

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'toggleDuty' as const,
        error: res.code ?? 'police_duty_failed',
      });
    }

    return {
      action: 'toggleDuty' as const,
      success: true as const,
      on_duty: res.data.on_duty,
    };
  },
} satisfies Actions;
