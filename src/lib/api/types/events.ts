export type EventLegality = 'legal' | 'illegal';

export type EventControlAction = 'setup' | 'countdown' | 'grid' | 'staggered';

export type EventsTabId = 'club' | 'live' | 'past' | 'championships';

export type ScheduledEventStatus = 'upcoming' | 'active' | 'completed';

export interface EventTTClassSummary {
  id: number;
  name: string;
  max_hp: number;
}

export interface EventStandingPreview {
  position: number;
  character_name: string;
  character_guid: string | null;
  laps: number;
  section_index: number;
  finished: boolean;
  disqualified: boolean;
  net_time: number | null;
  best_lap_time: number | null;
  points?: number | null;
}

export interface LiveEventSummary {
  id: number;
  guid: string;
  name: string;
  state: number;
  state_label: string;
  start_time: string;
  last_updated: string;
  race_legality: EventLegality;
  track_name: string | null;
  num_laps: number;
  race_setup_hash: string | null;
  tt_class: EventTTClassSummary | null;
  scheduled_event_id: number | null;
  scheduled_event_name: string | null;
  owner_name: string | null;
  owner_guid: string | null;
  participant_count: number;
  is_owner: boolean;
  is_participating: boolean;
  top_standings: EventStandingPreview[];
}

export interface UpcomingEventSummary {
  id: number;
  name: string;
  status?: ScheduledEventStatus;
  start_time: string;
  end_time: string | null;
  description: string;
  time_trial: boolean;
  track_name: string | null;
  num_laps: number;
  race_setup_hash: string | null;
  championship: { id: number; name: string } | null;
  tt_class: EventTTClassSummary | null;
  allowed_vehicle_types?: string[];
  discord_event_id: string | null;
  discord_thread_id: string | null;
  discord_url: string | null;
}

export interface ScheduledEventSummary extends UpcomingEventSummary {
  status: ScheduledEventStatus;
  run_count: number;
  live_run_count: number;
  participant_count: number;
  winner_name: string | null;
  best_time: number | null;
  podium: EventStandingPreview[];
}

export interface PastEventSummary {
  id: number;
  guid: string;
  name: string;
  start_time: string;
  last_updated: string;
  race_legality: EventLegality;
  track_name: string | null;
  num_laps: number;
  scheduled_event_id: number | null;
  scheduled_event_name: string | null;
  participant_count: number;
  winner_name: string | null;
  best_time: number | null;
  best_lap_time: number | null;
  podium: EventStandingPreview[];
}

export interface ChampionshipSummary {
  id: number;
  name: string;
  description: string;
  discord_thread_id: string | null;
  event_count?: number;
}

export interface EventListResponse {
  live: LiveEventSummary[];
  upcoming: UpcomingEventSummary[];
  active_scheduled?: ScheduledEventSummary[];
  past_scheduled?: ScheduledEventSummary[];
  past: PastEventSummary[];
  championships: ChampionshipSummary[];
}

export interface EventTeamInfo {
  id: number;
  tag: string;
  name: string;
}

export interface EventResultRow {
  position: number;
  participant_id: number;
  character_id: number;
  character_name: string;
  character_guid: string | null;
  vehicle_key: string | null;
  vehicle_name?: string | null;
  net_time: number | null;
  total_time: number | null;
  best_lap: number | null;
  best_lap_time: number | null;
  lap_times: number[];
  gap_ms: number | null;
  laps: number;
  section_index: number;
  finished: boolean;
  disqualified: boolean;
  dnf: boolean;
  wrong_engine: boolean;
  wrong_vehicle: boolean;
  team: EventTeamInfo | null;
  game_event_id?: number | null;
  game_event_name?: string | null;
  attempts_count?: number;
  runs_count?: number;
  points?: number | null;
}

export interface ScheduledEventRunSummary {
  id: number;
  guid: string;
  name: string;
  state: number;
  state_label: string;
  start_time: string;
  last_updated: string;
  race_legality: EventLegality;
  track_name: string | null;
  num_laps: number;
  participant_count: number;
  winner_name: string | null;
  best_time: number | null;
  best_lap_time: number | null;
  podium: EventStandingPreview[];
}

export interface ScheduledEventDetailResponse {
  id: number;
  name: string;
  status: ScheduledEventStatus;
  start_time: string | null;
  end_time: string | null;
  description: string;
  time_trial: boolean;
  championship: { id: number; name: string } | null;
  tt_class: EventTTClassSummary | null;
  allowed_vehicle_types: string[];
  discord_event_id: string | null;
  discord_thread_id: string | null;
  discord_url: string | null;
  race_setup: EventRaceSetup | null;
  run_count: number;
  live_run_count: number;
  participant_count: number;
  fastest_lap: FastestLapSummary | null;
  rankings: EventResultRow[];
  runs: ScheduledEventRunSummary[];
}

export interface FastestLapSummary {
  character_name: string;
  character_guid: string | null;
  best_lap: number;
  vehicle_key: string | null;
  vehicle_name?: string | null;
}

export interface EventRaceSetup {
  track_name: string | null;
  num_laps: number;
  num_sections: number;
  hash: string | null;
  vehicles: string[];
  engines: string[];
  max_hp: number | null;
  tt_class_name: string | null;
  allowed_vehicle_types: string[];
  level_rules: Record<string, number>;
}

export interface EventScheduledEventSummary {
  id: number;
  name: string;
  start_time: string;
  end_time: string | null;
  description: string;
  time_trial: boolean;
  championship: { id: number; name: string } | null;
  discord_url: string | null;
}

export interface EventOwnerSummary {
  id: number;
  name: string;
  guid: string | null;
}

export interface EventDetailResponse {
  id: number;
  guid: string;
  name: string;
  state: number;
  state_label: string;
  start_time: string | null;
  last_updated: string | null;
  race_legality: EventLegality;
  can_control: boolean;
  is_owner: boolean;
  is_participating: boolean;
  owner: EventOwnerSummary | null;
  scheduled_event: EventScheduledEventSummary | null;
  race_setup: EventRaceSetup | null;
  participants: EventResultRow[];
}

export interface EventResultsResponse {
  event_id: number;
  event_name: string;
  state: number;
  race_legality: EventLegality;
  fastest_lap: FastestLapSummary | null;
  results: EventResultRow[];
}

export interface EventStandingsResponse {
  event_id: number;
  state: number;
  state_label: string;
  race_legality: EventLegality;
  fastest_lap: FastestLapSummary | null;
  standings: EventResultRow[];
  updated_at: string | null;
}

export interface EventLegalityResponse {
  status: string;
  event_id: number;
  race_legality: EventLegality;
  announced: boolean;
}

export interface ChampionshipPersonalStanding {
  total_points: number;
  player_id: string;
  character_name: string;
}

export interface ChampionshipTeamStanding {
  total_points: number;
  team_id: number | null;
  team_tag: string | null;
  team_name: string | null;
}

export interface EventControlResponse {
  status: string;
  action: EventControlAction;
  event_id: number;
  event_guid: string;
  detail: Record<string, unknown>;
}

export interface DashboardStreamSnapshot {
  active_rescue_count: number;
  active_event_count: number;
  character_name: string | null;
  character_guid: string | null;
  timestamp: string;
  event?: Record<string, unknown> | null;
}
