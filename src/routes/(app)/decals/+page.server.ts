import { vehiclesEndpoints } from '$lib/api/endpoints/vehicles';
import type { ActionStatusResponse, DecalListResponse } from '$lib/api/types/vehicles';
import { isValidVehicleId } from '$lib/components/vehicles/vehicleFormat';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const decals = await dashboardFetch<DecalListResponse>(vehiclesEndpoints.decals(), locals);

  return {
    decals,
  };
};

export const actions = {
  deleteDecal: async ({ locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const formData = await request.formData();
    const rawId = formData.get('decal_id');
    const decalId = typeof rawId === 'string' ? isValidVehicleId(rawId) : null;
    if (decalId === null) {
      return fail(400, { action: 'deleteDecal' as const, error: 'not_found' });
    }

    const res = await dashboardRequest<ActionStatusResponse>(
      vehiclesEndpoints.deleteDecal(decalId),
      locals,
      { method: 'DELETE' },
    );

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'deleteDecal' as const,
        decalId,
        error: res.code ?? 'delete_failed',
      });
    }

    return {
      action: 'deleteDecal' as const,
      success: true as const,
      decalId,
    };
  },
} satisfies Actions;
