import type { Capabilities } from '$lib/types';

export interface LoansResponse {
  character_guid: string | null;
  loan_balance: number;
  history: Record<string, unknown>[];
}

export interface SessionEntryOut {
  id: number;
  login_at: string | null;
  logout_at: string | null;
  duration_seconds: number | null;
  active: boolean;
  host: string;
  plausible: boolean;
}

export interface SessionsResponse {
  character_guid: string | null;
  character_name: string | null;
  days: number;
  count: number;
  total_seconds: number;
  sessions: SessionEntryOut[];
}

export interface CharacterLevelsOut {
  driver: number;
  bus: number;
  taxi: number;
  police: number;
  truck: number;
  wrecker: number;
  racer: number;
  gov: number;
}

export interface CharacterFlagsOut {
  is_gov_employee: boolean;
  gov_employee_until: string | null;
  police_on_duty: boolean;
  rp_mode: boolean;
  reject_ubi: boolean;
  no_teleport: boolean;
  exclusive_progression: boolean | null;
  is_wanted: boolean;
  wanted_stars: number;
  is_jailed: boolean;
  jailed_until: string | null;
  is_name_locked: boolean;
  forced_name: string | null;
  guild_abbreviation: string | null;
  guild_name: string | null;
}

export interface CharacterTotalsOut {
  bank_balance: number;
  loan_balance: number;
  credit_score: number;
  credit_label: string;
  cash: number | null;
  total_donations: number;
  gov_contributions: number;
  police_confiscated_total: number;
  criminal_score: number;
  respect: number;
  deliveries_count: number;
  deliveries_payment: number;
  deliveries_subsidy: number;
  total_session_seconds: number;
  saving_rate: number;
  loan_repayment_rate: number;
}

export interface RenamePolicyOut {
  max_length: number;
  locked: boolean;
  forced_name: string | null;
  cooldown_seconds: number;
  cooldown_remaining_seconds: number;
}

export interface CharacterSheetResponse {
  character_guid: string | null;
  character_name: string | null;
  name: string | null;
  custom_name: string | null;
  last_online: string | null;
  last_vehicle_key: string | null;
  levels: CharacterLevelsOut;
  flags: CharacterFlagsOut;
  totals: CharacterTotalsOut;
  rename_policy: RenamePolicyOut;
}

export interface CharacterLocationResponse {
  character_guid: string | null;
  character_name: string | null;
  x: number | null;
  y: number | null;
  z: number | null;
  zone: string | null;
  region: string | null;
  nearest_point: string | null;
  nearest_point_distance_m: number | null;
  vehicle_key: string | null;
  timestamp: string | null;
}

export interface CargoSummaryOut {
  cargo: string;
  count: number;
  quantity: number;
  payment: number;
  subsidy: number;
  total_earnings: number;
}

export interface DailySummaryOut {
  date: string;
  count: number;
  quantity: number;
  payment: number;
  subsidy: number;
  total_earnings: number;
}

export interface DeliverySummaryTotalsOut {
  count: number;
  quantity: number;
  payment: number;
  subsidy: number;
  total_earnings: number;
}

export interface DeliveriesSummaryResponse {
  character_guid: string | null;
  character_name: string | null;
  days: number;
  totals: DeliverySummaryTotalsOut;
  by_cargo: CargoSummaryOut[];
  by_day: DailySummaryOut[];
}

export interface CharacterRenameResponse {
  status: string;
  character_guid: string | null;
  old_name: string;
  name: string;
  custom_name: string | null;
  online: boolean;
  mod_notified: boolean;
}

export interface LanguageOptionOut {
  code: string;
  label: string;
}

export interface AccountCharacterOut {
  id: number;
  guid: string | null;
  name: string;
  custom_name: string | null;
  last_online: string | null;
  driver_level: number | null;
  is_gov_employee: boolean;
  rp_mode: boolean;
  reject_ubi: boolean;
  saving_rate: number;
  loan_repayment_rate: number;
}

export interface PlayerAccountResponse {
  player_id: number;
  language: string;
  language_label: string;
  available_languages: LanguageOptionOut[];
  discord_user_id: string | null;
  discord_name: string | null;
  verified: boolean;
  member: boolean;
  social_score: number;
  login_streak: number;
  job_streak: number;
  longest_job_streak: number;
  forced_name: string | null;
  characters: AccountCharacterOut[];
  capabilities: Capabilities;
}

export interface BankPreviewResponse {
  confirm_token: string;
  fee: number;
  net_amount: number;
}
