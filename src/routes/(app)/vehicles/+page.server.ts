import { presenceEndpoints } from '$lib/api/endpoints/presence';
import { vehiclesEndpoints } from '$lib/api/endpoints/vehicles';
import type { PresenceResponse } from '$lib/api/types/presence';
import type { ActionStatusResponse, VehicleListResponse } from '$lib/api/types/vehicles';
import { isValidVehicleId } from '$lib/components/vehicles/vehicleFormat';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;

  const [vehicles, presence] = await Promise.all([
    dashboardFetch<VehicleListResponse>(vehiclesEndpoints.list(guid), locals),
    dashboardFetch<PresenceResponse>(presenceEndpoints.presence(guid), locals),
  ]);

  return {
    vehicles,
    presence,
    selectedCharacter,
  };
};

export const actions = {
  toggleRental: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rawId = formData.get('vehicle_id');
    const vehicleId = typeof rawId === 'string' ? isValidVehicleId(rawId) : null;
    if (vehicleId === null) {
      return fail(400, { action: 'toggleRental' as const, error: 'not_found' });
    }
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
        vehicleId,
        error: res.code ?? 'rental_toggle_failed',
      });
    }

    return {
      action: 'toggleRental' as const,
      success: true as const,
      vehicleId,
      rental: Boolean(res.data.rental ?? rental),
    };
  },

  despawn: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rawId = formData.get('vehicle_id');
    const vehicleId = typeof rawId === 'string' ? isValidVehicleId(rawId) : null;
    if (vehicleId === null) {
      return fail(400, { action: 'despawn' as const, error: 'not_found' });
    }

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
        vehicleId,
        error: res.code ?? 'despawn_failed',
      });
    }

    return {
      action: 'despawn' as const,
      success: true as const,
      vehicleId,
    };
  },
} satisfies Actions;
