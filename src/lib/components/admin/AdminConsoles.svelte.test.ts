import { page } from '@vitest/browser/context';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type {
  AdminAuditResponse,
  AdminEconomyResponse,
  AdminPlayerDetailResponse,
  AdminPlayersResponse,
  AdminSummaryResponse,
  AdminWorldResponse,
} from '$lib/api/types/admin';
import AdminEconomyConsole from './AdminEconomyConsole.svelte';
import AdminOverviewPanel from './AdminOverviewPanel.svelte';
import AdminPlayersConsole from './AdminPlayersConsole.svelte';
import AdminWorldConsole from './AdminWorldConsole.svelte';

const SUMMARY: AdminSummaryResponse = {
  counts: {
    players_total: 42,
    characters_total: 65,
    online_count: null,
    active_rescues: 1,
    active_bounties: 2,
    active_events: 1,
    muted_characters: 3,
    forced_names: 1,
    recent_audits_24h: 8,
  },
  alerts: [
    {
      id: 'mod_unavailable',
      severity: 'warn',
      title: 'Mod server unreachable',
      detail: 'Live roster degraded.',
      href: '/admin/players',
    },
  ],
};

const AUDIT: AdminAuditResponse = {
  items: [
    {
      id: 1,
      actor_player_id: 9001,
      actor_name: 'AdminUser',
      action: 'admin_mute_player',
      target_kind: 'player',
      target_id: '777',
      outcome: 'ok',
      detail: { duration_minutes: 30 },
      request_id: 'req-1',
      created_at: '2026-12-06T20:00:00Z',
    },
  ],
};

const PLAYERS: AdminPlayersResponse = {
  items: [
    {
      target_id: 777,
      unique_id: 777,
      discord_user_id: 123456,
      discord_name: 'DriverOne',
      forced_name: null,
      muted: false,
      muted_until: null,
      admin: false,
      online: true,
      online_character_guid: 'GUID777',
      characters: [
        {
          id: 10,
          guid: 'GUID777',
          name: 'DriverOne',
          custom_name: null,
          no_teleport: false,
          online: true,
        },
      ],
    },
  ],
};

const DETAIL: AdminPlayerDetailResponse = {
  target_id: 777,
  unique_id: 777,
  discord_user_id: 123456,
  discord_name: 'DriverOne',
  forced_name: null,
  muted: false,
  muted_until: null,
  admin: false,
  suspect: false,
  online: true,
  notes: '',
  characters: [
    {
      id: 10,
      guid: 'GUID777',
      name: 'DriverOne',
      custom_name: null,
      forced_name: null,
      no_teleport: false,
      muted: false,
      banned: false,
      rp_mode: false,
      gov_employee: false,
      jailed: false,
      jailed_until: null,
      police_on_duty: false,
      wanted: null,
      online: true,
      last_online: null,
    },
  ],
};

const WORLD: AdminWorldResponse = {
  assets: {
    teleport_points: [{ id: 5, name: 'Harbor', x: 100, y: 200, z: 300 }],
    garages: [],
    dealerships: [],
    fuel_pumps: [],
    delivery_points: [],
    spawnable_kinds: ['teleport_point', 'garage', 'fuel_pump', 'dealership'],
  },
};

const ECONOMY: AdminEconomyResponse = {
  job_posting: {
    posting_rate_multiplier: 1.0,
    target_success_rate: 0.5,
    min_multiplier: 0.5,
    max_multiplier: 1.5,
    min_active_jobs: 3,
    max_posts_per_tick: 3,
    treasury_sensitivity: 1.5,
    treasury_cap_ratio: 4.0,
    treasury_reserve_days: 7,
    auto_treasury_equilibrium: true,
    activity_target_jobs_per_day: 20,
    activity_sensitivity: 0.5,
    activity_min_multiplier: 0.6,
    activity_max_multiplier: 1.4,
    trade_priority_enabled: false,
    trade_boost_multiplier: 2.0,
    trade_suppress_multiplier: 0.5,
    storage_urgency_weight: 1.0,
  },
  bank_policy: {
    daily_interest_rate: 0.022,
    gov_salary_multiplier: 2.0,
    wealth_tax_multiplier: 1.0,
  },
  wanted: {
    police_required: true,
    markwanted_ttl_minutes: 60,
  },
};

describe('Admin console components', () => {
  it('renders overview KPIs with graceful Unavailable count and audit tab', async () => {
    await render(AdminOverviewPanel, {
      summary: { state: 'ok', data: SUMMARY },
      audit: { state: 'ok', data: AUDIT },
      initialTab: 'overview',
    });

    await expect.element(page.getByText('Unavailable')).toBeVisible();
    await expect.element(page.getByText('Mod server unreachable')).toBeVisible();

    await page.getByRole('tab', { name: 'Audit Log' }).click();
    await expect.element(page.getByText('admin_mute_player')).toBeVisible();
    await expect.element(page.getByText('AdminUser')).toBeVisible();
  });

  it('renders player moderation drawer and confirms mute action in ConfirmModal', async () => {
    await render(AdminPlayersConsole, {
      players: { state: 'ok', data: PLAYERS },
      selectedDetail: { state: 'ok', data: DETAIL },
      query: 'Driver',
    });

    await expect.element(page.getByTestId('admin-player-detail-card')).toBeVisible();
    await page.getByTestId('admin-mute-btn').click();
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await expect.element(page.getByText('Mute player?')).toBeVisible();
  });

  it('renders world assets and requires REMOVE phrase before removing asset', async () => {
    await render(AdminWorldConsole, {
      world: { state: 'ok', data: WORLD },
    });

    await expect.element(page.getByText('Harbor')).toBeVisible();
    await page.getByTestId('remove-tp-5').click();
    const dialog = page.getByRole('dialog');
    await expect.element(dialog).toBeVisible();
    const removeBtn = dialog.getByRole('button', { name: 'Remove', exact: true });
    await expect.element(removeBtn).toBeDisabled();
    await dialog.getByLabelText(/Type REMOVE to confirm/i).fill('REMOVE');
    await expect.element(removeBtn).toBeEnabled();
  });

  it('renders economy knobs and confirms save via ConfirmModal', async () => {
    await render(AdminEconomyConsole, {
      economy: { state: 'ok', data: ECONOMY },
    });

    await expect.element(page.getByTestId('admin-economy-section-job_posting')).toBeVisible();
    await expect.element(page.getByTestId('admin-economy-section-bank_policy')).toBeVisible();
    await expect.element(page.getByTestId('admin-economy-section-wanted')).toBeVisible();

    await page.getByTestId('admin-economy-save-btn').click();
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await expect.element(page.getByText('Update live economy knobs?')).toBeVisible();
  });
});
