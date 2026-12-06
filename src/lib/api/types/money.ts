export type MoneyActionKind = 'donate' | 'loan' | 'burn';

export interface LoanNpl {
  period_days: number;
  is_npl: boolean;
  repaid: number;
  required: number;
  min_repayment_rate?: number;
}

export interface LoanLedgerEntry {
  id: number;
  journal_id: number;
  date: string;
  created_at: string;
  description: string;
  debit: number;
  credit: number;
  amount: number;
  kind: 'loan' | 'repayment' | string;
}

export interface LoansResponse {
  character_guid: string | null;
  character_name?: string | null;
  credit_score: number;
  credit_label: string;
  loan_balance: number;
  max_loan: number;
  max_loan_reason: string | null;
  repayment_rate: number;
  saving_rate?: number;
  npl: LoanNpl | null;
  has_delivery_history?: boolean;
  history: LoanLedgerEntry[];
}

export interface BankPreviewResponse {
  confirm_token: string;
  action: MoneyActionKind;
  amount: number;
  fee: number;
  net_amount: number;
  balance_before: number;
  balance_after: number;
  loan_balance_before?: number | null;
  loan_balance_after?: number | null;
  warnings: string[];
  requires_online: boolean;
}

export interface MoneyActionResponse {
  status: string;
  character_guid: string;
  amount: number;
  balance_after?: number;
  loan_balance_after?: number;
  fee?: number;
  principal?: number;
  total_donations?: number;
}

export interface RateUpdateResponse {
  status: string;
  character_guid: string;
  rate_percent: number;
  rate: number;
}

export interface VoucherRedeemResponse {
  status: string;
  character_guid: string;
  code: string;
  amount: number;
  reason: string;
  balance_after: number;
}
