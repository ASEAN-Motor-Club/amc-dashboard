/**
 * Synthetic payloads mirroring the exact response schemas in amc-backend's
 * dashboard_routes.py. Nothing here is real player data: ids, names and
 * amounts are invented, and the "other player" payloads carry a canary that
 * must never render for the signed-in member.
 */

import type { PresenceResponse } from '../../lib/api/types';
import type {
  BankResponse,
  ChatHistoryResponse,
  CommandsResponse,
  DeliveriesResponse,
  GovResponse,
  JobsResponse,
  MeResponse,
  SeriesPoint,
  SeriesResponse,
  StreakResponse,
  SummaryResponse,
} from '../../lib/types';

export const SYNTHETIC_DISCORD_ID = '396519630755110912';
export const OTHER_PLAYER_CANARY = 'OTHER_PLAYERS_PRIVATE_CHARACTER';
/** Canary for data belonging to the player's second character. */
export const OTHER_CHARACTER_CANARY = 'SECOND_ALT_PRIVATE_LEDGER_ENTRY';

/** 32-hex GUIDs from /api/dashboard/me, keyed by character (never by numeric id). */
export const GUID_DRIVER = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
export const GUID_ALT = '0f1e2d3c4b5a69788796a5b4c3d2e1f0';
export const GUID_OTHER = 'deadbeefdeadbeefdeadbeefdeadbeef';
export const GUID_TWIN_A = '11112222333344445555666677778888';
export const GUID_TWIN_B = '9999aaaabbbbccccddddeeeeffff0000';
for (const guid of [GUID_DRIVER, GUID_ALT, GUID_OTHER, GUID_TWIN_A, GUID_TWIN_B]) {
  if (!/^[0-9a-f]{32}$/.test(guid)) throw new Error(`bad fixture GUID ${guid}`);
}

export const ME_PAYLOAD: MeResponse = {
  player_id: 424242,
  discord_name: 'Synthetic Member',
  verified: true,
  member: true,
  characters: [
    { id: 1001, guid: GUID_DRIVER, name: 'TestDriver', last_online: '2026-11-29T01:02:03Z' },
    { id: 1002, guid: GUID_ALT, name: 'SecondAlt', last_online: null },
  ],
};

/** A legacy character with no GUID must be excluded from selection. */
export const ME_PAYLOAD_WITH_NULL_GUID: MeResponse = {
  ...ME_PAYLOAD,
  characters: [
    { id: 1003, guid: null, name: 'NoGuidGhost', last_online: null },
    ...ME_PAYLOAD.characters,
  ],
};

/** Two distinct characters sharing one display name: only the GUID disambiguates. */
export const TWIN_NAME = 'TwinDriver';
export const TWIN_CANARY_A = 'TWIN_A_PRIVATE_MARKER';
export const TWIN_CANARY_B = 'TWIN_B_PRIVATE_MARKER';
export const ME_PAYLOAD_TWINS: MeResponse = {
  ...ME_PAYLOAD,
  characters: [
    { id: 2001, guid: GUID_TWIN_A, name: TWIN_NAME, last_online: null },
    { id: 2002, guid: GUID_TWIN_B, name: TWIN_NAME, last_online: null },
  ],
};

/** The same endpoint for a different player: its canary must never be visible. */
export const OTHER_PLAYER_ME: MeResponse = {
  player_id: 999999,
  discord_name: 'Another Player',
  verified: true,
  member: true,
  characters: [{ id: 9001, guid: GUID_OTHER, name: OTHER_PLAYER_CANARY, last_online: null }],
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

export const BANK_PAYLOAD: BankResponse = {
  character_guid: GUID_DRIVER,
  character_name: 'TestDriver',
  balance: 125_000,
  loan_balance: 40_000,
  max_loan: 300_000,
  max_loan_reason: null,
  credit_score: 720,
  credit_label: 'Good',
  saving_rate: 0.022,
  npl: null,
  ledger: [
    { date: '2026-11-28', description: 'Delivery payout', amount: 10_000 },
    { date: '2026-11-27', description: 'Loan repayment', amount: -2_500 },
  ],
  interest_rate: 0.022,
};

/** The player's second character: distinct values and a private-ledger canary. */
export const BANK_PAYLOAD_ALT: BankResponse = {
  ...BANK_PAYLOAD,
  character_guid: GUID_ALT,
  character_name: 'SecondAlt',
  balance: 777_777,
  loan_balance: 12_345,
  credit_score: 810,
  credit_label: 'Excellent',
  ledger: [
    { date: '2026-11-28', description: OTHER_CHARACTER_CANARY, amount: 900 },
    { date: '2026-11-27', description: 'SecondAlt transfer', amount: -100 },
  ],
};

export const BANK_NPL_PAYLOAD: BankResponse = {
  ...BANK_PAYLOAD,
  npl: { period_days: 30, is_npl: true, repaid: 1_000, required: 5_000 },
};

/** Another player's ledger row; its description is the canary. */
export const OTHER_PLAYER_BANK: BankResponse = {
  ...BANK_PAYLOAD,
  ledger: [{ date: '2026-11-28', description: OTHER_PLAYER_CANARY, amount: 1 }],
};

export const DELIVERIES_PAYLOAD: DeliveriesResponse = {
  character_guid: GUID_DRIVER,
  character_name: 'TestDriver',
  days: 30,
  limit: 50,
  totals: { count: 2, payment: 11_550, subsidy: 1_200, quantity: 40 },
  deliveries: [
    {
      timestamp: '2026-11-28T12:00:00Z',
      character: 'TestDriver',
      cargo: 'Steel Coils',
      quantity: 20,
      payment: 8_400,
      subsidy: 900,
      rp_mode: false,
      sender: 'Bangkok Depot',
      destination: 'Chiang Mai Depot',
      job_id: 21,
      job_name: 'Airport Run',
    },
    {
      timestamp: '2026-11-26T07:45:00Z',
      character: 'SecondAlt',
      cargo: 'Fresh Produce',
      quantity: 20,
      payment: 3_150,
      subsidy: 300,
      rp_mode: true,
      sender: 'Phuket Depot',
      destination: 'Bangkok Depot',
      job_id: null,
      job_name: null,
    },
  ],
};

/** Another player's delivery row; its cargo label is the canary. */
export const OTHER_PLAYER_DELIVERIES: DeliveriesResponse = {
  character_guid: GUID_OTHER,
  character_name: OTHER_PLAYER_CANARY,
  days: 30,
  limit: 50,
  totals: { count: 1, payment: 1, subsidy: 0, quantity: 1 },
  deliveries: [
    {
      timestamp: '2026-11-28T00:00:00Z',
      character: OTHER_PLAYER_CANARY,
      cargo: 'Unknown cargo',
      quantity: 1,
      payment: 1,
      subsidy: 0,
      rp_mode: false,
      sender: null,
      destination: null,
      job_id: null,
      job_name: null,
    },
  ],
};

export const JOBS_PAYLOAD: JobsResponse = {
  character_guid: GUID_DRIVER,
  character_name: 'TestDriver',
  active: [
    {
      id: 21,
      name: 'Airport Run',
      quantity_requested: 100,
      quantity_fulfilled: 40,
      fulfilled: false,
      expired_at: '2026-12-31T00:00:00Z',
      completion_bonus: 5_000,
      bonus_multiplier: 1.5,
      cargos: ['Steel Coils'],
      source_points: ['Bangkok Depot'],
      destination_points: ['Chiang Mai Depot'],
      description: 'Run supplies up to the airport.',
      rp_mode: true,
      escrowed_amount: 10_000,
      active_workers: ['TestDriver', 'SecondAlt'],
      in_transit_count: 3,
      contributors: [
        { character_name: 'TestDriver', quantity: 25 },
        { character_name: 'SecondAlt', quantity: 15 },
      ],
    },
    {
      id: 22,
      name: 'Island Loop',
      quantity_requested: 50,
      quantity_fulfilled: 30,
      fulfilled: false,
      expired_at: '2026-12-25T00:00:00Z',
      completion_bonus: 2_500,
      bonus_multiplier: 2,
      cargos: ['Fresh Produce'],
      source_points: ['Phuket Depot'],
      destination_points: ['Bangkok Depot'],
      description: null,
      contributors: [{ character_name: 'IslandHauler', quantity: 30 }],
    },
  ],
  history: [
    {
      id: 21,
      name: 'Airport Run',
      latest_timestamp: '2026-11-28T12:00:00Z',
      fulfilled: 20,
      payment: 8_400,
      subsidy: 900,
      completion_bonus: 5_000,
      bonus_multiplier: 1.5,
    },
    {
      id: 22,
      name: 'Island Loop',
      latest_timestamp: '2026-11-26T07:45:00Z',
      fulfilled: 12,
      payment: 3_150,
      subsidy: 300,
      completion_bonus: 2_500,
      bonus_multiplier: 2,
    },
  ],
};

/** Another player's job contribution; its job name is the canary. */
export const OTHER_PLAYER_JOBS: JobsResponse = {
  character_guid: GUID_OTHER,
  character_name: OTHER_PLAYER_CANARY,
  active: JOBS_PAYLOAD.active,
  history: [
    {
      id: 911,
      name: OTHER_PLAYER_CANARY,
      latest_timestamp: '2026-11-28T00:00:00Z',
      fulfilled: 1,
      payment: 1,
      subsidy: 0,
      completion_bonus: 0,
      bonus_multiplier: 1,
    },
  ],
};

const GOV_MONTHS = [
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
];

export const GOV_PAYLOAD: GovResponse = {
  character_guid: GUID_DRIVER,
  character_name: 'TestDriver',
  is_employee: true,
  until: '2026-11-30T00:00:00Z',
  contributions: 1_200_000,
  // floor(1_200_000 / 500_000) + 1 — never the stored gov_employee_level.
  level: 3,
  monthly: GOV_MONTHS.map((month, index) => ({
    month,
    contribution: index === 10 ? 120_000 : index === 11 ? 180_000 : 0,
  })),
  recent: [
    { timestamp: '2026-11-28T10:00:00Z', contribution: 5_000 },
    { timestamp: '2026-11-27T09:00:00Z', contribution: 3_000 },
  ],
};

/** Inactive is a valid 200 state with no expiry to render. */
export const GOV_INACTIVE_PAYLOAD: GovResponse = {
  ...GOV_PAYLOAD,
  is_employee: false,
  until: null,
};

export const SUMMARY_PAYLOAD: SummaryResponse = {
  character_guid: GUID_DRIVER,
  character_name: 'TestDriver',
  characters: ME_PAYLOAD.characters.length,
  deliveries_30d: DELIVERIES_PAYLOAD.totals.count,
  active_jobs: JOBS_PAYLOAD.active.length,
  is_gov_employee: GOV_PAYLOAD.is_employee,
  loan_balance: BANK_PAYLOAD.loan_balance,
};

/** Second-character payloads for the character-switch browser assertions. */
export const DELIVERIES_PAYLOAD_ALT: DeliveriesResponse = {
  ...DELIVERIES_PAYLOAD,
  character_guid: GUID_ALT,
  character_name: 'SecondAlt',
  totals: { count: 1, payment: 42_000, subsidy: 500, quantity: 7 },
  deliveries: [
    {
      timestamp: '2026-11-29T09:00:00Z',
      character: 'SecondAlt',
      cargo: 'Fresh Produce',
      quantity: 7,
      payment: 42_000,
      subsidy: 500,
      rp_mode: false,
      sender: 'Phuket Depot',
      destination: 'Bangkok Depot',
      job_id: null,
      job_name: null,
    },
  ],
};

export const JOBS_PAYLOAD_ALT: JobsResponse = {
  ...JOBS_PAYLOAD,
  character_guid: GUID_ALT,
  character_name: 'SecondAlt',
  history: [
    {
      id: 23,
      name: OTHER_CHARACTER_CANARY,
      latest_timestamp: '2026-11-29T09:00:00Z',
      fulfilled: 7,
      payment: 42_000,
      subsidy: 500,
      completion_bonus: 1_000,
      bonus_multiplier: 1.25,
    },
  ],
};

export const GOV_PAYLOAD_ALT: GovResponse = {
  ...GOV_PAYLOAD,
  character_guid: GUID_ALT,
  character_name: 'SecondAlt',
  is_employee: false,
  until: null,
  contributions: 0,
  level: 1,
  monthly: GOV_MONTHS.map((month) => ({ month, contribution: 0 })),
  recent: [],
};

export const SUMMARY_PAYLOAD_ALT: SummaryResponse = {
  ...SUMMARY_PAYLOAD,
  character_guid: GUID_ALT,
  character_name: 'SecondAlt',
  deliveries_30d: 1,
  loan_balance: 12_345,
  is_gov_employee: false,
};

export const ALT_DASHBOARD_PAYLOADS = {
  bank: BANK_PAYLOAD_ALT,
  deliveries: DELIVERIES_PAYLOAD_ALT,
  jobs: JOBS_PAYLOAD_ALT,
  gov: GOV_PAYLOAD_ALT,
  summary: SUMMARY_PAYLOAD_ALT,
} as const;

/**
 * Distinct data for the two same-named characters. Each endpoint's marker is
 * rendered somewhere on its page, so a wrong-GUID scope is visible.
 */
export const TWIN_PAYLOADS_A = {
  bank: {
    ...BANK_PAYLOAD,
    character_guid: GUID_TWIN_A,
    character_name: TWIN_NAME,
    balance: 101_101,
    ledger: [{ date: '2026-11-28', description: TWIN_CANARY_A, amount: 101 }],
  },
  deliveries: {
    ...DELIVERIES_PAYLOAD,
    character_guid: GUID_TWIN_A,
    character_name: TWIN_NAME,
    totals: { count: 11, payment: 11_011, subsidy: 110, quantity: 11 },
    deliveries: [
      {
        ...DELIVERIES_PAYLOAD.deliveries[0]!,
        character: TWIN_NAME,
        cargo: TWIN_CANARY_A,
      },
    ],
  },
  jobs: {
    ...JOBS_PAYLOAD,
    character_guid: GUID_TWIN_A,
    character_name: TWIN_NAME,
    history: [
      {
        ...JOBS_PAYLOAD.history[0]!,
        name: TWIN_CANARY_A,
      },
    ],
  },
  gov: {
    ...GOV_PAYLOAD,
    character_guid: GUID_TWIN_A,
    character_name: TWIN_NAME,
    contributions: 111_111,
    level: 1,
  },
  summary: {
    ...SUMMARY_PAYLOAD,
    character_guid: GUID_TWIN_A,
    character_name: TWIN_NAME,
    deliveries_30d: 13,
    loan_balance: 111,
  },
} as const;

export const TWIN_PAYLOADS_B = {
  bank: {
    ...BANK_PAYLOAD,
    character_guid: GUID_TWIN_B,
    character_name: TWIN_NAME,
    balance: 202_202,
    ledger: [{ date: '2026-11-28', description: TWIN_CANARY_B, amount: 202 }],
  },
  deliveries: {
    ...DELIVERIES_PAYLOAD,
    character_guid: GUID_TWIN_B,
    character_name: TWIN_NAME,
    totals: { count: 22, payment: 22_022, subsidy: 220, quantity: 22 },
    deliveries: [
      {
        ...DELIVERIES_PAYLOAD.deliveries[0]!,
        character: TWIN_NAME,
        cargo: TWIN_CANARY_B,
      },
    ],
  },
  jobs: {
    ...JOBS_PAYLOAD,
    character_guid: GUID_TWIN_B,
    character_name: TWIN_NAME,
    history: [
      {
        ...JOBS_PAYLOAD.history[0]!,
        name: TWIN_CANARY_B,
      },
    ],
  },
  gov: {
    ...GOV_PAYLOAD,
    character_guid: GUID_TWIN_B,
    character_name: TWIN_NAME,
    contributions: 222_222,
    level: 2,
  },
  summary: {
    ...SUMMARY_PAYLOAD,
    character_guid: GUID_TWIN_B,
    character_name: TWIN_NAME,
    deliveries_30d: 37,
    loan_balance: 222,
  },
} as const;

/**
 * Deterministic daily series for the mock backend. Dates and values are
 * synthetic and depend only on (metric, days) so SSR and browser agree.
 */
export function seriesPayload(metric: string, days: number): SeriesResponse {
  const start = Date.UTC(2026, 10, 29);
  const dayMs = 86_400_000;
  const points: SeriesPoint[] = Array.from({ length: days }, (_, index) => {
    const date = new Date(start - (days - 1 - index) * dayMs).toISOString().slice(0, 10);
    let value = 100 + index;
    if (metric === 'bank_balance') value = 120_000 + index * 10 + (index % 7) * 5;
    if (metric === 'deliveries') value = ((index * 37) % 200) + 50;
    if (metric === 'gov') value = index % 5 === 0 ? 5_000 : 250;
    if (metric === 'jobs') value = 50 + (index % 4) * 25;
    return { date, value: String(value) };
  });
  return { metric, days, points };
}

export const COMMANDS_PAYLOAD: CommandsResponse = {
  commands: [
    {
      command: 'bank',
      aliases: ['balance'],
      description: 'Show your balance and recent ledger.',
      category: 'Money',
      deprecated: false,
      webPanel: '/dashboard/bank',
    },
    {
      command: 'jobs',
      aliases: ['job'],
      description: 'List active delivery jobs.',
      category: 'Jobs',
      deprecated: false,
      webPanel: '/dashboard/jobs',
    },
    {
      command: 'tp',
      aliases: ['teleport'],
      description: 'Teleport to a saved waypoint.',
      category: 'Travel',
      deprecated: false,
      webPanel: null,
    },
    {
      command: 'oldpay',
      aliases: [],
      description: 'Legacy payment command.',
      category: 'Money',
      deprecated: true,
      webPanel: null,
    },
  ],
};

/** Default success payloads used by the in-process mock backend. */
export const STREAK_PAYLOAD: StreakResponse = {
  // 9-day streak: one shield banked (at 7), 5 days to the next one, tag live.
  current_streak: 9,
  shields_available: 1,
  shields_earned: 1,
  shields_used: 0,
  next_shield_in: 5,
  shield_every_days: 7,
  claimed_today: false,
  last_claim_date: '2026-11-29',
  next_reward: 100_000,
  max_reward: 100_000,
  name_tag: 'L9',
  tag_min_streak: 4,
};

/** Below the tag threshold: no tag, nothing banked yet. */
export const STREAK_LOW_PAYLOAD: StreakResponse = {
  ...STREAK_PAYLOAD,
  current_streak: 3,
  shields_available: 0,
  shields_earned: 0,
  next_shield_in: 4,
  next_reward: 66_666,
  name_tag: null,
};

export const CHAT_PAYLOAD: ChatHistoryResponse = {
  target_language: 'en',
  messages: [
    {
      id: 9001,
      timestamp: '2026-11-30T10:01:00Z',
      character_name: 'ChatDriver',
      text: 'Halo semua, ada job ke Pelabuhan?',
      translated_text: 'Hi everyone, is there a job to the Harbour?',
      detected_language: 'id',
    },
    {
      id: 9002,
      timestamp: '2026-11-30T10:02:00Z',
      character_name: 'ChatDriver',
      text: 'Meeting at the depot in five minutes.',
      translated_text: null,
      detected_language: null,
    },
  ],
};

/** Empty feed: the page must render its empty state, not a blank panel. */
export const CHAT_EMPTY_PAYLOAD: ChatHistoryResponse = {
  target_language: 'en',
  messages: [],
};

export const PRESENCE_PAYLOAD: PresenceResponse = {
  online: true,
  character_guid_present: true,
  vehicle_present: true,
  on_duty: false,
  afk: false,
  checked_at: '2026-12-06T18:00:00Z',
};

export const DASHBOARD_PAYLOADS = {
  bank: BANK_PAYLOAD,
  deliveries: DELIVERIES_PAYLOAD,
  jobs: JOBS_PAYLOAD,
  gov: GOV_PAYLOAD,
  summary: SUMMARY_PAYLOAD,
  commands: COMMANDS_PAYLOAD,
  streak: STREAK_PAYLOAD,
  chat: CHAT_PAYLOAD,
} as const;

/** Every canary-bearing payload: assertions must find none of their strings. */
export const OTHER_PLAYER_PAYLOADS = {
  me: OTHER_PLAYER_ME,
  bank: OTHER_PLAYER_BANK,
  deliveries: OTHER_PLAYER_DELIVERIES,
  jobs: OTHER_PLAYER_JOBS,
} as const;
