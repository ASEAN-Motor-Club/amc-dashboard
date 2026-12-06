export function formatSecondsCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins === 0) return `${rem}s`;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${total}s`;
}

const ASSISTANCE_ERROR_MESSAGES: Record<string, string> = {
  offline: 'Your selected character must be online in-game to run this action.',
  invalid_character: 'Selected character could not be verified.',
  rescue_cooldown:
    'You already sent a rescue request recently. Please wait for the 5-minute cooldown.',
  rescue_not_found: 'That rescue request no longer exists.',
  cannot_respond_own_rescue: 'You cannot respond to your own rescue request.',
  rp_mode_blocked: 'On-call refuelling is unavailable in RP mode — find a pump or request rescue.',
  no_vehicle: 'No usable vehicle detected — enter a vehicle in-game first.',
  tank_full: 'Your vehicle tank is already full.',
  insufficient_funds: 'Insufficient bank balance to cover the refuel fee.',
  charge_failed: 'Could not charge your account — nothing has been deducted.',
  idempotency_conflict: 'Refuel attempt conflicted with an earlier request. Please try again.',
  idempotency_in_progress: 'A refuel dispatch is already being processed.',
  not_in_active_event: 'Field repair is only available while participating in an active event.',
  repair_in_progress: 'A repair countdown is already running for this character.',
  rp_cooldown_active: 'You must stay in RP mode for the minimum duration before disabling it.',
  wanted_blocked: 'You cannot go on police duty while wanted.',
  police_uniform_required: 'Equip a police uniform in-game before going on duty.',
  in_vehicle: 'Exit your vehicle before going on police duty.',
  criminal_score_reset_required:
    'Going on police duty permanently resets your criminal score to 0.',
};

export function assistanceErrorMessage(
  code: string | undefined,
  fallback = 'Action failed. Please try again.',
): string {
  if (!code) return fallback;
  return ASSISTANCE_ERROR_MESSAGES[code] ?? fallback;
}
