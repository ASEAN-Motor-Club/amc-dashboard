export interface VehicleSummary {
  id: number;
  vehicle_key: string | null;
  alias: string | null;
  rental: boolean;
  is_company: boolean;
}

export interface VehicleListResponse {
  character_guid: string | null;
  items: VehicleSummary[];
}

export interface VehicleDetailResponse {
  id: number;
  vehicle_key: string | null;
  alias: string | null;
  rental: boolean;
}

export interface VehiclePartsResponse {
  vehicle_id: number;
  parts: Record<string, unknown>[];
  modded: boolean;
}

export interface DecalSummary {
  id: number;
  name: string;
  created_at: string | null;
  can_apply: boolean;
}

export interface DecalListResponse {
  items: DecalSummary[];
}

export interface RentalListResponse {
  own: VehicleSummary[];
  market: VehicleSummary[];
}
