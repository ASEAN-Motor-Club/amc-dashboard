export type GovTab = 'employment' | 'ubi' | 'treasury' | 'ministry';

export interface GovLeaderboardEntry {
  rank: number;
  name: string;
  contributions: number;
}

export interface UbiPayoutEntry {
  id: number;
  date: string;
  created_at: string;
  description: string;
  amount: number;
}

export interface GovOverviewResponse {
  character_guid: string | null;
  character_name: string | null;
  is_gov_employee: boolean;
  gov_employee_level: number;
  gov_employee_until: string | null;
  gov_employee_contributions: number;
  rank: number | null;
  total_ranked: number;
  top_10: GovLeaderboardEntry[];
  reject_ubi: boolean;
  driver_level: number | null;
  ubi_multiplier: number;
  treasury_balance: number;
  treasury_floor: number;
  ubi_active: boolean;
  ubi_scale: number;
  activity_scale: number;
  salary_multiplier: number;
  gov_salary_multiplier: number;
  is_police_on_duty: boolean;
  estimated_active_payout: number;
  estimated_afk_payout: number;
  ubi_payouts: UbiPayoutEntry[];
  ubi_30d_total: number;
}

export interface TreasuryBreakdownEntry {
  amount: number;
  label: string;
  emoji: string;
}

export interface TreasuryFlowSummary {
  total: number;
  breakdown: Record<string, TreasuryBreakdownEntry>;
}

export interface TreasuryTrendData {
  labels: string[];
  income: {
    series?: Record<string, number[]>;
    totals?: number[];
    category_labels?: Record<string, string>;
  };
  expenses: {
    series?: Record<string, number[]>;
    totals?: number[];
    category_labels?: Record<string, string>;
  };
  surplus: number[];
  treasury_balance: number[];
  reserves_balance: number[];
}

export interface TreasuryArchiveEntry {
  date: string;
  surplus: number;
  total_income: number;
  total_expenses: number;
  treasury_balance: number;
  reserves_balance: number;
}

export interface DonorEntry {
  rank: number;
  name: string;
  total_donations: number;
}

export interface MinistryTermSummary {
  id: number;
  minister_name: string;
  start_date: string;
  end_date: string;
  initial_budget: number;
  current_budget: number;
  total_spent: number;
  is_active: boolean;
  created_jobs_count: number;
  expired_jobs_count: number;
}

export interface MinistryCandidateSummary {
  candidate_name: string;
  manifesto: string;
  vote_count: number;
}

export interface MinistryElectionSummary {
  id: number;
  phase: string;
  created_at: string;
  candidacy_end_at: string;
  poll_end_at: string;
  winner_name: string | null;
  candidates: MinistryCandidateSummary[];
}

export interface GovTreasuryResponse {
  balance: number;
  treasury_balance: number;
  reserves_balance: number;
  surplus: number;
  total_income: number;
  total_expenses: number;
  nirc_amount: number;
  wealth_tax_collected: number;
  date_start: string;
  date_end: string;
  days: number;
  is_snapshot: boolean;
  income: TreasuryFlowSummary;
  expenses: TreasuryFlowSummary;
  trend: TreasuryTrendData;
  archive: TreasuryArchiveEntry[];
  top_donors: DonorEntry[];
  ministry_term: MinistryTermSummary | null;
  recent_elections: MinistryElectionSummary[];
}

export interface GovActivateResponse {
  status: string;
  character_guid: string | null;
  level: number;
  until: string | null;
  tag_deferred: boolean;
}

export interface UbiToggleResponse {
  status: string;
  character_guid: string | null;
  reject_ubi: boolean;
}

export interface EconomyOverview {
  treasury_balance: number;
  total_donations_all_time: number;
  total_subsidy_spend_all_time: number;
  active_loan_count: number;
  npl_count: number;
}

export interface EconomyContributor {
  character_id: number;
  name: string;
  units: number;
  payment: number;
  score: number;
}

export interface EconomySectorHealth {
  sector: string;
  amount: number;
  capacity: number;
  fill: number | null;
  starved_sites: number;
}

export interface EconomyDepotStorage {
  cargo: string;
  kind: string;
  amount: number;
  capacity: number | null;
}

export interface EconomyDepot {
  guid: string;
  name: string;
  storages: EconomyDepotStorage[];
  units_24h: number;
  deliveries_24h: number;
  units_7d: number;
  deliveries_7d: number;
}

export interface EconomyNPLLoan {
  character_id: number;
  character_name: string;
  loan_balance: number;
  total_repaid_in_period: number;
  min_required_repayment: number;
  repayment_period_days: number;
}

export interface SupplyChainEventListItem {
  id: number;
  name: string;
  start_at: string;
  end_at: string;
  is_active: boolean;
}

export interface SupplyChainObjective {
  id: number;
  cargo_names: string[];
  quantity_fulfilled: number;
  ceiling: number | null;
  reward_weight: number;
  is_primary: boolean;
}

export interface SupplyChainEventDetail {
  id: number;
  name: string;
  description: string;
  start_at: string;
  end_at: string;
  reward_per_item: number;
  is_active: boolean;
  objectives: SupplyChainObjective[];
}

export interface SupplyChainContributor {
  character_id: number;
  character_name: string;
  total_quantity: number;
}
