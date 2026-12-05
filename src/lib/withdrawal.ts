/** Withdrawal form rules shared by the server action and the browser form. */

// Mirrors CONFIRMATION_THRESHOLD in amc/api/dashboard_bank_routes.py.
export const WITHDRAWAL_CONFIRMATION_THRESHOLD = 1_000_000;
// Client-side typed-amount confirmation threshold; does not change server threshold.
export const WITHDRAWAL_TYPED_CONFIRM_THRESHOLD = 100_000;

export type WithdrawalErrorCode =
  | 'offline'
  | 'insufficient'
  | 'confirmation_required'
  | 'invalid_amount'
  | 'invalid_attempt'
  | 'rate_limited'
  | 'transfer_failed'
  | 'pending_payout'
  | 'withdrawal_in_progress'
  | 'unauthorized'
  | 'not_member'
  | 'not_linked'
  | 'unknown';

export function parseWithdrawalAmount(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  // Bank balances and /withdraw amounts are whole units; a fractional value
  // would be rejected by the backend's integer-only parser (422).
  const value = raw.trim().replace(/,/g, '');
  if (!/^\d+$/.test(value)) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export function needsConfirmation(amount: number | null): boolean {
  return amount !== null && amount >= WITHDRAWAL_CONFIRMATION_THRESHOLD;
}

export function needsTypedAmountConfirm(amount: number | null): boolean {
  return amount !== null && amount >= WITHDRAWAL_TYPED_CONFIRM_THRESHOLD;
}

/** Errors where the existing attempt_id must be preserved rather than rotated. */
export function shouldPreserveAttemptId(code: WithdrawalErrorCode | string | undefined): boolean {
  return (
    code === 'confirmation_required' ||
    code === 'withdrawal_in_progress' ||
    code === 'transfer_failed'
  );
}

// One id per form attempt is sent as the backend Idempotency-Key. Checking the
// canonical UUID shape (version 1-8, RFC 4122 variant) rejects forged values
// before any money-moving request is made.
const ATTEMPT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidAttemptId(value: unknown): value is string {
  return typeof value === 'string' && ATTEMPT_ID_PATTERN.test(value);
}

export type WithdrawalFailure =
  | { state: 'error'; status: number; code?: string }
  | { state: 'unauthorized' | 'not_linked' | 'not_member' };

/** Classify by backend error code; a bare 409 is never assumed to be money. */
export function classifyWithdrawalFailure(result: WithdrawalFailure): WithdrawalErrorCode {
  if (result.state !== 'error') return result.state;
  const code = result.code?.toLowerCase() ?? '';
  if (code === 'offline') return 'offline';
  if (code === 'insufficient_funds') return 'insufficient';
  if (code === 'confirmation_required') return 'confirmation_required';
  if (code === 'rate_limited') return 'rate_limited';
  if (code === 'transfer_failed') return 'transfer_failed';
  if (code === 'pending_payout') return 'pending_payout';
  if (code === 'withdrawal_in_progress') return 'withdrawal_in_progress';
  if (code === 'invalid_amount' || (result.status === 400 && code === '')) {
    return 'invalid_amount';
  }
  if (code === 'invalid_idempotency_key' || code === 'idempotency_key_required') {
    return 'invalid_attempt';
  }
  return 'unknown';
}

/** Human text only — raw backend codes are never shown to the player. */
export function withdrawalMessage(code: WithdrawalErrorCode): string {
  switch (code) {
    case 'offline':
      return 'That character must be online in Motor Town to withdraw. No money was moved.';
    case 'insufficient':
      return 'Your balance is too low for that withdrawal.';
    case 'confirmation_required':
      return 'This withdrawal needs the confirmation code shown below. Enter it and submit again.';
    case 'invalid_amount':
      return 'Enter a positive whole-number amount.';
    case 'invalid_attempt':
      return 'This withdrawal form is out of date. Reload the page and try again.';
    case 'rate_limited':
      return 'The daily withdrawal limit has been reached. Try again tomorrow.';
    case 'transfer_failed':
      return 'The bank debit completed and your wallet credit is queued for your next login. Do not submit again.';
    case 'pending_payout':
      return 'A previous withdrawal is still being delivered to your wallet. Wait before withdrawing again.';
    case 'withdrawal_in_progress':
      return 'That withdrawal is already being processed. Wait for the result before retrying.';
    case 'unauthorized':
      return 'Your session has expired. Sign in again before withdrawing.';
    case 'not_member':
      return 'Only club members can use the bank.';
    case 'not_linked':
      return 'Link your Discord account to a character before withdrawing.';
    case 'unknown':
      return 'The withdrawal could not be completed. Please try again.';
  }
}
