import { error, redirect } from '@sveltejs/kit';
import type { DashboardRequestResult, DashboardResult, RequestLocals } from '$lib/server/api';
import type { MeLoader } from '$lib/server/me';

export interface AdminLocals extends RequestLocals {
  me: MeLoader;
}

export async function requireAdminOr404(locals: AdminLocals): Promise<void> {
  const me = await locals.me();
  if (me.state !== 'ok' || me.data.capabilities?.admin !== true) {
    throw error(404, 'Not found');
  }
}

export function enforceAdminLoadResult<T>(res: DashboardResult<T>): DashboardResult<T> {
  if (res.state === 'unauthorized') {
    redirect(302, '/auth/login');
  }
  if (res.state === 'error' && res.status === 404 && (!res.code || res.code === 'not_found')) {
    throw error(404, 'Not found');
  }
  return res;
}

export function isAdminGate404(res: DashboardRequestResult<unknown>): boolean {
  return res.state === 'error' && res.status === 404 && (!res.code || res.code === 'not_found');
}

const ADMIN_ERROR_MESSAGES: Record<string, string> = {
  player_not_found: 'Target player was not found.',
  character_not_found: 'Target player has no character for this action.',
  offline: 'Player is currently offline; this action requires an active online session.',
  mod_unavailable: 'Game mod server is currently unreachable or unconfigured.',
  teleport_point_not_found: 'No public teleport point matched that name.',
  teleport_failed: 'Game mod server rejected or failed the teleport request.',
  invalid_location: 'Provide either a teleport point name or finite X/Y/Z coordinates.',
  invalid_coordinates: 'Coordinates must be finite numbers.',
  invalid_name: 'Name must be non-empty and within length limits.',
  invalid_duration: 'Mute duration must be between 1 and 525,600 minutes.',
  invalid_stars: 'Wanted stars must be an integer from 0 to 5.',
  invalid_world_kind: 'Unsupported world asset kind.',
  invalid_asset_id: 'Asset ID must be a positive integer.',
  invalid_vehicle_key: 'Unknown dealership vehicle key.',
  already_exists: 'A public teleport point with that name already exists.',
  asset_not_found: 'World asset was not found.',
  empty_updates: 'No valid configuration changes were supplied.',
  unknown_economy_field: 'One or more economy fields are not editable.',
  invalid_economy_value: 'One or more economy values are out of bounds or invalid.',
};

export function adminErrorMessage(code: string | undefined, fallback = 'Action failed.'): string {
  if (!code) return fallback;
  return ADMIN_ERROR_MESSAGES[code] ?? `${fallback} (${code})`;
}

export interface EconomyFieldMeta {
  section: 'job_posting' | 'bank_policy' | 'wanted';
  key: string;
  label: string;
  type: 'float' | 'int' | 'bool';
  min?: number;
  max?: number;
  step?: string;
  description: string;
}

export const ECONOMY_FIELD_META: readonly EconomyFieldMeta[] = [
  {
    section: 'job_posting',
    key: 'posting_rate_multiplier',
    label: 'Posting rate multiplier',
    type: 'float',
    min: 0,
    max: 10,
    step: '0.05',
    description: 'Global multiplier on delivery job posting rate (0.0 – 10.0).',
  },
  {
    section: 'job_posting',
    key: 'target_success_rate',
    label: 'Target success rate',
    type: 'float',
    min: 0.05,
    max: 1,
    step: '0.01',
    description: 'Target completion ratio (0.05 – 1.0).',
  },
  {
    section: 'job_posting',
    key: 'min_multiplier',
    label: 'Adaptive min multiplier',
    type: 'float',
    min: 0.1,
    max: 5,
    step: '0.05',
    description: 'Minimum adaptive multiplier (0.1 – 5.0).',
  },
  {
    section: 'job_posting',
    key: 'max_multiplier',
    label: 'Adaptive max multiplier',
    type: 'float',
    min: 0.1,
    max: 10,
    step: '0.05',
    description: 'Maximum adaptive multiplier (0.1 – 10.0, >= min).',
  },
  {
    section: 'job_posting',
    key: 'min_active_jobs',
    label: 'Min active jobs',
    type: 'int',
    min: 0,
    max: 100,
    step: '1',
    description: 'Floor on active board jobs (0 – 100).',
  },
  {
    section: 'job_posting',
    key: 'max_posts_per_tick',
    label: 'Max posts per tick',
    type: 'int',
    min: 1,
    max: 50,
    step: '1',
    description: 'Maximum jobs posted per worker tick (1 – 50).',
  },
  {
    section: 'job_posting',
    key: 'treasury_sensitivity',
    label: 'Treasury sensitivity',
    type: 'float',
    min: 0,
    max: 10,
    step: '0.1',
    description: 'Steepness of treasury-driven scaling (0.0 – 10.0).',
  },
  {
    section: 'job_posting',
    key: 'treasury_cap_ratio',
    label: 'Treasury cap ratio',
    type: 'float',
    min: 1,
    max: 20,
    step: '0.1',
    description: 'Equilibrium ratio where above-target cap reaches 2.0x (1.0 – 20.0).',
  },
  {
    section: 'job_posting',
    key: 'treasury_reserve_days',
    label: 'Treasury reserve days',
    type: 'int',
    min: 1,
    max: 90,
    step: '1',
    description: 'Days of median expenses held as reserve target (1 – 90).',
  },
  {
    section: 'job_posting',
    key: 'auto_treasury_equilibrium',
    label: 'Auto treasury equilibrium',
    type: 'bool',
    description: 'Automatically calibrate treasury equilibrium daily.',
  },
  {
    section: 'job_posting',
    key: 'activity_target_jobs_per_day',
    label: 'Activity target jobs/day',
    type: 'int',
    min: 1,
    max: 500,
    step: '1',
    description: 'Rolling 24h job target for 1.0x payout (1 – 500).',
  },
  {
    section: 'job_posting',
    key: 'activity_sensitivity',
    label: 'Activity sensitivity',
    type: 'float',
    min: 0,
    max: 5,
    step: '0.05',
    description: 'Inverse activity homeostasis response (0.0 – 5.0).',
  },
  {
    section: 'job_posting',
    key: 'activity_min_multiplier',
    label: 'Activity min multiplier',
    type: 'float',
    min: 0.1,
    max: 2,
    step: '0.05',
    description: 'Floor on activity payout multiplier (0.1 – 2.0).',
  },
  {
    section: 'job_posting',
    key: 'activity_max_multiplier',
    label: 'Activity max multiplier',
    type: 'float',
    min: 0.5,
    max: 5,
    step: '0.05',
    description: 'Ceiling on activity payout multiplier (0.5 – 5.0, >= min).',
  },
  {
    section: 'job_posting',
    key: 'trade_priority_enabled',
    label: 'Trade priority enabled',
    type: 'bool',
    description: 'Rebalance import/export templates toward trade balance.',
  },
  {
    section: 'job_posting',
    key: 'trade_boost_multiplier',
    label: 'Trade boost multiplier',
    type: 'float',
    min: 1,
    max: 10,
    step: '0.1',
    description: 'Favored trade side max multiplier (1.0 – 10.0).',
  },
  {
    section: 'job_posting',
    key: 'trade_suppress_multiplier',
    label: 'Trade suppress multiplier',
    type: 'float',
    min: 0,
    max: 1,
    step: '0.05',
    description: 'Discouraged trade side min multiplier (0.0 – 1.0).',
  },
  {
    section: 'job_posting',
    key: 'storage_urgency_weight',
    label: 'Storage urgency weight',
    type: 'float',
    min: 0,
    max: 10,
    step: '0.1',
    description: 'Extra weight multiplier from storage urgency (0.0 – 10.0).',
  },
  {
    section: 'bank_policy',
    key: 'daily_interest_rate',
    label: 'Daily interest rate',
    type: 'float',
    min: 0,
    max: 0.25,
    step: '0.001',
    description: 'Nominal daily bank interest fraction (0.0 – 0.25, e.g. 0.022 = 2.2%).',
  },
  {
    section: 'bank_policy',
    key: 'gov_salary_multiplier',
    label: 'Gov salary multiplier',
    type: 'float',
    min: 0,
    max: 10,
    step: '0.1',
    description: 'UBI multiplier for government & police salary (0.0 – 10.0).',
  },
  {
    section: 'bank_policy',
    key: 'wealth_tax_multiplier',
    label: 'Wealth tax multiplier',
    type: 'float',
    min: 0,
    max: 10,
    step: '0.1',
    description: 'Global multiplier applied to wealth tax (0.0 – 10.0; 0 disables).',
  },
  {
    section: 'wanted',
    key: 'police_required',
    label: 'Police required for wanted',
    type: 'bool',
    description: 'When enabled, organic wanted triggers require effective police on duty.',
  },
  {
    section: 'wanted',
    key: 'markwanted_ttl_minutes',
    label: 'Mark-wanted TTL (minutes)',
    type: 'int',
    min: 1,
    max: 1440,
    step: '1',
    description: 'How long /markwanted stays armed before expiring (1 – 1440 min).',
  },
];

export function parseEconomyFormData(formData: FormData): {
  updates?: Record<string, number | boolean>;
  error?: string;
} {
  const updates: Record<string, number | boolean> = {};

  for (const meta of ECONOMY_FIELD_META) {
    if (meta.type === 'bool') {
      const present = formData.get(`has_${meta.key}`);
      if (present === null) continue;
      updates[meta.key] = formData.get(meta.key) === 'on' || formData.get(meta.key) === 'true';
      continue;
    }

    const raw = formData.get(meta.key);
    if (raw === null || String(raw).trim() === '') continue;
    const num = Number(String(raw).trim());
    if (!Number.isFinite(num)) {
      return { error: 'invalid_economy_value' };
    }
    if (meta.type === 'int' && !Number.isInteger(num)) {
      return { error: 'invalid_economy_value' };
    }
    if (meta.min !== undefined && num < meta.min) {
      return { error: 'invalid_economy_value' };
    }
    if (meta.max !== undefined && num > meta.max) {
      return { error: 'invalid_economy_value' };
    }
    updates[meta.key] = num;
  }

  if (
    typeof updates.min_multiplier === 'number' &&
    typeof updates.max_multiplier === 'number' &&
    updates.min_multiplier > updates.max_multiplier
  ) {
    return { error: 'invalid_economy_value' };
  }
  if (
    typeof updates.activity_min_multiplier === 'number' &&
    typeof updates.activity_max_multiplier === 'number' &&
    updates.activity_min_multiplier > updates.activity_max_multiplier
  ) {
    return { error: 'invalid_economy_value' };
  }

  if (Object.keys(updates).length === 0) {
    return { error: 'empty_updates' };
  }
  return { updates };
}
