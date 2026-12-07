import { page } from 'vitest/browser';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { EventResultRow } from '$lib/api/types/events';
import ChampionshipStandingsPanel from './ChampionshipStandingsPanel.svelte';
import EventPodium from './EventPodium.svelte';
import EventResultsTable from './EventResultsTable.svelte';
import EventStatusBadges from './EventStatusBadges.svelte';

const SAMPLE_RESULTS: EventResultRow[] = [
  {
    position: 1,
    participant_id: 101,
    character_id: 1,
    character_name: 'FastDriver',
    character_guid: 'GUID-1',
    vehicle_key: 'Tuscan',
    vehicle_name: 'Tuscan',
    net_time: 120.5,
    total_time: 120.5,
    best_lap: 39.2,
    best_lap_time: 39.2,
    lap_times: [40.1, 39.2, 41.2],
    gap_ms: 0,
    laps: 3,
    section_index: 0,
    finished: true,
    disqualified: false,
    dnf: false,
    wrong_engine: false,
    wrong_vehicle: false,
    team: { id: 1, tag: 'AMC', name: 'ASEAN Motor Club' },
  },
  {
    position: 2,
    participant_id: 102,
    character_id: 2,
    character_name: 'CloseSecond',
    character_guid: 'GUID-2',
    vehicle_key: '2',
    vehicle_name: 'Stinger',
    net_time: 122.75,
    total_time: 122.75,
    best_lap: 38.8,
    best_lap_time: 38.8,
    lap_times: [41.0, 38.8, 42.95],
    gap_ms: 2250,
    laps: 3,
    section_index: 0,
    finished: true,
    disqualified: false,
    dnf: false,
    wrong_engine: false,
    wrong_vehicle: false,
    team: null,
  },
  {
    position: 3,
    participant_id: 103,
    character_id: 3,
    character_name: 'UnluckyRacer',
    character_guid: 'GUID-3',
    vehicle_key: 'Elisa',
    vehicle_name: 'Elisa',
    net_time: null,
    total_time: null,
    best_lap: null,
    best_lap_time: null,
    lap_times: [],
    gap_ms: null,
    laps: 1,
    section_index: 4,
    finished: false,
    disqualified: false,
    dnf: true,
    wrong_engine: false,
    wrong_vehicle: false,
    team: null,
  },
];

it('renders EventPodium and EventResultsTable with gaps, DNF flags, and fastest lap', async () => {
  await render(EventPodium, {
    results: SAMPLE_RESULTS,
    fastestLap: {
      character_name: 'CloseSecond',
      character_guid: 'GUID-2',
      best_lap: 38.8,
      vehicle_key: '2',
      vehicle_name: 'Stinger',
    },
  });

  await expect.element(page.getByTestId('podium-pos-1')).toHaveTextContent('FastDriver');
  await expect.element(page.getByTestId('podium-pos-2')).toHaveTextContent('+2.250s');
  await expect.element(page.getByTestId('fastest-lap-summary')).toHaveTextContent('38.800s');

  await render(EventResultsTable, {
    results: SAMPLE_RESULTS,
    eventState: 3,
  });

  const rows = page.getByTestId('event-result-row');
  await expect.element(rows.nth(0)).toHaveTextContent('2:00.500');
  await expect.element(rows.nth(0)).toHaveTextContent('Leader');
  await expect.element(rows.nth(1)).toHaveTextContent('Stinger');
  await expect.element(rows.nth(2)).toHaveTextContent('DNF');
});

it('renders EventStatusBadges for illegal participating events', async () => {
  await render(EventStatusBadges, {
    state: 2,
    stateLabel: 'In Progress',
    legality: 'illegal',
    ttClass: { id: 1, name: 'TT-420', max_hp: 420 },
    isParticipating: true,
    isOwner: true,
  });

  await expect.element(page.getByTestId('event-state-badge')).toHaveTextContent('In Progress');
  await expect.element(page.getByTestId('event-legality-badge')).toHaveTextContent('Illegal');
  await expect.element(page.getByTestId('event-ttclass-badge')).toHaveTextContent('420 HP');
  await expect
    .element(page.getByTestId('event-participating-badge'))
    .toHaveTextContent('You are in this event');
});

it('renders ChampionshipStandingsPanel and fires selection callback', async () => {
  const onSelect = vi.fn();
  await render(ChampionshipStandingsPanel, {
    championships: [
      {
        id: 1,
        name: 'Spring Cup',
        description: 'Main season',
        discord_thread_id: null,
        event_count: 4,
      },
      {
        id: 2,
        name: 'Underground',
        description: 'Night heats',
        discord_thread_id: null,
        event_count: 10,
      },
    ],
    selectedId: 1,
    personalStandings: [{ total_points: 100, player_id: '10', character_name: 'FastDriver' }],
    teamStandings: [{ total_points: 150, team_id: 1, team_tag: 'AMC', team_name: 'AMC Racing' }],
    onSelect,
  });

  await expect
    .element(page.getByTestId('championship-personal-table'))
    .toHaveTextContent('FastDriver');
  await expect.element(page.getByTestId('championship-team-table')).toHaveTextContent('AMC Racing');

  await page.getByTestId('championship-select-2').click();
  expect(onSelect).toHaveBeenCalledWith(2);
});

it('renders optional runs, points, and best run link columns for scheduled events', async () => {
  await render(EventResultsTable, {
    results: [
      {
        ...SAMPLE_RESULTS[0],
        runs_count: 2,
        attempts_count: 2,
        points: 25,
        game_event_id: 77,
        game_event_name: 'Heat 2',
      },
    ],
    eventState: 3,
    showAttempts: true,
    showPoints: true,
    showRunLink: true,
  });

  const rows = page.getByTestId('event-result-row');
  await expect.element(rows.nth(0)).toHaveTextContent('25');
  await expect.element(rows.nth(0)).toHaveTextContent('Heat 2');
});
