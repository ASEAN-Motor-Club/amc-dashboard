export interface CharacterSummary {
  id: number;
  name: string;
  last_online: string | null;
}

/** Contract of GET /api/dashboard/me. */
export interface MeResponse {
  player_id: number;
  discord_name: string;
  verified: boolean;
  member: boolean;
  characters: CharacterSummary[];
}

export interface NavItem {
  label: string;
  href?: string;
}
