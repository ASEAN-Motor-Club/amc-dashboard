/** Contract of GET /api/dashboard/presence (EP-06). */
export interface PresenceResponse {
  online: boolean | null;
  character_guid_present: boolean | null;
  vehicle_present: boolean | null;
  on_duty: boolean | null;
  afk: boolean | null;
  checked_at: string;
}
