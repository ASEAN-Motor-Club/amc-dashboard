import { powerEndpoints } from '$lib/api/endpoints/power';
import type {
  PowerPartsResponse,
  PowerRecommendResponse,
  PowerSetupResponse,
  PowerVehiclesResponse,
  PowerVersionResponse,
} from '$lib/api/types/power';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

function optionalTrimmed(raw: FormDataEntryValue | null): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed ? trimmed : undefined;
}

function optionalNumber(raw: FormDataEntryValue | null): number | undefined {
  const s = optionalTrimmed(raw);
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : Number.NaN;
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const requestedVehicle = url.searchParams.get('vehicle')?.trim() || undefined;
  const requestedEngine = url.searchParams.get('engine')?.trim() || undefined;

  const [vehicles, parts, version] = await Promise.all([
    dashboardFetch<PowerVehiclesResponse>(powerEndpoints.vehicles(), locals),
    dashboardFetch<PowerPartsResponse>(powerEndpoints.parts(requestedVehicle), locals),
    dashboardFetch<PowerVersionResponse>(powerEndpoints.version(), locals),
  ]);

  let initialSetup: PowerSetupResponse | null = null;
  if (parts.state === 'ok') {
    const defaultEngine = requestedEngine ?? parts.data.default_engine ?? parts.data.engines[0]?.id;
    if (defaultEngine) {
      const setupRes = await dashboardFetch<PowerSetupResponse>(
        powerEndpoints.setup({
          vehicle: parts.data.vehicle ?? requestedVehicle,
          engine: defaultEngine,
          include_curve: true,
        }),
        locals,
      );
      if (setupRes.state === 'ok') {
        initialSetup = setupRes.data;
      }
    }
  }

  return {
    vehicles,
    parts,
    version,
    initialSetup,
  };
};

export const actions = {
  setup: async ({ locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');

    const formData = await request.formData().catch(() => new FormData());
    const vehicle = optionalTrimmed(formData.get('vehicle'));
    const engine = optionalTrimmed(formData.get('engine'));
    const intake = optionalTrimmed(formData.get('intake'));
    const turbo = optionalTrimmed(formData.get('turbo'));

    if (!vehicle && !engine) {
      return fail(422, {
        action: 'setup' as const,
        error: 'vehicle_or_engine_required',
      });
    }

    const res = await dashboardRequest<PowerSetupResponse>(
      powerEndpoints.setup({
        vehicle,
        engine,
        intake,
        turbo,
        include_curve: true,
      }),
      locals,
    );

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'setup' as const,
        error: res.code ?? 'setup_failed',
      });
    }

    return {
      action: 'setup' as const,
      success: true as const,
      setup: res.data,
    };
  },

  recommend: async ({ locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');

    const formData = await request.formData().catch(() => new FormData());
    const targetMode = optionalTrimmed(formData.get('target_mode')) ?? 'hp';
    const targetClass =
      targetMode === 'class' ? optionalTrimmed(formData.get('target_class')) : undefined;
    const targetHp = targetMode === 'class' ? undefined : optionalNumber(formData.get('target_hp'));
    const branch = optionalTrimmed(formData.get('branch'));
    const category = optionalTrimmed(formData.get('category'));
    const minMass = optionalNumber(formData.get('min_mass'));
    const maxMass = optionalNumber(formData.get('max_mass'));
    const sort = optionalTrimmed(formData.get('sort')) ?? 'closeness';

    if (targetMode === 'class' && !targetClass) {
      return fail(422, {
        action: 'recommend' as const,
        error: 'target_hp_or_class_required',
      });
    }
    if (targetMode !== 'class' && (targetHp === undefined || Number.isNaN(targetHp))) {
      return fail(422, {
        action: 'recommend' as const,
        error: 'invalid_target_hp',
      });
    }
    if (
      (minMass !== undefined && Number.isNaN(minMass)) ||
      (maxMass !== undefined && Number.isNaN(maxMass))
    ) {
      return fail(422, {
        action: 'recommend' as const,
        error: 'invalid_weight_filter',
      });
    }

    const res = await dashboardRequest<PowerRecommendResponse>(
      powerEndpoints.recommend({
        target_hp: targetHp,
        target_class: targetClass,
        branch,
        category,
        min_mass: minMass,
        max_mass: maxMass,
        sort,
        limit: 15,
      }),
      locals,
    );

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'recommend' as const,
        error: res.code ?? 'recommend_failed',
      });
    }

    return {
      action: 'recommend' as const,
      success: true as const,
      recommend: res.data,
    };
  },
} satisfies Actions;
