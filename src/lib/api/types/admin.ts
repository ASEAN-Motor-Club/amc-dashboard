export interface AdminSummaryResponse {
  counts: Record<string, unknown>;
  alerts: Record<string, unknown>[];
}

export interface AdminPlayersResponse {
  items: Record<string, unknown>[];
}

export interface AdminPlayerDetailResponse {
  target_id: number;
  characters: Record<string, unknown>[];
}

export interface AdminCargoResponse {
  target_id: number;
  cargo: Record<string, unknown>[];
}

export interface AdminWorldResponse {
  assets: Record<string, unknown>;
}

export interface AdminEconomyResponse {
  job_posting: Record<string, unknown>;
  wanted: Record<string, unknown>;
}

export interface AdminAuditResponse {
  items: Record<string, unknown>[];
}
