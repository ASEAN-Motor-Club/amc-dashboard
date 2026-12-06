import { error, fail, redirect } from '@sveltejs/kit';
import { adminEndpoints } from '$lib/api/endpoints/admin';
import type {
  AdminActionStatusResponse,
  AdminWorldKind,
  AdminWorldResponse,
} from '$lib/api/types/admin';
import {
  enforceAdminLoadResult,
  isAdminGate404,
  requireAdminOr404,
} from '$lib/components/admin/adminServer';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import type { Actions, PageServerLoad } from './$types';

const ALLOWED_KINDS = new Set<AdminWorldKind>([
  'teleport_point',
  'garage',
  'fuel_pump',
  'dealership',
]);

export const load: PageServerLoad = async ({ locals }) => {
  await requireAdminOr404(locals);
  const worldRes = await dashboardFetch<AdminWorldResponse>(adminEndpoints.world(), locals);
  return {
    world: enforceAdminLoadResult(worldRes),
  };
};

export const actions = {
  spawn: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const kind = String(formData.get('kind') ?? '').trim() as AdminWorldKind;
    if (!ALLOWED_KINDS.has(kind)) {
      return fail(422, { action: 'spawn', error: 'invalid_world_kind' });
    }

    const x = Number(formData.get('x'));
    const y = Number(formData.get('y'));
    const z = Number(formData.get('z'));
    const yaw = Number(formData.get('yaw') ?? 0);
    if (
      formData.get('x') === '' ||
      formData.get('y') === '' ||
      formData.get('z') === '' ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(z) ||
      !Number.isFinite(yaw)
    ) {
      return fail(422, { action: 'spawn', error: 'invalid_coordinates' });
    }

    const params: Record<string, unknown> = { x, y, z, yaw };
    if (kind === 'teleport_point') {
      const name = String(formData.get('name') ?? '').trim();
      if (!name || name.length > 20) {
        return fail(422, { action: 'spawn', error: 'invalid_name' });
      }
      params.name = name;
    } else if (kind === 'dealership') {
      const vehicleKey = String(formData.get('vehicle_key') ?? '').trim();
      if (!vehicleKey) {
        return fail(422, { action: 'spawn', error: 'invalid_vehicle_key' });
      }
      params.vehicle_key = vehicleKey;
    } else {
      params.notes = String(formData.get('notes') ?? '')
        .trim()
        .slice(0, 200);
    }

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.worldSpawn(),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, params }),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      if (isAdminGate404(res)) throw error(404, 'Not found');
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, { action: 'spawn', error: res.code ?? 'spawn_failed' });
    }
    return { action: 'spawn', ok: true, message: `Spawned ${kind}.` };
  },

  remove: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const kind = String(formData.get('kind') ?? '').trim() as AdminWorldKind;
    if (!ALLOWED_KINDS.has(kind)) {
      return fail(422, { action: 'remove', error: 'invalid_world_kind' });
    }

    const assetId = Number(formData.get('asset_id'));
    if (!Number.isInteger(assetId) || assetId <= 0) {
      return fail(422, { action: 'remove', error: 'invalid_asset_id' });
    }

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.worldRemove(),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, asset_id: assetId }),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      if (isAdminGate404(res)) throw error(404, 'Not found');
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, { action: 'remove', error: res.code ?? 'remove_failed' });
    }
    return { action: 'remove', ok: true, message: `Removed ${kind} #${assetId}.` };
  },
} satisfies Actions;
