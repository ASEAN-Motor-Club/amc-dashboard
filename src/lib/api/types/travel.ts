export interface TeleportRequest {
  character_guid: string | null;
  point_name: string;
}

export interface TeleportResponse {
  status: string;
}
