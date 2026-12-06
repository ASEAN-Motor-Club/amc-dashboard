export interface AdminSummaryCounts {
  players_total: number;
  characters_total: number;
  online_count: number | null;
  active_rescues: number;
  active_bounties: number;
  active_events: number;
  muted_characters: number;
  forced_names: number;
  recent_audits_24h: number;
}

export interface AdminAlert {
  id: string;
  severity: 'info' | 'warn' | 'danger' | string;
  title: string;
  detail: string;
  href?: string;
}

export interface AdminSummaryResponse {
  counts: AdminSummaryCounts;
  alerts: AdminAlert[];
}

export interface AdminPlayerCharacterSummary {
  id: number;
  guid: string | null;
  name: string;
  custom_name: string | null;
  no_teleport: boolean;
  online: boolean | null;
}

export interface AdminPlayerListItem {
  target_id: number;
  unique_id: number;
  discord_user_id: number | null;
  discord_name: string | null;
  forced_name: string | null;
  muted: boolean;
  muted_until: string | null;
  admin: boolean;
  online: boolean | null;
  online_character_guid: string | null;
  characters: AdminPlayerCharacterSummary[];
}

export interface AdminPlayersResponse {
  items: AdminPlayerListItem[];
}

export interface AdminWantedSummary {
  stars: number;
  wanted_remaining: number;
  bounty: number;
  origin: string | null;
}

export interface AdminPlayerDetailCharacter {
  id: number;
  guid: string | null;
  name: string;
  custom_name: string | null;
  forced_name: string | null;
  no_teleport: boolean;
  muted: boolean;
  banned: boolean;
  rp_mode: boolean;
  gov_employee: boolean;
  jailed: boolean;
  jailed_until: string | null;
  police_on_duty: boolean;
  wanted: AdminWantedSummary | null;
  online: boolean | null;
  last_online: string | null;
}

export interface AdminPlayerDetailResponse {
  target_id: number;
  unique_id: number;
  discord_user_id: number | null;
  discord_name: string | null;
  forced_name: string | null;
  muted: boolean;
  muted_until: string | null;
  admin: boolean;
  suspect: boolean;
  online: boolean | null;
  notes: string;
  characters: AdminPlayerDetailCharacter[];
}

export interface AdminCargoItem {
  vehicle: string;
  cargo_key: string;
  weight: number;
  delivery_id: number;
  payment: number;
  damage: number;
  empty_container: boolean;
}

export interface AdminCargoResponse {
  target_id: number;
  character_guid: string | null;
  in_vehicle: boolean;
  cargo: AdminCargoItem[];
}

export interface AdminActionStatusResponse {
  status: string;
  detail?: Record<string, unknown> | null;
}

export type AdminWorldKind = 'teleport_point' | 'garage' | 'fuel_pump' | 'dealership';

export interface AdminWorldTeleportPoint {
  id: number;
  name: string;
  x: number;
  y: number;
  z: number;
}

export interface AdminWorldGarage {
  id: number;
  notes: string;
  tag: string | null;
  hostname: string;
  spawn_on_restart: boolean;
  location: { X: number; Y: number; Z: number } | null;
}

export interface AdminWorldDealership {
  id: number;
  vehicle_key: string | null;
  x: number;
  y: number;
  z: number;
  yaw: number;
  spawn_on_restart: boolean;
  notes: string;
}

export interface AdminWorldFuelPump {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tag: string | null;
  notes: string;
}

export interface AdminWorldDeliveryPoint {
  guid: string;
  name: string;
  type: string;
  trade_role: string;
}

export interface AdminWorldAssets {
  teleport_points: AdminWorldTeleportPoint[];
  garages: AdminWorldGarage[];
  dealerships: AdminWorldDealership[];
  fuel_pumps: AdminWorldFuelPump[];
  delivery_points: AdminWorldDeliveryPoint[];
  spawnable_kinds: AdminWorldKind[];
}

export interface AdminWorldResponse {
  assets: AdminWorldAssets;
}

export interface AdminJobPostingConfig {
  posting_rate_multiplier: number;
  target_success_rate: number;
  min_multiplier: number;
  max_multiplier: number;
  min_active_jobs: number;
  max_posts_per_tick: number;
  treasury_sensitivity: number;
  treasury_cap_ratio: number;
  treasury_reserve_days: number;
  auto_treasury_equilibrium: boolean;
  activity_target_jobs_per_day: number;
  activity_sensitivity: number;
  activity_min_multiplier: number;
  activity_max_multiplier: number;
  trade_priority_enabled: boolean;
  trade_boost_multiplier: number;
  trade_suppress_multiplier: number;
  storage_urgency_weight: number;
}

export interface AdminBankPolicyConfig {
  daily_interest_rate: number;
  gov_salary_multiplier: number;
  wealth_tax_multiplier: number;
}

export interface AdminWantedConfig {
  police_required: boolean;
  markwanted_ttl_minutes: number;
}

export interface AdminEconomyResponse {
  job_posting: AdminJobPostingConfig;
  bank_policy: AdminBankPolicyConfig;
  wanted: AdminWantedConfig;
}

export interface AdminAuditEntry {
  id: number;
  actor_player_id: number;
  actor_name: string;
  action: string;
  target_kind: string;
  target_id: string;
  outcome: string;
  detail: Record<string, unknown>;
  request_id: string;
  created_at: string;
}

export interface AdminAuditResponse {
  items: AdminAuditEntry[];
}
