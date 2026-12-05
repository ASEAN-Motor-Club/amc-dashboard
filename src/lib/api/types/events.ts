export interface EventListResponse {
  live: Record<string, unknown>[];
  upcoming: Record<string, unknown>[];
  past: Record<string, unknown>[];
}

export interface EventDetailResponse {
  id: number;
  name: string;
  participants: Record<string, unknown>[];
  can_control: boolean;
}

export interface EventResultsResponse {
  event_id: number;
  results: Record<string, unknown>[];
}

export interface EventStandingsResponse {
  event_id: number;
  standings: Record<string, unknown>[];
}
