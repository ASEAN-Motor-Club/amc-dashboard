export const STATUS_WINDOW_OPTIONS = [1, 6, 24, 72] as const;
export type StatusWindowHours = (typeof STATUS_WINDOW_OPTIONS)[number];

export interface ServerStatusSample {
  timestamp: string;
  num_players: number;
  fps: number;
  used_memory: number;
  fd_total: number | null;
  fd_max_num: number | null;
}

export interface ActivePlayer {
  name: string;
  unique_id: string;
}

export interface ActiveWorldEvent {
  name?: string;
  event_guid?: string;
  state?: number;
  race_setup?: {
    name?: string;
  } | null;
  participants?: unknown[];
}

export interface LiveGameEventSummary {
  id: number;
  name: string;
  state: number;
  state_label: string;
  participant_count?: number;
}
