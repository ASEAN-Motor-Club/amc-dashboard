import { page } from '@vitest/browser/context';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { PowerPartsResponse, PowerSetupResponse, PowerVehicle } from '$lib/api/types/power';
import type { TravelPointsResponse } from '$lib/api/types/travel';
import PowerCalculator from './PowerCalculator.svelte';
import StatusTelemetry from './StatusTelemetry.svelte';
import TravelDirectory from './TravelDirectory.svelte';

const VEHICLES: PowerVehicle[] = [
  {
    id: 'Tuscan',
    name: 'Tuscan',
    default_engine: 'SmallBlock_240HP',
    category: 'car',
    fuel: 'Petrol',
    chassis_kg: 1200,
  },
  {
    id: 'EVan',
    name: 'EVan',
    default_engine: 'Electric_130HP',
    category: 'car',
    fuel: 'Electric',
    chassis_kg: 1400,
  },
];

const PARTS: PowerPartsResponse = {
  vehicle: 'Tuscan',
  vehicle_name: 'Tuscan',
  default_engine: 'SmallBlock_240HP',
  chassis_kg: 1200,
  parts: [],
  engines: [
    {
      id: 'SmallBlock_240HP',
      slot: 'engine',
      type: 'Engine',
      engine_asset: 'FordSmalBlock302_V8_5L_240HP',
      category: 'car',
      mass_kg: 180,
      cost: 10000,
      fuel: 'Petrol',
      is_default: true,
    },
    {
      id: 'Electric_130HP',
      slot: 'engine',
      type: 'Engine',
      engine_asset: 'Electric_130HP',
      category: 'ev',
      mass_kg: null,
      cost: 0,
      fuel: 'Electric',
      is_default: false,
    },
  ],
  intakes: [
    {
      id: '201',
      slot: 'intake',
      type: 'Intake',
      cost: 300,
      slope: 0.1,
      base_rpm_ratio: 0.7,
      mass_kg: 5,
    },
  ],
  turbochargers: [
    {
      id: 'Turbocharger_Stage1',
      slot: 'turbocharger',
      type: 'Turbocharger',
      cost: 5000,
      torque_multiplier: 1.2,
      base_torque_multiplier: 0.95,
      is_eco: false,
      mass_kg: 15,
    },
  ],
  provenance: { model_version: '1.1.0', data_version: '2026.11.1', generated: '2026-11-20' },
};

const INITIAL_SETUP: PowerSetupResponse = {
  vehicle: 'Tuscan',
  vehicle_name: 'Tuscan',
  engine_part: 'SmallBlock_240HP',
  engine_asset: 'FordSmalBlock302_V8_5L_240HP',
  intake_part: '201',
  turbo_part: 'Turbocharger_Stage1',
  fuel: 'Petrol',
  is_ev: false,
  max_rpm: 6500,
  hp: 293.2,
  peak_power_kw: 218.6,
  peak_power_rpm: 6216,
  peak_torque_nm: 413.0,
  peak_torque_rpm: 4355,
  engine_mass_kg: 180,
  chassis_kg: 1200,
  parts_kg: 200,
  weight_kg: 1400,
  power_to_weight: 209.4,
  cost: 15300,
  model_version: '1.1.0',
  data_version: '2026.11.1',
  curve_points: [
    { rpm: 1000, torque_nm: 250, power_hp: 60 },
    { rpm: 6216, torque_nm: 330, power_hp: 293.2 },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Tools UI components', () => {
  it('renders PowerCalculator dyno output and disables induction for EV', async () => {
    await render(PowerCalculator, {
      vehicles: VEHICLES,
      classes: [{ id: 1, name: 'TT-270', max_hp: 270 }],
      parts: PARTS,
      initialSetup: INITIAL_SETUP,
    });

    await expect.element(page.getByTestId('power-result-hp')).toHaveTextContent('293.2 hp');
    await expect.element(page.getByTestId('power-dyno-chart')).toBeVisible();

    await page.getByTestId('power-vehicle-select').selectOptions('EVan');
    await expect.element(page.getByTestId('power-intake-select')).toBeDisabled();
    await expect.element(page.getByTestId('power-turbo-select')).toBeDisabled();

    await page.getByTestId('power-tab-recommend').click();
    await expect.element(page.getByTestId('power-recommend-form')).toBeVisible();
  });

  it('renders TravelDirectory enabled when online and disabled with explanation when offline', async () => {
    const baseTravel: TravelPointsResponse = {
      character_guid: 'CHAR01',
      character_name: 'Runner',
      online: true,
      rp_mode: false,
      teleport_locked: false,
      block_reason: null,
      cooldown_remaining_seconds: 0,
      can_teleport: true,
      points: [{ name: 'Plaza', x: 100, y: 200, z: 300, distance_km: 1.5, restricted: false }],
    };

    await render(TravelDirectory, { travel: baseTravel });
    await expect.element(page.getByTestId('travel-teleport-btn-Plaza')).toBeEnabled();

    await render(TravelDirectory, {
      travel: { ...baseTravel, online: false, can_teleport: false, block_reason: 'offline' },
    });
    await expect.element(page.getByTestId('travel-block-explanation')).toBeVisible();
  });

  it('renders StatusTelemetry metrics, charts, and filters player roster', async () => {
    await render(StatusTelemetry, {
      hours: 24,
      latestStatus: {
        state: 'ok',
        data: {
          timestamp: '2026-12-06T12:00:00Z',
          num_players: 2,
          fps: 30,
          used_memory: 2 * 1024 ** 3,
          fd_total: 400,
          fd_max_num: 320,
        },
      },
      history: {
        state: 'ok',
        data: [
          {
            timestamp: '2026-12-06T12:00:00Z',
            num_players: 2,
            fps: 30,
            used_memory: 2 * 1024 ** 3,
            fd_total: 400,
            fd_max_num: 320,
          },
        ],
      },
      players: {
        state: 'ok',
        data: [
          { name: 'Alice', unique_id: '76561190001' },
          { name: 'Bob', unique_id: '76561190002' },
        ],
      },
      activeEvents: { state: 'ok', data: [] },
    });

    await expect.element(page.getByTestId('status-fps')).toHaveTextContent('30 fps');
    await expect.element(page.getByTestId('status-memory')).toHaveTextContent('2.00 GiB');
    await expect.element(page.getByTestId('status-roster-table')).toBeVisible();
    await page.getByTestId('status-roster-search').fill('Alice');
    await expect.element(page.getByTestId('status-roster-table')).toHaveTextContent('Alice');
  });

  it('switches StatusTelemetry window via /status/history without preload storms', async () => {
    const seen: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        seen.push(url);
        return new Response(
          JSON.stringify([
            {
              timestamp: '2026-12-07T00:00:00Z',
              num_players: 12,
              fps: 28,
              used_memory: 3 * 1024 ** 3,
              fd_total: 420,
              fd_max_num: 340,
            },
          ]),
          { status: 200 },
        );
      }),
    );

    await render(StatusTelemetry, {
      hours: 24,
      latestStatus: { state: 'empty' },
      history: {
        state: 'ok',
        data: [
          {
            timestamp: '2026-12-06T12:00:00Z',
            num_players: 2,
            fps: 30,
            used_memory: 2 * 1024 ** 3,
            fd_total: 400,
            fd_max_num: 320,
          },
        ],
      },
      players: { state: 'ok', data: [] },
      activeEvents: { state: 'ok', data: [] },
    });

    const link72 = page.getByRole('link', { name: '72h' });
    await expect.element(link72).toHaveAttribute('data-sveltekit-preload-data', 'off');
    await link72.click();

    await expect.element(page.getByTestId('status-players-chart-card')).toHaveTextContent('(72h)');
    await expect.element(page.getByTestId('status-history-table')).toHaveTextContent('12');
    expect(seen).toEqual(['/status/history?hours=72']);
  });
});
