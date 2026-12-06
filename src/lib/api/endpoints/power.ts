export interface PowerSetupParams {
  vehicle?: string | null;
  engine?: string | null;
  intake?: string | null;
  turbo?: string | null;
  include_curve?: boolean;
}

export interface PowerRecommendParams {
  vehicle?: string | null;
  target_hp?: number | null;
  target_class?: string | null;
  branch?: string | null;
  category?: string | null;
  min_mass?: number | null;
  max_mass?: number | null;
  sort?: string | null;
  tolerance?: number | null;
  limit?: number | null;
}

function withParams(
  base: string,
  entries: [string, string | number | boolean | null | undefined][],
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of entries) {
    if (value === undefined || value === null || value === '') continue;
    qs.set(key, String(value));
  }
  const encoded = qs.toString();
  return encoded ? `${base}?${encoded}` : base;
}

export const powerEndpoints = {
  vehicles: (q?: string) => withParams('/dashboard/power/vehicles', [['q', q]]),
  parts: (vehicle?: string, category?: string) =>
    withParams('/dashboard/power/parts', [
      ['vehicle', vehicle],
      ['category', category],
    ]),
  setup: (params?: string | PowerSetupParams) => {
    if (typeof params === 'string' || params === undefined) {
      return withParams('/dashboard/power/setup', [['vehicle', params]]);
    }
    return withParams('/dashboard/power/setup', [
      ['vehicle', params.vehicle],
      ['engine', params.engine],
      ['intake', params.intake],
      ['turbo', params.turbo],
      ['include_curve', params.include_curve ? 'true' : undefined],
    ]);
  },
  recommend: (params?: string | PowerRecommendParams) => {
    if (typeof params === 'string' || params === undefined) {
      return withParams('/dashboard/power/recommend', [['vehicle', params]]);
    }
    return withParams('/dashboard/power/recommend', [
      ['vehicle', params.vehicle],
      ['target_hp', params.target_hp],
      ['target_class', params.target_class],
      ['branch', params.branch],
      ['category', params.category],
      ['min_mass', params.min_mass],
      ['max_mass', params.max_mass],
      ['sort', params.sort],
      ['tolerance', params.tolerance],
      ['limit', params.limit],
    ]);
  },
  version: () => '/dashboard/power/version',
} as const;
