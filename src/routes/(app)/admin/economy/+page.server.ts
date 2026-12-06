import { error, fail, redirect } from '@sveltejs/kit';
import { adminEndpoints } from '$lib/api/endpoints/admin';
import type { AdminActionStatusResponse, AdminEconomyResponse } from '$lib/api/types/admin';
import {
  enforceAdminLoadResult,
  isAdminGate404,
  parseEconomyFormData,
  requireAdminOr404,
} from '$lib/components/admin/adminServer';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  await requireAdminOr404(locals);
  const economyRes = await dashboardFetch<AdminEconomyResponse>(adminEndpoints.economy(), locals);
  return {
    economy: enforceAdminLoadResult(economyRes),
  };
};

export const actions = {
  update: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const parsed = parseEconomyFormData(formData);
    if (parsed.error || !parsed.updates) {
      return fail(422, { action: 'update', error: parsed.error ?? 'invalid_economy_value' });
    }

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.economy(),
      locals,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ updates: parsed.updates }),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      if (isAdminGate404(res)) throw error(404, 'Not found');
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, { action: 'update', error: res.code ?? 'economy_update_failed' });
    }

    return {
      action: 'update',
      ok: true,
      message: 'Economy configuration updated.',
    };
  },
} satisfies Actions;
