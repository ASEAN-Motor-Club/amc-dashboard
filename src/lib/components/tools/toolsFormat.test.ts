import { describe, expect, it } from 'vitest';
import type { TravelPointsResponse } from '$lib/api/types/travel';
import {
  dynoCurveGeometry,
  fdHealth,
  formatBytes,
  formatCoordinate,
  fpsHealth,
  parseStatusHours,
  powerErrorMessage,
  statusToFpsSeries,
  statusToPlayerSeries,
  travelBlockExplanation,
  travelErrorMessage,
} from './toolsFormat';
import type { ServerStatusSample } from './types';

function makeTravelState(overrides: Partial<TravelPointsResponse> = {}): TravelPointsResponse {
  return {
    character_guid: 'CHAR01',
    character_name: 'Runner',
    online: true,
    rp_mode: false,
    teleport_locked: false,
    block_reason: null,
    cooldown_remaining_seconds: 0,
    can_teleport: true,
    points: [],
    ...overrides,
  };
}

describe('toolsFormat helpers', () => {
  it('normalizes status history window hours', () => {
    expect(parseStatusHours('1')).toBe(1);
    expect(parseStatusHours('6')).toBe(6);
    expect(parseStatusHours('72')).toBe(72);
    expect(parseStatusHours('999')).toBe(24);
    expect(parseStatusHours(null)).toBe(24);
  });

  it('formats memory bytes cleanly', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MiB');
    expect(formatBytes(3.5 * 1024 ** 3)).toBe('3.50 GiB');
    expect(formatBytes(-1)).toBe('—');
  });

  it('maps FPS and FD thresholds to health tones', () => {
    expect(fpsHealth(30)).toEqual({ label: 'Healthy', tone: 'ok' });
    expect(fpsHealth(18)).toEqual({ label: 'Degraded', tone: 'warn' });
    expect(fpsHealth(10)).toEqual({ label: 'Low FPS', tone: 'danger' });

    expect(fdHealth(null)).toEqual({ label: 'Unavailable', tone: 'neutral' });
    expect(fdHealth(400)).toEqual({ label: 'Nominal', tone: 'ok' });
    expect(fdHealth(880)).toEqual({ label: 'Warning', tone: 'warn' });
    expect(fdHealth(960)).toEqual({ label: 'Critical', tone: 'danger' });
  });

  it('sorts status samples chronologically for player and FPS series', () => {
    const samples: ServerStatusSample[] = [
      {
        timestamp: '2026-12-06T12:05:00Z',
        num_players: 18,
        fps: 28,
        used_memory: 1000,
        fd_total: 200,
        fd_max_num: 150,
      },
      {
        timestamp: '2026-12-06T12:00:00Z',
        num_players: 12,
        fps: 30,
        used_memory: 900,
        fd_total: 190,
        fd_max_num: 140,
      },
    ];
    expect(statusToPlayerSeries(samples)).toEqual([
      { date: '2026-12-06T12:00:00Z', value: '12' },
      { date: '2026-12-06T12:05:00Z', value: '18' },
    ]);
    expect(statusToFpsSeries(samples)).toEqual([
      { date: '2026-12-06T12:00:00Z', value: '30' },
      { date: '2026-12-06T12:05:00Z', value: '28' },
    ]);
  });

  it('computes dyno curve geometry and coordinates', () => {
    const geom = dynoCurveGeometry(
      [
        { rpm: 1000, torque_nm: 200, power_hp: 50 },
        { rpm: 5000, torque_nm: 350, power_hp: 240 },
      ],
      'power_hp',
    );
    expect(geom.min).toBe(50);
    expect(geom.max).toBe(240);
    expect(geom.maxRpm).toBe(5000);
    expect(geom.polyline.split(' ')).toHaveLength(2);
    expect(formatCoordinate(12345.6)).toBe('12,346');
  });

  it('maps power and travel errors and block explanations clearly', () => {
    expect(powerErrorMessage('ev_no_induction')).toContain('Electric motors');
    expect(travelErrorMessage('teleport_cooldown', 12)).toContain('12s');
    expect(travelBlockExplanation(makeTravelState())).toBeNull();
    expect(travelBlockExplanation(makeTravelState({ online: false }))).toContain('offline');
    expect(travelBlockExplanation(makeTravelState({ rp_mode: true }))).toContain('RP Mode');
    expect(
      travelBlockExplanation(
        makeTravelState({ teleport_locked: true, block_reason: 'teleport_blocked' }),
      ),
    ).toContain('locked');
    expect(travelBlockExplanation(makeTravelState({ cooldown_remaining_seconds: 9 }))).toContain(
      '9s',
    );
  });
});
