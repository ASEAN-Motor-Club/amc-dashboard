import { page } from '@vitest/browser/context';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { AssistanceStatusResponse, RescueBoardItem } from '$lib/api/types/rescue';
import ReadinessStrip from './ReadinessStrip.svelte';
import RefuelPanel from './RefuelPanel.svelte';
import RepairPanel from './RepairPanel.svelte';
import RescuePanel from './RescuePanel.svelte';

function makeStatus(overrides: Partial<AssistanceStatusResponse> = {}): AssistanceStatusResponse {
  return {
    character_guid: 'CHAR0001',
    character_name: 'DriverOne',
    online: true,
    rp_mode: false,
    rp_disable_unlock_at: null,
    rp_cooldown_remaining_minutes: 0,
    open_rescues_count: 1,
    rescue_cooldown_remaining_seconds: 0,
    cooldown_remaining_seconds: 0,
    refuel: {
      in_vehicle: true,
      fuel_now: 10,
      capacity: 50,
      litres_needed: 40,
      fuel_label: 'gasoline',
      billed_rate: 13.2,
      call_out: 600,
      estimated_fee: 1130,
      bank_balance: 5000,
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
    ...overrides,
  };
}

describe('Assistance hub components', () => {
  it('renders readiness strip and opens RP confirmation modal', async () => {
    await render(ReadinessStrip, { status: makeStatus() });

    await expect.element(page.getByTestId('readiness-online')).toHaveTextContent('Online');
    await expect.element(page.getByTestId('readiness-rp')).toHaveTextContent('RP Mode: OFF');
    await page.getByTestId('rp-mode-trigger').click();
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await expect.element(page.getByText('Enable RP Mode?')).toBeVisible();
  });

  it('blocks refuel dispatch when RP mode is active', async () => {
    const status = makeStatus({
      rp_mode: true,
      refuel: { ...makeStatus().refuel, rp_blocked: true },
    });
    await render(RefuelPanel, {
      online: true,
      refuel: status.refuel,
      attemptId: '00000000-0000-0000-0000-000000000001',
    });

    await expect.element(page.getByTestId('refuel-rp-blocked')).toBeVisible();
    await expect.element(page.getByTestId('refuel-dispatch-submit')).toBeDisabled();
  });

  it('enables refuel dispatch with itemized quote when eligible', async () => {
    const status = makeStatus();
    await render(RefuelPanel, {
      online: true,
      refuel: status.refuel,
      attemptId: '00000000-0000-0000-0000-000000000001',
    });

    await expect.element(page.getByTestId('refuel-fuel-label')).toHaveTextContent('gasoline');
    await expect.element(page.getByTestId('refuel-estimated-fee')).toHaveTextContent('$1,130');
    await expect.element(page.getByTestId('refuel-dispatch-submit')).toBeEnabled();
  });

  it('gates repair button outside an active event', async () => {
    await render(RepairPanel, {
      online: true,
      repair: {
        in_active_event: false,
        active_event_id: null,
        active_event_name: null,
        countdown_active: false,
      },
    });
    await expect.element(page.getByTestId('repair-trigger-submit')).toBeDisabled();
  });

  it('enables repair button inside an active event', async () => {
    await render(RepairPanel, {
      online: true,
      repair: {
        in_active_event: true,
        active_event_id: 12,
        active_event_name: 'Jeju Circuit',
        countdown_active: false,
      },
    });
    await expect.element(page.getByTestId('repair-event-badge')).toHaveTextContent('Jeju Circuit');
    await expect.element(page.getByTestId('repair-trigger-submit')).toBeEnabled();
  });

  it('renders open rescues and disables responding to own rescue', async () => {
    const openRescues: RescueBoardItem[] = [
      {
        id: 1,
        timestamp: '2026-12-06T20:00:00Z',
        character_guid: 'CHAR0001',
        character_name: 'DriverOne',
        message: 'Stuck in ditch',
        location: null,
        responder_count: 0,
        responders: [],
        responded_by_me: false,
        is_own: true,
        expires_at: '2026-12-06T20:05:00Z',
      },
      {
        id: 2,
        timestamp: '2026-12-06T20:01:00Z',
        character_guid: 'CHAR0002',
        character_name: 'TruckerTwo',
        message: 'Need tow',
        location: null,
        responder_count: 1,
        responders: [{ player_id: 99, name: 'Helper' }],
        responded_by_me: false,
        is_own: false,
        expires_at: '2026-12-06T20:06:00Z',
      },
    ];

    await render(RescuePanel, {
      online: true,
      openRescues,
      cooldownSeconds: 0,
    });

    await expect.element(page.getByTestId('rescue-respond-1')).toBeDisabled();
    await expect.element(page.getByTestId('rescue-respond-2')).toBeEnabled();
  });
});
