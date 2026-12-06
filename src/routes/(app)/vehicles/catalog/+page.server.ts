import { vehiclesEndpoints } from '$lib/api/endpoints/vehicles';
import type { VehicleCatalogResponse } from '$lib/api/types/vehicles';
import { dashboardFetch } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const catalog = await dashboardFetch<VehicleCatalogResponse>(vehiclesEndpoints.catalog(), locals);

  return {
    catalog,
  };
};
