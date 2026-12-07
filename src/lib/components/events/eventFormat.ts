import type { EventLegality, EventsTabId, ScheduledEventStatus } from '$lib/api/types/events';
import type { StatusTone } from '$lib/components/ui/StatusBadge.svelte';

const VALID_TABS: readonly EventsTabId[] = ['club', 'live', 'past', 'championships'];

export function parseEventsTab(value: string | null | undefined): EventsTabId {
  if (value === 'upcoming') {
    return 'club';
  }
  if (value && (VALID_TABS as readonly string[]).includes(value)) {
    return value as EventsTabId;
  }
  return 'club';
}

export function isValidEventId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function formatRaceTime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '—';
  }
  const totalMs = Math.round(seconds * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  const msStr = String(ms).padStart(3, '0');
  const secStr = String(secs).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${secStr}.${msStr}`;
  }
  if (minutes > 0) {
    return `${minutes}:${secStr}.${msStr}`;
  }
  return `${secs}.${msStr}s`;
}

export function formatGapMs(gapMs: number | null | undefined, position: number): string {
  if (position === 1 && gapMs === 0) return 'Leader';
  if (gapMs === null || gapMs === undefined || !Number.isFinite(gapMs)) return '—';
  if (gapMs === 0) return '+0.000s';
  if (gapMs < 1000) return `+${(gapMs / 1000).toFixed(3)}s`;
  const secs = gapMs / 1000;
  if (secs < 60) return `+${secs.toFixed(3)}s`;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(3).padStart(6, '0');
  return `+${mins}:${rem}`;
}

export function formatLocalDateTime(iso: string | null | undefined): string {
  if (!iso) return 'TBD';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatRelativeCountdown(
  iso: string | null | undefined,
  nowMs: number = Date.now(),
): string {
  if (!iso) return 'Time TBD';
  const targetMs = new Date(iso).getTime();
  if (Number.isNaN(targetMs)) return 'Time TBD';
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return 'Starting now';
  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor((totalMinutes % 1_440) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `Starts in ${days}d ${hours}h`;
  if (hours > 0) return `Starts in ${hours}h ${mins}m`;
  if (mins >= 1) return `Starts in ${mins}m`;
  return 'Starts in <1m';
}

export function eventStateBadgeTone(state: number): StatusTone {
  switch (state) {
    case 1:
      return 'info';
    case 2:
      return 'ok';
    case 3:
      return 'neutral';
    default:
      return 'warn';
  }
}

export function scheduledStatusBadgeTone(
  status: ScheduledEventStatus | string | undefined,
): StatusTone {
  switch (status) {
    case 'active':
      return 'ok';
    case 'upcoming':
      return 'info';
    default:
      return 'neutral';
  }
}

export function scheduledStatusLabel(status: ScheduledEventStatus | string | undefined): string {
  switch (status) {
    case 'active':
      return 'Happening Now';
    case 'upcoming':
      return 'Upcoming';
    default:
      return 'Completed';
  }
}

export function legalityBadgeTone(legality: EventLegality | string | undefined): StatusTone {
  return legality === 'illegal' ? 'danger' : 'ok';
}

export function legalityLabel(legality: EventLegality | string | undefined): string {
  return legality === 'illegal' ? 'Illegal' : 'Legal';
}

export function repairErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'offline':
      return 'Your character must be online in game to request a repair.';
    case 'not_in_event':
    case 'not_in_active_event':
    case 'forbidden':
      return 'You must be inside an active event to use in-event repair.';
    case 'no_vehicle':
      return 'No usable vehicle found to repair.';
    case 'rate_limited':
    case 'cooldown':
    case 'repair_in_progress':
      return 'Repair is on cooldown — please wait before trying again.';
    case 'not_implemented':
      return 'Repair service is not available on this server yet.';
    default:
      return 'Could not request vehicle repair right now. Please try again.';
  }
}

export function eventControlErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'forbidden':
      return 'Only the event host or an admin can control this event.';
    case 'invalid_countdown_seconds':
      return 'Countdown duration must be between 3 and 30 seconds.';
    case 'invalid_stagger_delay':
      return 'Staggered delay must be between 1 and 60 seconds.';
    case 'missing_race_setup':
      return 'This event has no race setup configured for that action.';
    case 'invalid_grid_order':
      return 'Could not resolve a finished classification from that previous event ID.';
    case 'mod_unavailable':
      return 'Mod server control bridge is not configured on this server.';
    case 'game_server_unavailable':
      return 'Game server API is not configured on this server.';
    case 'mod_request_failed':
      return 'The game mod rejected or timed out on that control command.';
    default:
      return 'Could not execute event control command. Please try again.';
  }
}
