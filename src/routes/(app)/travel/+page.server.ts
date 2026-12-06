import { travelEndpoints } from '$lib/api/endpoints/travel';
import type { TeleportResponse, TravelPointsResponse } from '$lib/api/types/travel';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;

  const travel = await dashboardFetch<TravelPointsResponse>(travelEndpoints.points(guid), locals);

  return {
    travel,
  };
};

export const actions = {
  teleport: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');

    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData().catch(() => new FormData());
    const rawPoint = formData.get('point_name');
    const pointName = typeof rawPoint === 'string' ? rawPoint.trim() : '';

    if (!pointName) {
      return fail(422, {
        action: 'teleport' as const,
        error: 'point_name_required',
      });
    }

    const res = await dashboardRequest<TeleportResponse>(travelEndpoints.teleport(), locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        character_guid: characterGuid,
        point_name: pointName,
      }),
    });

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'teleport' as const,
        error: res.code ?? 'teleport_failed',
      });
    }

    return {
      action: 'teleport' as const,
      success: true as const,
      point_name: res.data.point_name,
      cooldown_remaining_seconds: res.data.cooldown_remaining_seconds,
    };
  },
} satisfies Actions;
