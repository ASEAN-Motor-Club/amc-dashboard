import { page } from 'vitest/browser';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { EventDetailResponse } from '$lib/api/types/events';
import EventControlPanel from './EventControlPanel.svelte';

const SAMPLE_DETAIL: EventDetailResponse = {
  id: 42,
  guid: 'EV-42',
  name: 'Jeju Midnight Sprint',
  state: 1,
  state_label: 'Ready',
  start_time: '2026-12-06T20:00:00Z',
  last_updated: '2026-12-06T20:05:00Z',
  race_legality: 'legal',
  can_control: true,
  is_owner: true,
  is_participating: false,
  owner: { id: 1, name: 'HostDriver', guid: 'GUID-HOST' },
  scheduled_event: null,
  race_setup: {
    track_name: 'Harbor Circuit',
    num_laps: 3,
    num_sections: 8,
    hash: 'abc123',
    vehicles: [],
    engines: [],
    max_hp: 420,
    tt_class_name: 'IR-420',
    allowed_vehicle_types: ['Small'],
    level_rules: {},
  },
  participants: [],
};

it('dispatches setup, grid, countdown, staggered, and legality actions with confirmations', async () => {
  const onControl = vi.fn();
  const onToggleLegality = vi.fn();

  await render(EventControlPanel, {
    detail: SAMPLE_DETAIL,
    legality: 'legal',
    onControl,
    onToggleLegality,
  });

  await expect.element(page.getByTestId('control-card-setup')).toHaveTextContent('Harbor Circuit');

  // Countdown triggers directly with selected value
  await page.getByTestId('control-countdown-btn').click();
  expect(onControl).toHaveBeenCalledWith('countdown', { countdown_seconds: 5 });

  // Auto Grid uses ConfirmModal and forwards optional previous event ID
  await page.getByTestId('control-grid-event-input').fill('225');
  await page.getByTestId('control-grid-btn').click();
  await page.getByRole('button', { name: 'Auto Grid', exact: true }).last().click();
  expect(onControl).toHaveBeenCalledWith('grid', { grid_event_id: '225' });

  // Setup uses ConfirmModal
  await page.getByTestId('control-setup-btn').click();
  await page.getByRole('button', { name: 'Setup Event', exact: true }).click();
  expect(onControl).toHaveBeenCalledWith('setup');

  // Staggered start uses ConfirmModal
  await page.getByTestId('control-stagger-btn').click();
  await page.getByRole('button', { name: 'Start Staggered', exact: true }).click();
  expect(onControl).toHaveBeenCalledWith('staggered', { stagger_delay_seconds: 20 });

  // Legality uses ConfirmModal
  await page.getByTestId('control-legality-btn').click();
  await page.getByRole('button', { name: 'Mark Illegal', exact: true }).click();
  expect(onToggleLegality).toHaveBeenCalledWith('illegal', true);
});
