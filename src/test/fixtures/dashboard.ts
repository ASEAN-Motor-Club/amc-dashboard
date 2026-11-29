/**
 * Synthetic payloads for the dashboard test tiers. Nothing here is real
 * player data: ids, names and amounts are invented, and the "other player"
 * payload carries a canary that must never render for the signed-in member.
 */

import type { MeResponse } from '../../lib/types';

export const SYNTHETIC_DISCORD_ID = '396519630755110912';
export const OTHER_PLAYER_CANARY = 'OTHER_PLAYERS_PRIVATE_CHARACTER';

export const ME_PAYLOAD: MeResponse = {
  player_id: 424242,
  discord_name: 'Synthetic Member',
  verified: true,
  member: true,
  characters: [
    { id: 1001, name: 'TestDriver', last_online: '2026-11-29T01:02:03Z' },
    { id: 1002, name: 'SecondAlt', last_online: null },
  ],
};

/** The same endpoint for a different player: its canary must never be visible. */
export const OTHER_PLAYER_ME: MeResponse = {
  player_id: 999999,
  discord_name: 'Another Player',
  verified: true,
  member: true,
  characters: [{ id: 9001, name: OTHER_PLAYER_CANARY, last_online: null }],
};

export const DISCORD_CONFIG = {
  client_id: 'synthetic-client-id',
  redirect_uri: 'http://localhost:5173/auth/callback',
  scopes: ['identify', 'guilds'],
};

/** A JWT-shaped value with decodable claims; the signature is not verified here. */
export function makeBackendJwt(
  claims: { sub?: string; player_id?: number; member?: boolean } = {},
): string {
  const encode = (value: object): string =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({
    sub: claims.sub ?? SYNTHETIC_DISCORD_ID,
    player_id: claims.player_id ?? ME_PAYLOAD.player_id,
    member: claims.member ?? true,
  });
  return `${header}.${payload}.synthetic-signature`;
}

export interface BankRow {
  id: number;
  label: string;
  amount: number;
  posted_at: string;
}

export interface BankPayload {
  balance: number;
  interest_rate: number;
  npl_status: string | null;
  ledger: BankRow[];
}

export const BANK_PAYLOAD: BankPayload = {
  balance: 125_000,
  interest_rate: 2.2,
  npl_status: null,
  ledger: [
    { id: 1, label: 'Deposit', amount: 10_000, posted_at: '2026-11-28T09:00:00Z' },
    { id: 2, label: 'Withdrawal', amount: -2_500, posted_at: '2026-11-27T18:30:00Z' },
  ],
};

export interface DeliveryRow {
  id: number;
  cargo: string;
  origin: string;
  destination: string;
  amount: number;
  paid_at: string;
}

export interface DeliveriesPayload {
  days: number;
  limit: number;
  total: number;
  rows: DeliveryRow[];
}

export const DELIVERIES_PAYLOAD: DeliveriesPayload = {
  days: 7,
  limit: 100,
  total: 2,
  rows: [
    {
      id: 11,
      cargo: 'Steel Coils',
      origin: 'Bangkok',
      destination: 'Chiang Mai',
      amount: 8_400,
      paid_at: '2026-11-28T12:00:00Z',
    },
    {
      id: 12,
      cargo: 'Fresh Produce',
      origin: 'Phuket',
      destination: 'Bangkok',
      amount: 3_150,
      paid_at: '2026-11-26T07:45:00Z',
    },
  ],
};

/** Another player's delivery row; its cargo label is the canary. */
export const OTHER_PLAYER_DELIVERIES: DeliveriesPayload = {
  days: 7,
  limit: 100,
  total: 1,
  rows: [
    {
      id: 911,
      cargo: OTHER_PLAYER_CANARY,
      origin: 'Hidden',
      destination: 'Nowhere',
      amount: 1,
      paid_at: '2026-11-28T00:00:00Z',
    },
  ],
};

export interface JobRow {
  id: number;
  name: string;
  bonus_multiplier: number;
  active: boolean;
}

export interface JobsPayload {
  jobs: JobRow[];
  history: Array<{ job_id: number; contributed: number }>;
}

export const JOBS_PAYLOAD: JobsPayload = {
  jobs: [
    { id: 21, name: 'Airport Run', bonus_multiplier: 1.5, active: true },
    { id: 22, name: 'Island Loop', bonus_multiplier: 2.0, active: true },
    { id: 23, name: 'Expired Haul', bonus_multiplier: 1.0, active: false },
  ],
  history: [
    { job_id: 21, contributed: 4 },
    { job_id: 22, contributed: 1 },
  ],
};

export interface GovPayload {
  is_employee: boolean;
  level: number;
  contributions: Array<{ month: string; amount: number }>;
}

export const GOV_PAYLOAD: GovPayload = {
  is_employee: true,
  level: 7,
  contributions: [
    { month: '2026-10', amount: 120 },
    { month: '2026-11', amount: 180 },
  ],
};

export interface SummaryPayload {
  bank_balance: number;
  deliveries: number;
  active_jobs: number;
  gov_level: number;
}

export const SUMMARY_PAYLOAD: SummaryPayload = {
  bank_balance: BANK_PAYLOAD.balance,
  deliveries: DELIVERIES_PAYLOAD.total,
  active_jobs: JOBS_PAYLOAD.jobs.filter((job) => job.active).length,
  gov_level: GOV_PAYLOAD.level,
};

export interface CommandRow {
  name: string;
  category: string;
  web_panel: boolean;
  deprecated: boolean;
}

export interface CommandsPayload {
  commands: CommandRow[];
}

export const COMMANDS_PAYLOAD: CommandsPayload = {
  commands: [
    { name: 'bank', category: 'money', web_panel: true, deprecated: false },
    { name: 'jobs', category: 'jobs', web_panel: true, deprecated: false },
    { name: 'oldpay', category: 'money', web_panel: false, deprecated: true },
  ],
};
