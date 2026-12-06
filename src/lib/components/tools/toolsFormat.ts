import type { PowerCurvePoint } from '$lib/api/types/power';
import type { TravelPointsResponse } from '$lib/api/types/travel';
import type { SeriesPoint } from '$lib/charts';
import type { StatusTone } from '$lib/components/ui/StatusBadge.svelte';
import { STATUS_WINDOW_OPTIONS, type ServerStatusSample, type StatusWindowHours } from './types';

export const FD_SETSIZE = 1024;
export const FD_WARN_THRESHOLD = 850;
export const FD_CRIT_THRESHOLD = 950;

export function parseStatusHours(raw: string | null): StatusWindowHours {
  const value = Number(raw);
  return STATUS_WINDOW_OPTIONS.find((h) => h === value) ?? 24;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  const gib = bytes / 1024 ** 3;
  if (gib >= 1) return `${gib.toFixed(2)} GiB`;
  const mib = bytes / 1024 ** 2;
  if (mib >= 1) return `${mib.toFixed(0)} MiB`;
  const kib = bytes / 1024;
  if (kib >= 1) return `${kib.toFixed(0)} KiB`;
  return `${Math.round(bytes)} B`;
}

export function fpsHealth(fps: number): { label: string; tone: StatusTone } {
  if (fps >= 22) return { label: 'Healthy', tone: 'ok' };
  if (fps >= 15) return { label: 'Degraded', tone: 'warn' };
  return { label: 'Low FPS', tone: 'danger' };
}

export function fdHealth(fdMaxNum: number | null): { label: string; tone: StatusTone } {
  if (fdMaxNum === null || fdMaxNum === undefined) {
    return { label: 'Unavailable', tone: 'neutral' };
  }
  if (fdMaxNum >= FD_CRIT_THRESHOLD) return { label: 'Critical', tone: 'danger' };
  if (fdMaxNum >= FD_WARN_THRESHOLD) return { label: 'Warning', tone: 'warn' };
  return { label: 'Nominal', tone: 'ok' };
}

export function chronologicalSamples(samples: ServerStatusSample[]): ServerStatusSample[] {
  return [...samples].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );
}

export function statusToPlayerSeries(samples: ServerStatusSample[]): SeriesPoint[] {
  return chronologicalSamples(samples).map((sample) => ({
    date: sample.timestamp,
    value: String(sample.num_players),
  }));
}

export function statusToFpsSeries(samples: ServerStatusSample[]): SeriesPoint[] {
  return chronologicalSamples(samples).map((sample) => ({
    date: sample.timestamp,
    value: String(sample.fps),
  }));
}

export function formatStatusTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Bangkok',
  }).format(date);
}

export function formatCoordinate(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(value));
}

export function powerErrorMessage(code?: string): string {
  switch (code) {
    case 'unknown_vehicle':
      return 'Selected vehicle was not found in the powercalc snapshot.';
    case 'unknown_part':
      return 'One of the selected parts does not exist in the powercalc snapshot.';
    case 'unknown_target_class':
      return 'Selected target class was not found.';
    case 'ev_no_induction':
      return 'Electric motors do not support intake or turbocharger parts.';
    case 'vehicle_or_engine_required':
      return 'Select a vehicle or an engine to compute dyno stats.';
    case 'target_hp_or_class_required':
      return 'Enter a target horsepower or choose a race class preset.';
    case 'invalid_target_hp':
      return 'Target HP must be between 5 and 5,000.';
    case 'invalid_weight_filter':
      return 'Minimum engine weight must be non-negative and cannot exceed maximum weight.';
    case 'invalid_branch':
      return 'Select a valid induction branch (any, NA, turbo, eco, or EV).';
    case 'powercalc_unavailable':
      return 'Power calculator snapshot is currently unavailable.';
    default:
      return code ? `Calculation failed (${code}).` : 'Calculation failed.';
  }
}

export function travelErrorMessage(code?: string, cooldownSeconds?: number): string {
  switch (code) {
    case 'offline':
      return 'Your selected character must be online in-game to teleport.';
    case 'rp_mode_blocked':
      return 'Teleporting is disabled while RP mode [R] is active.';
    case 'jailed':
      return 'Teleporting is blocked while your character is jailed.';
    case 'police_duty_blocked':
      return 'Teleporting via the dashboard is blocked while on active police duty.';
    case 'teleport_blocked':
      return 'Teleporting is currently locked for this character (wanted or admin hold).';
    case 'teleport_cooldown':
      return cooldownSeconds && cooldownSeconds > 0
        ? `Teleport is on cooldown — try again in ${cooldownSeconds}s.`
        : 'Teleport is on cooldown — please wait a few seconds.';
    case 'point_not_found':
      return 'That public teleport point was not found.';
    case 'point_name_required':
      return 'Select a teleport destination first.';
    case 'invalid_character':
      return 'Selected character could not be verified.';
    case 'mod_server_unavailable':
    case 'teleport_failed':
      return 'Game server could not complete the teleport right now. Try again shortly.';
    default:
      return code ? `Teleport failed (${code}).` : 'Teleport failed.';
  }
}

export function travelBlockExplanation(state: TravelPointsResponse): string | null {
  if (!state.character_guid) {
    return 'Link and select a character in-game before fast-traveling.';
  }
  if (!state.online) {
    return 'Character is currently offline. Join the game server to enable one-click teleport.';
  }
  if (state.rp_mode) {
    return 'RP Mode [R] is active — fast travel is disabled while roleplaying.';
  }
  if (state.block_reason === 'jailed') {
    return 'Character is currently jailed and cannot teleport.';
  }
  if (state.block_reason === 'police_duty_blocked') {
    return 'Teleporting is locked while on active police duty.';
  }
  if (state.teleport_locked || state.block_reason === 'teleport_blocked') {
    return 'Teleporting is currently locked (active wanted status, grace window, or admin lock).';
  }
  if (state.cooldown_remaining_seconds > 0) {
    return `Cooldown active: wait ${state.cooldown_remaining_seconds}s before teleporting again.`;
  }
  if (state.can_teleport) return null;
  return state.block_reason ? travelErrorMessage(state.block_reason) : null;
}

export function dynoCurveGeometry(
  points: PowerCurvePoint[],
  key: 'power_hp' | 'torque_nm',
  width = 320,
  height = 110,
  pad = 6,
): { polyline: string; min: number; max: number; maxRpm: number } {
  if (points.length === 0) {
    return { polyline: '', min: 0, max: 0, maxRpm: 0 };
  }
  const values = points.map((p) => Number(p[key]));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const maxRpm = Math.max(...points.map((p) => p.rpm), 1);
  const usableW = width - 2 * pad;
  const usableH = height - 2 * pad;
  const coords = points.map((point) => {
    const x = Math.round((pad + (point.rpm / maxRpm) * usableW) * 100) / 100;
    const y =
      Math.round(
        (max === min ? height / 2 : pad + ((max - Number(point[key])) / (max - min)) * usableH) *
          100,
      ) / 100;
    return `${x},${y}`;
  });
  return {
    polyline: coords.join(' '),
    min: Math.round(min * 10) / 10,
    max: Math.round(max * 10) / 10,
    maxRpm,
  };
}
