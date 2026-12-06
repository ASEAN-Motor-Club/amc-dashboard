export interface RescueBoardResponse {
  open_rescues: Record<string, unknown>[];
  cooldown_remaining_seconds: number;
}

export interface PoliceBoardResponse {
  wanted: Record<string, unknown>[];
  stats: Record<string, unknown>;
  shifts: Record<string, unknown>[];
}

export interface AssistanceStatusResponse {
  character_guid: string | null;
  online: boolean;
  in_vehicle: boolean;
  cooldown_remaining_seconds: number;
}

export interface RefuelQuoteResponse {
  character_guid: string | null;
  cost: number;
  fuel_needed: number;
  can_refuel: boolean;
  reason?: string | null;
}
