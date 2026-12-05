export interface PowerPartsResponse {
  vehicle: string | null;
  parts: Record<string, unknown>[];
  provenance: Record<string, unknown>;
}

export interface PowerSetupResponse {
  vehicle: string | null;
  hp: number | null;
  weight_kg: number | null;
  power_to_weight: number | null;
}

export interface PowerRecommendResponse {
  vehicle: string | null;
  results: Record<string, unknown>[];
}

export interface PowerVersionResponse {
  validation: Record<string, unknown>;
}
