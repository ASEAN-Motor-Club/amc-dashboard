import type { StatusTone } from '$lib/components/ui/StatusBadge.svelte';

export interface CreditBand {
  id: string;
  label: string;
  min: number;
  max: number;
  rangeLabel: string;
  feeEffect: string;
  tone: StatusTone;
}

export const CREDIT_BANDS: readonly CreditBand[] = [
  {
    id: 'excellent',
    label: 'Excellent',
    min: 171,
    max: 200,
    rangeLabel: '171 – 200',
    feeEffect: 'Lowest fees (up to 50% discount)',
    tone: 'ok',
  },
  {
    id: 'very-good',
    label: 'Very Good',
    min: 131,
    max: 170,
    rangeLabel: '131 – 170',
    feeEffect: 'Reduced origination fees',
    tone: 'ok',
  },
  {
    id: 'good',
    label: 'Good',
    min: 101,
    max: 130,
    rangeLabel: '101 – 130',
    feeEffect: 'Slightly below standard fee',
    tone: 'info',
  },
  {
    id: 'neutral',
    label: 'Neutral',
    min: 100,
    max: 100,
    rangeLabel: '100',
    feeEffect: 'Standard base fee (1.0x)',
    tone: 'neutral',
  },
  {
    id: 'fair',
    label: 'Fair',
    min: 71,
    max: 99,
    rangeLabel: '71 – 99',
    feeEffect: 'Modest fee surcharge',
    tone: 'warn',
  },
  {
    id: 'poor',
    label: 'Poor',
    min: 41,
    max: 70,
    rangeLabel: '41 – 70',
    feeEffect: 'Elevated origination fees',
    tone: 'warn',
  },
  {
    id: 'very-poor',
    label: 'Very Poor',
    min: 0,
    max: 40,
    rangeLabel: '0 – 40',
    feeEffect: 'Highest surcharge (up to 2.0x fee)',
    tone: 'danger',
  },
] as const;

export function creditBandForScore(score: number): CreditBand {
  return (
    CREDIT_BANDS.find((band) => score >= band.min && score <= band.max) ??
    CREDIT_BANDS[CREDIT_BANDS.length - 1]!
  );
}

export function parseRatePercent(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) && num >= 0 && num <= 100 ? num : null;
}

export function parsePositiveMoneyAmount(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/,/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export function moneyErrorMessage(code: string | undefined, fallback?: string): string {
  switch (code) {
    case 'offline':
      return 'That character must be online in Motor Town to complete this action.';
    case 'insufficient_funds':
      return 'Your bank balance is too low for that amount.';
    case 'delivery_required':
      return 'Complete at least one delivery in-game before taking out a loan.';
    case 'max_loan_exceeded':
      return 'That loan exceeds your available borrowing limit.';
    case 'invalid_confirm_token':
      return 'Your preview confirmation expired or did not match. Please preview again.';
    case 'transfer_failed':
      return 'The in-game wallet transfer could not be completed. Do not submit again immediately.';
    case 'idempotency_conflict':
      return 'This request conflicted with a previous submission. Reload and try again.';
    case 'idempotency_in_progress':
      return 'That action is already in progress. Wait a moment before retrying.';
    case 'invalid_attempt':
      return 'This form session is out of date. Please try again.';
    case 'invalid_amount':
      return 'Enter a positive whole-number amount.';
    case 'invalid_action':
      return 'Choose a valid money desk action.';
    case 'invalid_rate':
      return 'Rate must be a whole percentage between 0% and 100%.';
    case 'invalid_voucher_code':
      return 'Enter a valid voucher code.';
    case 'voucher_not_found':
      return 'No voucher was found with that code.';
    case 'voucher_already_claimed':
      return 'That voucher has already been claimed.';
    case 'voucher_not_yours':
      return 'That voucher is assigned to another player.';
    case 'rate_limited':
      return 'Too many attempts. Please wait a minute before trying again.';
    case 'invalid_character':
      return 'The selected character could not be verified.';
    case 'unauthorized':
      return 'Your session has expired. Sign in again to continue.';
    case 'not_member':
      return 'Only club members can use bank operations.';
    case 'not_linked':
      return 'Link your Discord account to a character first.';
    default:
      return fallback ?? 'The request could not be completed. Please try again.';
  }
}
