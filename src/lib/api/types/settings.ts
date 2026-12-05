export interface LoansResponse {
  character_guid: string | null;
  loan_balance: number;
  history: Record<string, unknown>[];
}

export interface SessionsResponse {
  character_guid: string | null;
  sessions: Record<string, unknown>[];
}

export interface CharacterSheetResponse {
  character_guid: string | null;
  name: string | null;
  levels: Record<string, unknown>;
  flags: Record<string, unknown>;
}

export interface CharacterLocationResponse {
  character_guid: string | null;
  x: number | null;
  y: number | null;
  z: number | null;
}

export interface DeliveriesSummaryResponse {
  character_guid: string | null;
  by_cargo: Record<string, unknown>[];
  by_day: Record<string, unknown>[];
}

export interface PlayerAccountResponse {
  language: string;
  characters: Record<string, unknown>[];
}

export interface BankPreviewResponse {
  confirm_token: string;
  fee: number;
  net_amount: number;
}
