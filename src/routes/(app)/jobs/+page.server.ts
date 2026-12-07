import { characterPath, dashboardFetch } from '$lib/server/api';
import type { ActiveJobOut, JobsResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export type ActiveJobExtended = ActiveJobOut;

export interface JobSubsidyOut {
  id: number;
  name: string;
  priority: number;
  reward_type: string;
  reward_value: number;
  requires_on_time: boolean;
  scales_with_damage: boolean;
  cargos: string[];
  sources: string[];
  destinations: string[];
}

export interface JobTemplateOut {
  id: number;
  name: string;
  default_quantity: number;
  bonus_multiplier: number;
  completion_bonus: number;
  rp_mode: boolean;
  duration_hours: number;
  success_score: number;
  lifetime_completions: number;
  lifetime_expirations: number;
}

export interface JobsPageResponse extends JobsResponse {
  active: ActiveJobExtended[];
  treasury_balance?: number;
  treasury_multiplier?: number;
  treasury_equilibrium?: number;
  convoy_bonus_enabled?: boolean;
  convoy_min_rate?: number;
  convoy_max_rate?: number;
  convoy_window_minutes?: number;
  subsidies?: JobSubsidyOut[];
  templates?: JobTemplateOut[];
}

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  return {
    jobs: await dashboardFetch<JobsPageResponse>(
      characterPath('/dashboard/jobs', selectedCharacter?.guid ?? null),
      locals,
    ),
  };
};
