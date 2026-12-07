/**
 * Wave 3 Track C Playwright QA suite verifying accessibility landmarks,
 * non-empty headings, mobile drawer navigation, zero horizontal overflow across
 * desktop (1280x800) and mobile (390x844), and zero console/page errors across
 * all Wave 1 & Wave 2 routes.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { createServer as createHttpServer, type Server as HttpServer } from 'node:http';
import { createServer as createNetServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  DASHBOARD_PAYLOADS,
  DISCORD_CONFIG,
  GUID_DRIVER,
  ME_PAYLOAD,
  SYNTHETIC_DISCORD_ID,
  makeBackendJwt,
  seriesPayload,
} from './fixtures/dashboard';
import { TEST_SECRET, signedSession } from './session-fixture';

const QA_ROUTES = [
  '/',
  '/bank',
  '/loans',
  '/gov',
  '/economy',
  '/events',
  '/events/scheduled/10',
  '/radio',
  '/assistance',
  '/vehicles',
  '/rentals',
  '/decals',
  '/power',
  '/travel',
  '/status',
  '/community',
  '/community/criminals',
  '/credits',
  '/character',
  '/settings',
  '/commands',
  '/deliveries',
  '/jobs',
  '/chat',
] as const;

const WAVE_MOCKS: Record<string, unknown> = {
  '/api/dashboard/presence': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    online: true,
    rp_mode: false,
    location: { x: 1200, y: 2400, z: 50, zone: 'Jeju Harbor' },
  },
  '/api/dashboard/loans': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    credit_score: 720,
    credit_label: 'Good',
    loan_balance: 40_000,
    max_loan: 300_000,
    max_loan_reason: null,
    repayment_rate: 0.25,
    saving_rate: 0.05,
    npl: null,
    has_delivery_history: true,
    history: [
      {
        id: 1,
        journal_id: 101,
        date: '2026-11-28',
        created_at: '2026-11-28T10:00:00Z',
        description: 'Loan repayment',
        debit: 2500,
        credit: 0,
        amount: -2500,
        kind: 'repayment',
      },
    ],
  },
  '/api/dashboard/gov/overview': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    is_gov_employee: true,
    gov_employee_level: 3,
    gov_employee_until: '2026-12-10T00:00:00Z',
    gov_employee_contributions: 1_200_000,
    rank: 4,
    total_ranked: 42,
    top_10: [{ rank: 1, name: 'TestDriver', contributions: 1_200_000 }],
    reject_ubi: false,
    driver_level: 15,
    ubi_multiplier: 1.5,
    treasury_balance: 50_000_000,
    treasury_floor: 10_000_000,
    ubi_active: true,
    ubi_scale: 1,
    activity_scale: 1,
    salary_multiplier: 1.2,
    gov_salary_multiplier: 1.3,
    is_police_on_duty: false,
    estimated_active_payout: 12_000,
    estimated_afk_payout: 3_000,
    ubi_payouts: [],
    ubi_30d_total: 120_000,
  },
  '/api/dashboard/gov/treasury': {
    balance: 50_000_000,
    treasury_balance: 50_000_000,
    reserves_balance: 20_000_000,
    surplus: 500_000,
    total_income: 2_500_000,
    total_expenses: 2_000_000,
    nirc_amount: 100_000,
    wealth_tax_collected: 250_000,
    date_start: '2026-11-01',
    date_end: '2026-11-30',
    days: 30,
    is_snapshot: false,
    income: { total: 2_500_000, breakdown: {} },
    expenses: { total: 2_000_000, breakdown: {} },
    trend: {
      labels: ['2026-11-28', '2026-11-29'],
      income: { totals: [1_200_000, 1_300_000] },
      expenses: { totals: [1_000_000, 1_000_000] },
      surplus: [200_000, 300_000],
      treasury_balance: [49_700_000, 50_000_000],
      reserves_balance: [20_000_000, 20_000_000],
    },
    archive: [],
    top_donors: [{ rank: 1, name: 'TestDriver', total_donations: 250_000 }],
    ministry_term: null,
    recent_elections: [],
  },
  '/api/v1/economy/overview/': {
    treasury_balance: 50_000_000,
    total_donations_all_time: 12_000_000,
    total_subsidy_spend_all_time: 8_000_000,
    active_loan_count: 14,
    npl_count: 1,
  },
  '/api/v1/economy/contributors/': [
    { character_id: 1001, name: 'TestDriver', units: 240, payment: 480_000, score: 950 },
  ],
  '/api/v1/economy/sectors/': [
    { sector: 'Logistics', amount: 1200, capacity: 2000, fill: 0.6, starved_sites: 0 },
  ],
  '/api/v1/economy/depots/': [
    {
      guid: 'depot-1',
      name: 'Jeju Harbor Depot',
      storages: [{ cargo: 'Steel Coils', kind: 'output', amount: 120, capacity: 500 }],
      units_24h: 80,
      deliveries_24h: 4,
      units_7d: 520,
      deliveries_7d: 25,
    },
  ],
  '/api/v1/economy/npl/': [],
  '/api/dashboard/events': {
    live: [],
    upcoming: [
      {
        id: 11,
        name: 'Next Weekly Sprint',
        status: 'upcoming',
        start_time: '2099-01-01T14:00:00Z',
        end_time: null,
        description: 'Weekly club cup race.',
        time_trial: false,
        track_name: 'Jeju Circuit',
        num_laps: 3,
        race_setup_hash: null,
        championship: { id: 1, name: 'Club Cup' },
        tt_class: null,
        allowed_vehicle_types: ['Small'],
        discord_event_id: null,
        discord_thread_id: null,
        discord_url: null,
      },
    ],
    active_scheduled: [],
    past_scheduled: [
      {
        id: 10,
        name: 'Last Week Touge',
        status: 'completed',
        start_time: '2026-11-20T14:00:00Z',
        end_time: '2026-11-20T16:00:00Z',
        description: 'Multi-heat hillclimb.',
        time_trial: false,
        track_name: 'Hallasan Pass',
        num_laps: 2,
        race_setup_hash: null,
        championship: { id: 1, name: 'Club Cup' },
        tt_class: null,
        allowed_vehicle_types: ['Small'],
        discord_event_id: null,
        discord_thread_id: null,
        discord_url: null,
        run_count: 2,
        live_run_count: 0,
        participant_count: 4,
        winner_name: 'TestDriver',
        best_time: 142.5,
        podium: [
          {
            position: 1,
            character_name: 'TestDriver',
            character_guid: GUID_DRIVER,
            laps: 2,
            section_index: 0,
            finished: true,
            disqualified: false,
            net_time: 142.5,
            best_lap_time: 70.2,
          },
        ],
      },
    ],
    past: [],
    championships: [],
  },
  '/api/dashboard/events/scheduled/10': {
    id: 10,
    name: 'Last Week Touge',
    status: 'completed',
    start_time: '2026-11-20T14:00:00Z',
    end_time: '2026-11-20T16:00:00Z',
    description: 'Multi-heat hillclimb.',
    time_trial: false,
    championship: { id: 1, name: 'Club Cup' },
    tt_class: null,
    allowed_vehicle_types: ['Small'],
    discord_event_id: null,
    discord_thread_id: null,
    discord_url: null,
    race_setup: {
      track_name: 'Hallasan Pass',
      num_laps: 2,
      num_sections: 6,
      hash: null,
      vehicles: [],
      engines: [],
      max_hp: null,
      tt_class_name: null,
      allowed_vehicle_types: ['Small'],
      level_rules: {},
    },
    run_count: 1,
    live_run_count: 0,
    participant_count: 1,
    fastest_lap: {
      character_name: 'TestDriver',
      character_guid: GUID_DRIVER,
      best_lap: 70.2,
      vehicle_key: 'Tuscan',
      vehicle_name: 'Tuscan',
    },
    rankings: [
      {
        position: 1,
        participant_id: 101,
        character_id: 1,
        character_name: 'TestDriver',
        character_guid: GUID_DRIVER,
        vehicle_key: 'Tuscan',
        vehicle_name: 'Tuscan',
        net_time: 142.5,
        total_time: 142.5,
        best_lap: 70.2,
        best_lap_time: 70.2,
        lap_times: [72.3, 70.2],
        gap_ms: 0,
        laps: 2,
        section_index: 0,
        finished: true,
        disqualified: false,
        dnf: false,
        wrong_engine: false,
        wrong_vehicle: false,
        team: null,
        game_event_id: 501,
        game_event_name: 'Heat 1',
        attempts_count: 1,
        runs_count: 1,
        points: 10,
      },
    ],
    runs: [
      {
        id: 501,
        guid: 'RUN-501',
        name: 'Heat 1',
        state: 3,
        state_label: 'Finished',
        start_time: '2026-11-20T14:15:00Z',
        last_updated: '2026-11-20T14:30:00Z',
        race_legality: 'legal',
        track_name: 'Hallasan Pass',
        num_laps: 2,
        participant_count: 1,
        winner_name: 'TestDriver',
        best_time: 142.5,
        best_lap_time: 70.2,
        podium: [],
      },
    ],
  },
  '/api/championships_list/': [],
  '/api/dashboard/radio': {
    online: true,
    now_playing: {
      playing: true,
      song_title: 'Midnight Highway',
      folder: 'Synthwave',
      requester: 'TestDriver',
      like_count: 4,
    },
    listeners: 7,
    queued_songs: [
      {
        position: 1,
        song_title: 'Gas Gas Gas',
        song_url: 'https://youtu.be/gas',
        requester_name: 'Bravo',
      },
    ],
    recent_requests: [],
    top_liked: [],
  },
  '/api/dashboard/radio/my-requests': {
    online: true,
    requests: [
      {
        id: 1,
        song_title: 'Midnight Highway',
        song_url: 'https://youtu.be/midnight',
        requester_name: 'TestDriver',
        requested_at: '2026-12-07T08:00:00Z',
        can_rerequest: false,
        blocked_reason: 'now_playing',
      },
      {
        id: 2,
        song_title: 'Running in the 90s',
        song_url: 'https://youtu.be/90s',
        requester_name: 'TestDriver',
        requested_at: '2026-12-01T08:00:00Z',
        can_rerequest: true,
        blocked_reason: null,
      },
    ],
  },
  '/api/dashboard/radio/playlists': {
    online: true,
    my_playlists: [],
    community_playlists: [],
    play_cap: 10,
  },
  '/api/dashboard/assistance/status': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    online: true,
    rp_mode: false,
    rp_disable_unlock_at: null,
    rp_cooldown_remaining_minutes: 0,
    open_rescues_count: 0,
    rescue_cooldown_remaining_seconds: 0,
    cooldown_remaining_seconds: 0,
    refuel: {
      in_vehicle: true,
      fuel_now: 32,
      capacity: 60,
      litres_needed: 28,
      fuel_label: 'diesel',
      billed_rate: 120,
      call_out: 500,
      estimated_fee: 3860,
      bank_balance: 125_000,
      can_afford: true,
      rp_blocked: false,
      already_full: false,
    },
    repair: {
      in_active_event: false,
      active_event_id: null,
      active_event_name: null,
      countdown_active: false,
    },
  },
  '/api/dashboard/rescue/board': {
    open_rescues: [],
    cooldown_remaining_seconds: 0,
  },
  '/api/dashboard/vehicles': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    items: [
      {
        id: 11,
        vehicle_key: 'Goliath_01',
        vehicle_name: 'Goliath Heavy Hauler',
        alias: 'Big Red',
        rental: false,
        is_company: false,
        cost: 250_000,
        parts_count: 8,
        has_decal: false,
      },
    ],
  },
  '/api/dashboard/rentals': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    own: [],
    market: [],
  },
  '/api/dashboard/decals': {
    items: [],
  },
  '/api/dashboard/power/vehicles': {
    vehicles: [
      {
        id: 'Goliath',
        name: 'Goliath',
        default_engine: 'V8_500',
        category: 'Truck',
        fuel: 'diesel',
        chassis_kg: 6500,
      },
    ],
    classes: [{ id: 1, name: 'S', max_hp: 800 }],
  },
  '/api/dashboard/power/parts': {
    vehicle: 'Goliath',
    vehicle_name: 'Goliath',
    default_engine: 'V8_500',
    chassis_kg: 6500,
    parts: [],
    engines: [
      {
        id: 'V8_500',
        slot: 'engine',
        type: 'Engine',
        engine_asset: 'V8_500',
        category: 'Truck',
        mass_kg: 720,
        cost: 45_000,
        fuel: 'diesel',
        is_default: true,
      },
    ],
    intakes: [],
    turbochargers: [],
    provenance: { model_version: '1.0', data_version: '2026.1' },
  },
  '/api/dashboard/power/setup': {
    vehicle: 'Goliath',
    vehicle_name: 'Goliath',
    engine_part: 'V8_500',
    engine_asset: 'V8_500',
    intake_part: null,
    turbo_part: null,
    fuel: 'diesel',
    is_ev: false,
    max_rpm: 3000,
    hp: 500,
    peak_power_kw: 373,
    peak_power_rpm: 2200,
    peak_torque_nm: 2100,
    peak_torque_rpm: 1400,
    engine_mass_kg: 720,
    chassis_kg: 6500,
    parts_kg: 720,
    weight_kg: 7220,
    power_to_weight: 69.25,
    cost: 45_000,
    model_version: '1.0',
    data_version: '2026.1',
    curve_points: [
      { rpm: 1000, torque_nm: 1800, power_hp: 250 },
      { rpm: 2200, torque_nm: 1600, power_hp: 500 },
    ],
  },
  '/api/dashboard/power/version': {
    model_version: '1.0',
    data_version: '2026.1',
    generated: '2026-12-01T00:00:00Z',
    validation: {},
    validation_integra: {},
    sources: {},
  },
  '/api/dashboard/travel/points': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    online: true,
    rp_mode: false,
    teleport_locked: false,
    block_reason: null,
    cooldown_remaining_seconds: 0,
    can_teleport: true,
    points: [{ name: 'Jeju Harbor', x: 100, y: 200, z: 10, distance_km: 4.2, restricted: false }],
  },
  '/api/v1/server/status/': {
    timestamp: '2026-12-06T20:00:00Z',
    num_players: 18,
    fps: 60,
    used_memory: 4_294_967_296,
    fd_total: 420,
    fd_max_num: 65536,
  },
  '/api/v1/server/status/history/': [
    {
      timestamp: '2026-12-06T19:00:00Z',
      num_players: 14,
      fps: 59,
      used_memory: 4_000_000_000,
      fd_total: 400,
      fd_max_num: 65536,
    },
    {
      timestamp: '2026-12-06T20:00:00Z',
      num_players: 18,
      fps: 60,
      used_memory: 4_294_967_296,
      fd_total: 420,
      fd_max_num: 65536,
    },
  ],
  '/api/players/': [{ name: 'TestDriver', unique_id: '76561198000000001' }],
  '/api/active_events': { active_events: [] },
  '/api/dashboard/community': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    news: [
      {
        id: 1,
        title: 'Weekend Convoy',
        body: 'Meet at Jeju Harbor.',
        created_at: '2026-12-01T12:00:00Z',
        expires_at: null,
      },
    ],
    top_thanked: [{ rank: 1, name: 'TestDriver', thanks_30d: 12 }],
    recent_thanks: [],
    online_count: 18,
    online_players: ['TestDriver'],
    active_bounties_count: 1,
    my_thanks: { received_30d: 5, given_30d: 3 },
  },
  '/api/dashboard/social/thanks': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    received_30d: 5,
    given_30d: 3,
    recent: [],
    leaderboard_30d: [{ rank: 1, name: 'TestDriver', thanks_30d: 12 }],
    online_recipients: [],
  },
  '/api/dashboard/criminals': {
    active_bounties: [],
    leaderboard: [],
    boss: null,
    boss_cut_ratio: 0.1,
    boss_cut_percent: 10,
    total_active_bounty: 0,
    caller: {
      character_guid: GUID_DRIVER,
      character_name: 'TestDriver',
      criminal_score: 0,
      criminal_level: 1,
      rank: null,
      is_boss: false,
      boss_cut_ratio: 0.1,
      boss_cut_percent: 10,
      is_wanted: false,
      active_wanted: null,
    },
    risk_ladder: [],
  },
  '/api/dashboard/credits': {
    title: 'Credits',
    intro: 'ASEAN Motor Club contributors and community maintainers.',
    sections: [
      {
        title: 'Maintainers',
        subtitle: null,
        entries: [{ label: 'Core', names: ['TestDriver'], note: null, raw: 'TestDriver' }],
      },
    ],
    raw_lines: [],
  },
  '/api/dashboard/character': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    name: 'TestDriver',
    custom_name: null,
    last_online: '2026-12-06T18:00:00Z',
    last_vehicle_key: 'Goliath',
    levels: { driver: 15, bus: 2, taxi: 1, police: 0, truck: 12, wrecker: 3, racer: 5, gov: 3 },
    flags: {
      is_gov_employee: true,
      gov_employee_until: '2026-12-10T00:00:00Z',
      police_on_duty: false,
      rp_mode: false,
      reject_ubi: false,
      no_teleport: false,
      exclusive_progression: false,
      is_wanted: false,
      wanted_stars: 0,
      is_jailed: false,
      jailed_until: null,
      is_name_locked: false,
      forced_name: null,
      guild_abbreviation: 'AMC',
      guild_name: 'ASEAN Motor Club',
    },
    totals: {
      bank_balance: 125_000,
      loan_balance: 40_000,
      credit_score: 720,
      credit_label: 'Good',
      cash: 5_000,
      total_donations: 25_000,
      gov_contributions: 1_200_000,
      police_confiscated_total: 0,
      criminal_score: 0,
      respect: 42,
      deliveries_count: 40,
      deliveries_payment: 250_000,
      deliveries_subsidy: 25_000,
      total_session_seconds: 36_000,
      saving_rate: 0.05,
      loan_repayment_rate: 0.25,
    },
    rename_policy: {
      max_length: 24,
      locked: false,
      forced_name: null,
      cooldown_seconds: 86400,
      cooldown_remaining_seconds: 0,
    },
  },
  '/api/dashboard/character/location': {
    character_guid: GUID_DRIVER,
    character_name: 'TestDriver',
    x: 1200,
    y: 2400,
    z: 50,
    zone: 'Jeju Harbor',
    region: 'Jeju',
    nearest_point: 'Jeju Harbor',
    nearest_point_distance_m: 120,
    vehicle_key: 'Goliath',
    timestamp: '2026-12-06T18:00:00Z',
  },
  '/api/dashboard/player': {
    player_id: 424242,
    language: 'en-gb',
    language_label: 'English',
    available_languages: [
      { code: 'en-gb', label: 'English' },
      { code: 'id', label: 'Bahasa Indonesia' },
      { code: 'zh-hans', label: '简体中文' },
    ],
    discord_user_id: SYNTHETIC_DISCORD_ID,
    discord_name: 'Synthetic Member',
    verified: true,
    member: true,
    social_score: 42,
    login_streak: 9,
    job_streak: 4,
    longest_job_streak: 7,
    forced_name: null,
    characters: [
      {
        id: 1001,
        guid: GUID_DRIVER,
        name: 'TestDriver',
        custom_name: null,
        last_online: '2026-12-06T18:00:00Z',
        driver_level: 15,
        is_gov_employee: true,
        rp_mode: false,
        reject_ubi: false,
        saving_rate: 0.05,
        loan_repayment_rate: 0.25,
      },
    ],
    capabilities: {
      admin: false,
      police_on_duty: false,
      gov_employee: true,
      event_staff: false,
    },
  },
};

function startQaMockBackend(): Promise<{ url: string; close(): Promise<void> }> {
  const server: HttpServer = createHttpServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const json = (status: number, value: unknown): void => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(value));
    };

    if (url.pathname === '/api/auth/discord/config') return json(200, DISCORD_CONFIG);
    if (url.pathname === '/api/auth/discord/token') {
      return json(200, {
        session_token: makeBackendJwt({ member: true }),
        discord_user: {
          id: SYNTHETIC_DISCORD_ID,
          username: 'synthetic_member',
          global_name: ME_PAYLOAD.discord_name,
          avatar: null,
        },
      });
    }
    if (url.pathname === '/api/dashboard/me') {
      return json(200, {
        ...ME_PAYLOAD,
        capabilities: {
          admin: false,
          police_on_duty: false,
          gov_employee: true,
          event_staff: false,
        },
      });
    }
    if (url.pathname === '/api/dashboard/stream') {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive',
      });
      res.write(
        `id: 1\nevent: snapshot\ndata: ${JSON.stringify({
          active_rescue_count: 0,
          active_event_count: 0,
          character_name: 'TestDriver',
          character_guid: GUID_DRIVER,
          timestamp: new Date().toISOString(),
        })}\n\n`,
      );
      req.on('close', () => {
        res.end();
      });
      return;
    }
    if (url.pathname === '/api/dashboard/chat/stream') {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive',
      });
      res.write(`: connected\n\n`);
      req.on('close', () => {
        res.end();
      });
      return;
    }
    if (
      url.pathname === '/api/dashboard/settings' ||
      url.pathname === '/api/dashboard/settings/language'
    ) {
      return json(200, { language: 'en-gb', label: 'English' });
    }
    if (url.pathname === '/api/dashboard/series') {
      const metric = url.searchParams.get('metric') ?? 'bank_balance';
      const days = Number(url.searchParams.get('days')) || 30;
      return json(200, seriesPayload(metric, days));
    }
    if (url.pathname === '/api/dashboard/bank/ledger') {
      return json(200, {
        character_id: 1001,
        character_name: 'TestDriver',
        character_guid: GUID_DRIVER,
        items: [],
        page: 1,
        limit: 50,
        total: 0,
        has_more: false,
      });
    }

    const dashKey = url.pathname.startsWith('/api/dashboard/')
      ? url.pathname.slice('/api/dashboard/'.length)
      : '';
    if (dashKey && dashKey in DASHBOARD_PAYLOADS) {
      return json(200, (DASHBOARD_PAYLOADS as Record<string, unknown>)[dashKey]);
    }
    if (url.pathname in WAVE_MOCKS) {
      return json(200, WAVE_MOCKS[url.pathname]);
    }
    return json(404, { error: 'not found' });
  });

  return new Promise((resolveReady) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      resolveReady({
        url: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise<void>((resolveClose, rejectClose) => {
            server.closeAllConnections?.();
            server.close((err) => (err ? rejectClose(err) : resolveClose()));
          }),
      });
    });
  });
}

async function freePort(): Promise<number> {
  const probe = createNetServer();
  await new Promise<void>((done) => probe.listen(0, '127.0.0.1', done));
  const port = (probe.address() as AddressInfo).port;
  await new Promise<void>((done) => probe.close(() => done()));
  return port;
}

async function waitForServer(url: string, logRef: () => string, timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${url}/`, { redirect: 'manual' });
      if (response.status < 500) return;
    } catch {
      // not listening yet
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`SSR dev server never became ready at ${url}\n${logRef()}`);
}

let backend: { url: string; close(): Promise<void> };
let app: ChildProcess;
let browser: Browser;
let page: Page;
let appUrl: string;
let serverLog = '';

beforeAll(async () => {
  backend = await startQaMockBackend();
  const port = await freePort();
  appUrl = `http://127.0.0.1:${port}`;

  app = spawn(
    process.execPath,
    [
      resolve(process.cwd(), 'node_modules/vite/bin/vite.js'),
      'dev',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: 'development',
        PUBLIC_API_BASE: `${backend.url}/api`,
        DASHBOARD_PUBLIC_URL: appUrl,
        SESSION_SECRET: TEST_SECRET,
        DASHBOARD_GUILD_ID: '1341775494026231859',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  app.stdout?.on('data', (chunk: Buffer) => (serverLog += chunk.toString()));
  app.stderr?.on('data', (chunk: Buffer) => (serverLog += chunk.toString()));

  browser = await chromium.launch({ headless: true });
  page = await browser.newPage();
  await waitForServer(appUrl, () => serverLog);
  const session = signedSession();
  await page.context().addCookies([
    {
      name: session.name,
      value: session.value,
      url: appUrl,
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await backend?.close();
  app?.kill('SIGTERM');
});

async function assertPageAccessibilityAndLayout(
  route: string,
  viewport: { width: number; height: number },
): Promise<void> {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const onPageError = (err: Error) => pageErrors.push(err.message);
  const onConsole = (msg: { type(): string; text(): string }) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsole);

  try {
    await page.setViewportSize(viewport);
    const response = await page.goto(`${appUrl}${route}`, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), `${route} HTTP status`).toBe(200);

    const main = page.locator('main#main-content');
    await main.waitFor({ state: 'visible' });

    const skipLink = page.locator('a[href="#main-content"]');
    expect(await skipLink.count(), `${route} skip link`).toBeGreaterThan(0);

    const h1 = page.getByRole('heading', { level: 1 }).first();
    await h1.waitFor({ state: 'visible' });
    const h1Text = ((await h1.textContent()) ?? '').trim();
    expect(h1Text.length, `${route} non-empty h1`).toBeGreaterThan(0);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.scrollWidth,
      `${route} at ${viewport.width}x${viewport.height} overflow (${overflow.scrollWidth} > ${overflow.innerWidth})`,
    ).toBeLessThanOrEqual(overflow.innerWidth + 1);

    if (viewport.width < 1024) {
      const mobileTrigger = page.getByRole('button', { name: 'Open navigation menu' });
      await mobileTrigger.waitFor({ state: 'visible' });
    } else {
      const desktopNav = page.getByTestId('dashboard-nav');
      await desktopNav.waitFor({ state: 'visible' });
    }

    expect(pageErrors, `${route} uncaught page errors`).toEqual([]);
    expect(consoleErrors, `${route} console errors`).toEqual([]);
  } finally {
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
  }
}

describe('restructure QA: desktop and mobile layout & accessibility', () => {
  it('passes layout, landmark, heading, and zero-error checks at desktop 1280x800', async () => {
    for (const route of QA_ROUTES) {
      await assertPageAccessibilityAndLayout(route, { width: 1280, height: 800 });
    }
  }, 45_000);

  it('passes layout, landmark, heading, and zero-error checks at mobile 390x844', async () => {
    for (const route of QA_ROUTES) {
      await assertPageAccessibilityAndLayout(route, { width: 390, height: 844 });
    }
  }, 45_000);

  it('opens and closes the mobile navigation drawer cleanly at 390x844', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${appUrl}/bank`, { waitUntil: 'networkidle' });

    const openBtn = page.getByRole('button', { name: 'Open navigation menu' });
    await openBtn.click();

    const dialog = page.getByRole('dialog', { name: 'Navigation menu' });
    await dialog.waitFor({ state: 'visible' });
    expect(await dialog.getAttribute('aria-modal')).toBe('true');

    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  });

  it('switches cleanly across all 6 themes (including Frutiger Aero & Classic 98) with SSR persistence', async () => {
    const themeIds = ['ledger', 'tarmac', 'vista', 'win98', 'wangan', 'teak'] as const;
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${appUrl}/settings`, { waitUntil: 'networkidle' });

    const seenFonts = new Set<string>();
    for (const themeId of themeIds) {
      await page.getByTestId(`settings-theme-${themeId}`).click();
      await page.waitForFunction((id) => document.documentElement.dataset.theme === id, themeId);

      // Reload to verify SSR hooks.server.ts injects the persisted cookie theme cleanly
      await page.reload({ waitUntil: 'networkidle' });
      const ssrTheme = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        font: getComputedStyle(document.body).fontFamily,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(ssrTheme.theme).toBe(themeId);
      expect(ssrTheme.scrollWidth).toBeLessThanOrEqual(ssrTheme.innerWidth + 1);
      seenFonts.add(ssrTheme.font);
    }

    // Different themes genuinely change typography
    expect(seenFonts.size).toBeGreaterThanOrEqual(4);
  });
});
