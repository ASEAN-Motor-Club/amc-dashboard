export interface CriminalsBoardResponse {
  active_bounties: Record<string, unknown>[];
  risk_ladder: Record<string, unknown>[];
}

export interface ThanksListResponse {
  received_30d: number;
  given_30d: number;
  recent: Record<string, unknown>[];
}
