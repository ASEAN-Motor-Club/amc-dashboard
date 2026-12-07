export interface CharacterSummary {
  id: number;
  /** 32-hex character GUID; null characters cannot be selected or scoped. */
  guid: string | null;
  name: string;
  last_online: string | null;
}

/** Live DB-derived capabilities returned by GET /api/dashboard/me (D8). */
export interface Capabilities {
  admin: boolean;
  police_on_duty: boolean;
  gov_employee: boolean;
  event_staff: boolean;
}

/** Contract of GET /api/dashboard/me. */
export interface MeResponse {
  player_id: number;
  discord_name: string | null;
  verified: boolean;
  member: boolean;
  characters: CharacterSummary[];
  capabilities?: Capabilities;
}

/** Contract of GET /api/dashboard/chat. */
export interface ChatMessage {
  /** Null for messages that arrived over the live SSE stream. */
  id: number | null;
  timestamp: string;
  character_name: string;
  text: string;
  /** Null when the message is already in the viewer's language. */
  translated_text: string | null;
  detected_language: string | null;
  /** Origin of the message ('game' or 'discord'). */
  source?: 'game' | 'discord' | string;
}

export interface ChatHistoryResponse {
  /** Target locale the backend translated into (10 supported chat target codes). */
  target_language: string;
  messages: ChatMessage[];
  has_pending_translations?: boolean;
}

/** Contract of GET /dashboard/settings and PATCH /dashboard/settings/language. */
export interface SettingsResponse {
  /** Stored locale form: en-gb / id / zh-hans. */
  language: string;
  /** Display label, e.g. 'Bahasa Indonesia'. */
  label: string;
}

/** Contract of POST /dashboard/chat/preview. */
export interface ChatPreviewResponse {
  text: string;
  translated_text: string;
  /** Translation target the backend resolved (canonically en). */
  target: string;
  translated: boolean;
}

/** Contract of POST /dashboard/chat. */
export interface ChatSendResponse {
  message: ChatMessage;
  delivered_as: 'player' | 'announce';
  translated: boolean;
  latency_ms: number;
  roster_stale: boolean;
}

/**
 * Feed row: a ChatMessage plus the client-only fields the composer needs to
 * show its own optimistic echo and reconcile it with the SSE/response row.
 * Existing consumers passing ChatMessage[] remain structurally compatible.
 */
export interface ChatRow extends ChatMessage {
  /** Submission id carried only by rows the composer created. */
  client_id?: string | null;
  /** True for a line this viewer sent from the dashboard. */
  own?: boolean;
  /** True while the optimistic row is still waiting for the send response. */
  pending?: boolean;
  delivered_as?: 'player' | 'announce';
  roster_stale?: boolean;
  /** Outgoing target language code used when sending from the dashboard. */
  sent_target?: string | null;
}

export interface NavItem {
  label: string;
  href?: string;
}

/** Contract of GET /api/dashboard/bank. */
export interface BankNpl {
  period_days: number;
  is_npl: boolean;
  repaid: number;
  required: number;
}

export interface LedgerEntry {
  date: string;
  description: string;
  amount: number;
}

export interface BankResponse {
  /** Character context resolved server-side from the signed selection. */
  character_guid: string | null;
  character_name: string | null;
  balance: number;
  loan_balance: number;
  max_loan: number;
  max_loan_reason: string | null;
  credit_score: number;
  credit_label: string;
  /** Fraction, e.g. 0.022 = 2.2%. */
  saving_rate: number;
  npl: BankNpl | null;
  ledger: LedgerEntry[];
  /** Live BankPolicy fraction, never the hardcoded in-game 2.2% string. */
  interest_rate: number;
  repayment_rate?: number;
  reject_ubi?: boolean;
}

/** Contract of GET /api/dashboard/bank/ledger (full, paginated). */
export interface LedgerItem {
  id: number;
  journal_id: number;
  /** Date-only 'YYYY-MM-DD'. */
  date: string;
  created_at: string;
  description: string;
  debit: string;
  credit: string;
  /** Signed amount, negative for debits. */
  amount: number;
  account_name: string;
}

export interface LedgerResponse {
  character_id: number;
  character_name: string | null;
  character_guid: string | null;
  items: LedgerItem[];
  page: number;
  limit: number;
  total: number;
  has_more: boolean;
}

/** Contract of POST /api/dashboard/bank/withdraw. */
export interface WithdrawalResponse {
  amount: number;
  balance_after: number;
  journal_id: number;
  status: string;
}

/** Contract of GET /api/dashboard/series. */
export interface SeriesPoint {
  date: string;
  value: string;
}

export interface SeriesResponse {
  metric: string;
  days: number;
  points: SeriesPoint[];
}

/** Contract of GET /api/dashboard/deliveries. */
export interface DeliveryOut {
  id?: number;
  timestamp: string;
  character: string | null;
  cargo: string;
  quantity: number;
  payment: number;
  subsidy: number;
  rp_mode: boolean;
  sender: string | null;
  destination: string | null;
  job_id: number | null;
  job_name: string | null;
}

export interface DeliveryTotals {
  count: number;
  payment: number;
  subsidy: number;
  quantity: number;
}

export interface DeliveriesResponse {
  character_guid: string | null;
  character_name: string | null;
  days: number;
  limit: number;
  totals: DeliveryTotals;
  deliveries: DeliveryOut[];
}

export interface JobContributorOut {
  character_name: string;
  quantity: number;
}

/** Contract of GET /api/dashboard/jobs. */
export interface ActiveJobOut {
  id: number;
  name: string | null;
  quantity_requested: number;
  quantity_fulfilled: number;
  fulfilled: boolean;
  expired_at: string | null;
  completion_bonus: number;
  bonus_multiplier: number;
  cargos: string[];
  source_points: string[];
  destination_points: string[];
  description: string | null;
  rp_mode?: boolean;
  template_id?: number | null;
  template_name?: string | null;
  escrowed_amount?: number;
  active_workers?: string[];
  in_transit_count?: number;
  contributors?: JobContributorOut[];
}

export interface HistoryJobOut {
  id: number;
  name: string | null;
  latest_timestamp: string;
  fulfilled: number;
  payment: number;
  subsidy: number;
  completion_bonus: number;
  bonus_multiplier: number;
}

export interface JobsResponse {
  character_guid: string | null;
  character_name: string | null;
  active: ActiveJobOut[];
  history: HistoryJobOut[];
}

/** Contract of GET /api/dashboard/gov. */
export interface GovMonth {
  month: string;
  contribution: number;
}

export interface GovEvent {
  timestamp: string;
  contribution: number;
}

export interface GovResponse {
  character_guid: string | null;
  character_name: string | null;
  is_employee: boolean;
  until: string | null;
  contributions: number;
  level: number;
  monthly: GovMonth[];
  recent: GovEvent[];
}

/** Contract of GET /api/dashboard/summary. */
export interface SummaryResponse {
  character_guid: string | null;
  character_name: string | null;
  characters: number;
  deliveries_30d: number;
  active_jobs: number;
  is_gov_employee: boolean;
  loan_balance: number;
}

/** Contract of GET /api/dashboard/commands. */
export interface DashboardCommand {
  command: string;
  aliases: string[];
  description: string;
  category: string;
  deprecated: boolean;
  webPanel: string | null;
}

export interface CommandsResponse {
  commands: DashboardCommand[];
}

/**
 * Contract of GET /api/dashboard/streak.
 *
 * Account-wide: the daily login streak belongs to the Steam account, so there
 * is deliberately no character context in this payload.
 */
export interface StreakResponse {
  current_streak: number;
  shields_available: number;
  shields_earned: number;
  shields_used: number;
  /** Login days still needed to bank the next shield day. */
  next_shield_in: number;
  shield_every_days: number;
  claimed_today: boolean;
  /** Date-only 'YYYY-MM-DD', null before the first claim. */
  last_claim_date: string | null;
  /** What the next claim pays, in the game's currency units. */
  next_reward: number;
  max_reward: number;
  /** Name tag the player carries in game, e.g. 'L9'; null below the threshold. */
  name_tag: string | null;
  tag_min_streak: number;
}
