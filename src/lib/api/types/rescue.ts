export interface RefuelStatus {
  in_vehicle: boolean;
  fuel_now: number | null;
  capacity: number | null;
  litres_needed: number;
  fuel_label: 'gasoline' | 'diesel' | 'electric' | string | null;
  billed_rate: number | null;
  call_out: number;
  estimated_fee: number;
  bank_balance: number;
  can_afford: boolean;
  rp_blocked: boolean;
  already_full: boolean;
}

export interface RepairStatus {
  in_active_event: boolean;
  active_event_id: number | null;
  active_event_name: string | null;
  countdown_active: boolean;
}

export interface AssistanceStatusResponse {
  character_guid: string | null;
  character_name: string | null;
  online: boolean;
  rp_mode: boolean;
  rp_disable_unlock_at: string | null;
  rp_cooldown_remaining_minutes: number;
  open_rescues_count: number;
  rescue_cooldown_remaining_seconds: number;
  cooldown_remaining_seconds: number;
  refuel: RefuelStatus;
  repair: RepairStatus;
}

export interface RescueResponder {
  player_id: number;
  name: string;
}

export interface RescueLocation {
  x: number;
  y: number;
  z: number;
}

export interface RescueBoardItem {
  id: number;
  timestamp: string;
  character_guid: string | null;
  character_name: string;
  message: string;
  location: RescueLocation | null;
  responder_count: number;
  responders: RescueResponder[];
  responded_by_me: boolean;
  is_own: boolean;
  expires_at: string;
}

export interface RescueBoardResponse {
  open_rescues: RescueBoardItem[];
  cooldown_remaining_seconds: number;
}

export interface RescueCreateResponse {
  status: string;
  rescue_id: number;
  cooldown_remaining_seconds: number;
}

export interface RescueRespondResponse {
  status: string;
  rescue_id: number;
}

export interface RefuelDispatchResponse {
  status: string;
  litres: number;
  estimated_seconds: number;
  fee: number;
  fuel_label: string;
}

export interface RepairDispatchResponse {
  status: string;
  countdown_seconds: number;
}

export interface RpModeResponse {
  status: string;
  rp_mode: boolean;
  unlock_at?: string | null;
}

export interface PoliceDutyResponse {
  status: string;
  on_duty: boolean;
}

export interface PoliceWantedItem {
  id: number;
  character_guid: string | null;
  character_name: string;
  stars: number;
  wanted_remaining: number;
  bounty: number;
  origin: string;
  online: boolean;
  created_at: string;
}

export interface PoliceStats {
  police_level: number;
  confiscated_total: number;
  next_level_at: number;
  active_officers_count: number;
  on_duty: boolean;
  is_admin: boolean;
  patrols_7d: number;
  penalties_7d: number;
  confiscations_count: number;
  confiscations_amount: number;
  active_wanted_count: number;
  total_active_bounty: number;
}

export interface PoliceShiftItem {
  id: number;
  character_name: string;
  started_at: string;
  ended_at: string | null;
  active: boolean;
  duration_seconds: number;
}

export interface PoliceBoardResponse {
  character_guid: string | null;
  character_name: string | null;
  wanted: PoliceWantedItem[];
  stats: PoliceStats;
  shifts: PoliceShiftItem[];
}

export interface RefuelQuoteResponse {
  character_guid: string | null;
  cost: number;
  fuel_needed: number;
  can_refuel: boolean;
  reason?: string | null;
}
