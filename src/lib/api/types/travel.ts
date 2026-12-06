export interface TravelPoint {
  name: string;
  x: number;
  y: number;
  z: number;
  distance_km: number | null;
  restricted: boolean;
}

export interface TravelPointsResponse {
  character_guid: string | null;
  character_name: string | null;
  online: boolean;
  rp_mode: boolean;
  teleport_locked: boolean;
  block_reason: string | null;
  cooldown_remaining_seconds: number;
  can_teleport: boolean;
  points: TravelPoint[];
}

export interface TeleportRequest {
  character_guid: string | null;
  point_name: string;
}

export interface TeleportResponse {
  status: string;
  point_name: string;
  x: number;
  y: number;
  z: number;
  cooldown_remaining_seconds: number;
}
