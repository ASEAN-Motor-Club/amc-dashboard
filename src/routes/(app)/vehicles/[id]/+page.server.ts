import { presenceEndpoints } from '$lib/api/endpoints/presence';
import { vehiclesEndpoints } from '$lib/api/endpoints/vehicles';
import type { PresenceResponse } from '$lib/api/types/presence';
import type {
  ActionStatusResponse,
  VehicleDetailResponse,
  VehiclePartsResponse,
} from '$lib/api/types/vehicles';
import { isValidVehicleId } from '$lib/components/vehicles/vehicleFormat';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const vehicleId = isValidVehicleId(params.id);

  if (vehicleId === null) {
    return {
      invalidId: true as const,
      detail: null,
      parts: null,
      presence: null,
      selectedCharacter,
    };
  }

  const [detail, parts, presence] = await Promise.all([
    dashboardFetch<VehicleDetailResponse>(vehiclesEndpoints.detail(vehicleId, guid), locals),
    dashboardFetch<VehiclePartsResponse>(vehiclesEndpoints.parts(vehicleId, guid), locals),
    dashboardFetch<PresenceResponse>(presenceEndpoints.presence(guid), locals),
  ]);

  return {
    invalidId: false as const,
    detail,
    parts,
    presence,
    selectedCharacter,
  };
};

export const actions = {
  rename: async ({ cookies, locals, params, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const vehicleId = isValidVehicleId(params.id);
    if (vehicleId === null) {
      return fail(400, { action: 'rename' as const, error: 'not_found' });
    }
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rawAlias = formData.get('alias');
    const alias = typeof rawAlias === 'string' ? rawAlias.trim() : '';
    if (alias.length > 32) {
      return fail(422, { action: 'rename' as const, error: 'alias_too_long' });
    }

    const res = await dashboardRequest<VehicleDetailResponse>(
      vehiclesEndpoints.patch(vehicleId),
      locals,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          alias: alias.length > 0 ? alias : null,
          character_guid: characterGuid,
        }),
      },
    );

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'rename' as const,
        error: res.code ?? 'rename_failed',
      });
    }

    return {
      action: 'rename' as const,
      success: true as const,
      alias: res.data.alias,
    };
  },

  toggleRental: async ({ cookies, locals, params, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const vehicleId = isValidVehicleId(params.id);
    if (vehicleId === null) {
      return fail(400, { action: 'toggleRental' as const, error: 'not_found' });
    }
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rental = formData.get('rental') === 'true';

    const res = await dashboardRequest<ActionStatusResponse>(
      vehiclesEndpoints.toggleRental(vehicleId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rental, character_guid: characterGuid }),
      },
    );

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'toggleRental' as const,
        error: res.code ?? 'rental_toggle_failed',
      });
    }

    return {
      action: 'toggleRental' as const,
      success: true as const,
      rental: Boolean(res.data.rental ?? rental),
    };
  },

  despawn: async ({ cookies, locals, params }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const vehicleId = isValidVehicleId(params.id);
    if (vehicleId === null) {
      return fail(400, { action: 'despawn' as const, error: 'not_found' });
    }
    const characterGuid = await selectedCharacterGuid(locals, cookies);

    const res = await dashboardRequest<ActionStatusResponse>(
      vehiclesEndpoints.despawn(vehicleId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ character_guid: characterGuid }),
      },
    );

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'despawn' as const,
        error: res.code ?? 'despawn_failed',
      });
    }

    return {
      action: 'despawn' as const,
      success: true as const,
    };
  },
} satisfies Actions;
