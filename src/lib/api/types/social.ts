export interface ActiveBountyEntry {
  name: string;
  stars: number;
  bounty: number;
  wanted_remaining: number;
  online: boolean;
  origin: string | null;
  is_self: boolean;
}

export interface CriminalLeaderEntry {
  rank: number;
  name: string;
  criminal_score: number;
  criminal_level: number;
  is_boss: boolean;
  is_self: boolean;
}

export interface CriminalBossSummary {
  name: string;
  criminal_score: number;
  criminal_level: number;
  is_self: boolean;
}

export interface CallerWantedStatus {
  stars: number;
  bounty: number;
  wanted_remaining: number;
  origin: string | null;
}

export interface CallerCriminalRecord {
  character_guid: string | null;
  character_name: string | null;
  criminal_score: number;
  criminal_level: number;
  rank: number | null;
  is_boss: boolean;
  boss_cut_ratio: number;
  boss_cut_percent: number;
  is_wanted: boolean;
  active_wanted: CallerWantedStatus | null;
}

export interface RiskLadderEntry {
  pay: number;
  label: string;
  chance: number;
  percent: number;
  guaranteed: boolean;
}

export interface CriminalsBoardResponse {
  active_bounties: ActiveBountyEntry[];
  leaderboard: CriminalLeaderEntry[];
  boss: CriminalBossSummary | null;
  boss_cut_ratio: number;
  boss_cut_percent: number;
  total_active_bounty: number;
  caller: CallerCriminalRecord;
  risk_ladder: RiskLadderEntry[];
}

export interface ThankRequestBody {
  character_guid?: string | null;
  target_name: string;
  reason?: string;
}

export interface ThankActionResponse {
  status: string;
  id: number;
  recipient_name: string;
  reason: string;
  timestamp: string;
}

export interface ThankEntry {
  id: number;
  direction: 'received' | 'given';
  sender_name: string;
  recipient_name: string;
  timestamp: string;
}

export interface ThankLeaderboardEntry {
  rank: number;
  name: string;
  thanks_30d: number;
}

export interface OnlineRecipient {
  name: string;
  cooldown_active: boolean;
  cooldown_remaining_seconds: number;
}

export interface ThanksListResponse {
  character_guid: string | null;
  character_name: string | null;
  received_30d: number;
  given_30d: number;
  recent: ThankEntry[];
  leaderboard_30d: ThankLeaderboardEntry[];
  online_recipients: OnlineRecipient[];
}

export interface NewsItemEntry {
  id: number;
  title: string;
  body: string;
  created_at: string;
  expires_at: string | null;
}

export interface RecentCommunityThank {
  id: number;
  sender_name: string;
  recipient_name: string;
  timestamp: string;
}

export interface CommunityThanksSummary {
  received_30d: number;
  given_30d: number;
}

export interface CommunityResponse {
  character_guid: string | null;
  character_name: string | null;
  news: NewsItemEntry[];
  top_thanked: ThankLeaderboardEntry[];
  recent_thanks: RecentCommunityThank[];
  online_count: number;
  online_players: string[];
  active_bounties_count: number;
  my_thanks: CommunityThanksSummary;
}

export interface CreditEntry {
  label: string | null;
  names: string[];
  note: string | null;
  raw: string;
}

export interface CreditSection {
  title: string;
  subtitle: string | null;
  entries: CreditEntry[];
}

export interface CreditsResponse {
  title: string;
  intro: string;
  sections: CreditSection[];
  raw_lines: string[];
}
