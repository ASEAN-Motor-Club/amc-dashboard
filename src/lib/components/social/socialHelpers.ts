import type { StatusTone } from '$lib/components/ui/StatusBadge.svelte';

const THANK_ERROR_MESSAGES: Record<string, string> = {
  unauthorized: 'Your session expired. Sign in again to send a thank-you.',
  invalid_character: 'Select one of your characters first.',
  offline: 'Your selected character must be online in-game to send a thank-you.',
  invalid_target: 'Enter a valid player name to thank.',
  self_thank: 'You cannot thank your own character or alt.',
  target_offline: 'That player is currently offline.',
  target_not_found: 'No online or matching player was found with that name.',
  cooldown_active: 'You already thanked this player within the last hour.',
  rate_limited: 'You are sending thank-yous too quickly. Please wait a bit.',
};

export function thankErrorMessage(code: string | undefined): string {
  if (!code) return 'Unable to send thank-you right now.';
  return THANK_ERROR_MESSAGES[code] ?? 'Unable to send thank-you right now.';
}

export function formatCooldownRemaining(seconds: number): string {
  if (seconds <= 0) return 'Ready';
  const mins = Math.ceil(seconds / 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
  return `${mins}m`;
}

export function formatWantedStars(stars: number): string {
  const clamped = Math.max(0, Math.min(15, Math.round(stars)));
  if (clamped === 0) return '☆☆☆☆☆';
  const total = Math.max(5, clamped);
  return '★'.repeat(clamped) + '☆'.repeat(total - clamped);
}

export function riskTierTone(chance: number, guaranteed: boolean): StatusTone {
  if (guaranteed || chance >= 0.75) return 'danger';
  if (chance >= 0.35) return 'warn';
  if (chance >= 0.15) return 'info';
  return 'ok';
}
