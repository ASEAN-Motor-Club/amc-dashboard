import { adminEndpoints } from '$lib/api/endpoints/admin';
import type { AdminAuditResponse, AdminSummaryResponse } from '$lib/api/types/admin';
import { enforceAdminLoadResult, requireAdminOr404 } from '$lib/components/admin/adminServer';
import { dashboardFetch } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  await requireAdminOr404(locals);

  const tab = url.searchParams.get('tab') === 'audit' ? 'audit' : 'overview';
  const action = (url.searchParams.get('action') ?? '').trim();
  const outcome = (url.searchParams.get('outcome') ?? '').trim();
  const rawLimit = Number(url.searchParams.get('limit') ?? '50');
  const limit = Number.isInteger(rawLimit) ? Math.max(1, Math.min(200, rawLimit)) : 50;

  const [summaryRes, auditRes] = await Promise.all([
    dashboardFetch<AdminSummaryResponse>(adminEndpoints.summary(), locals),
    dashboardFetch<AdminAuditResponse>(adminEndpoints.audit({ limit, action, outcome }), locals),
  ]);

  return {
    tab,
    filters: { action, outcome, limit },
    summary: enforceAdminLoadResult(summaryRes),
    audit: enforceAdminLoadResult(auditRes),
  };
};
