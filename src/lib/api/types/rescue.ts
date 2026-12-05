export interface RescueBoardResponse {
  open_rescues: Record<string, unknown>[];
  cooldown_remaining_seconds: number;
}

export interface PoliceBoardResponse {
  wanted: Record<string, unknown>[];
  stats: Record<string, unknown>;
  shifts: Record<string, unknown>[];
}
