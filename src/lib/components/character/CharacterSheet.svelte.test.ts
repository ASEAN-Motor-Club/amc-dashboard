import { page, userEvent } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { CharacterLocationResponse, CharacterSheetResponse } from '$lib/api/types/settings';
import CharacterSheet from './CharacterSheet.svelte';

const BASE_SHEET: CharacterSheetResponse = {
  character_guid: 'CHAR1234',
  character_name: 'Alpha',
  name: 'Alpha',
  custom_name: '[RG2] Alpha',
  last_online: '2026-12-01T10:00:00Z',
  last_vehicle_key: 'Towner',
  levels: {
    driver: 15,
    bus: 4,
    taxi: 2,
    police: 3,
    truck: 9,
    wrecker: 1,
    racer: 5,
    gov: 2,
  },
  flags: {
    is_gov_employee: true,
    gov_employee_until: '2026-12-02T10:00:00Z',
    police_on_duty: true,
    rp_mode: true,
    reject_ubi: false,
    no_teleport: false,
    exclusive_progression: true,
    is_wanted: true,
    wanted_stars: 3,
    is_jailed: false,
    jailed_until: null,
    is_name_locked: false,
    forced_name: null,
    guild_abbreviation: 'AMC',
    guild_name: 'ASEAN Motor Club',
  },
  totals: {
    bank_balance: 50000,
    loan_balance: 10000,
    credit_score: 140,
    credit_label: 'Good',
    cash: 2500,
    total_donations: 12000,
    gov_contributions: 350000,
    police_confiscated_total: 4000,
    criminal_score: 25000,
    respect: 120,
    deliveries_count: 42,
    deliveries_payment: 80000,
    deliveries_subsidy: 15000,
    total_session_seconds: 7200,
    saving_rate: 0.5,
    loan_repayment_rate: 0.25,
  },
  rename_policy: {
    max_length: 20,
    locked: false,
    forced_name: null,
    cooldown_seconds: 300,
    cooldown_remaining_seconds: 0,
  },
};

const BASE_LOCATION: CharacterLocationResponse = {
  character_guid: 'CHAR1234',
  character_name: 'Alpha',
  x: 1234,
  y: 5678,
  z: 90,
  zone: 'Gwangjin',
  region: 'Gwangjin',
  nearest_point: 'Gwangjin Depot',
  nearest_point_distance_m: 150,
  vehicle_key: 'Towner',
  timestamp: '2026-12-01T10:00:00Z',
};

it('renders role badges, skill levels, location, and rename confirmation modal', async () => {
  await render(CharacterSheet, { sheet: BASE_SHEET, location: BASE_LOCATION });

  expect(page.getByTestId('badge-gov').element().textContent).toContain('G2');
  expect(page.getByTestId('badge-police').element().textContent).toContain('Police');
  expect(page.getByTestId('badge-rp').element().textContent).toContain('RP Mode');
  expect(page.getByTestId('badge-criminal').element().textContent).toContain('★★★');
  expect(page.getByTestId('skill-driver').element().textContent).toContain('15');
  expect(page.getByTestId('location-region').element().textContent).toContain('Gwangjin');
  expect(page.getByTestId('location-coords').element().textContent).toContain('1,234');

  const input = page.getByLabelText('New character name');
  await userEvent.clear(input);
  await userEvent.type(input, 'RoadRunner');
  await userEvent.click(page.getByTestId('rename-submit'));

  expect(page.getByRole('dialog').element().textContent).toContain('RoadRunner');
});

it('disables rename form when admin forced_name lock is active', async () => {
  const lockedSheet: CharacterSheetResponse = {
    ...BASE_SHEET,
    flags: { ...BASE_SHEET.flags, is_name_locked: true, forced_name: 'LockedName' },
    rename_policy: { ...BASE_SHEET.rename_policy, locked: true, forced_name: 'LockedName' },
  };
  await render(CharacterSheet, { sheet: lockedSheet, location: null });

  expect(page.getByTestId('rename-locked-banner').element().textContent).toContain('LockedName');
  expect(page.getByTestId('rename-submit').element()).toBeDisabled();
  expect(page.getByTestId('location-empty').element()).toBeInTheDocument();
});
