/** Withdrawal form rules shared by the server action and the browser form. */
export const WITHDRAWAL_CONFIRMATION_THRESHOLD = 10_000;

export type WithdrawalErrorCode =
  | 'offline'
  | 'insufficient'
  | 'confirmation_required'
  | 'invalid_amount'
  | 'unauthorized'
  | 'not_member'
  | 'not_linked'
  | 'unknown';

export function parseWithdrawalAmount(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export function needsConfirmation(amount: number | null): boolean {
  return amount !== null && amount >= WITHDRAWAL_CONFIRMATION_THRESHOLD;
}

export type WithdrawalFailure =
  | { state: 'error'; status: number; code?: string }
  | { state: 'unauthorized' | 'not_linked' | 'not_member' };

export function classifyWithdrawalFailure(result: WithdrawalFailure): WithdrawalErrorCode {
  if (result.state !== 'error') return result.state;
  if (result.status >= 500) return 'offline';
  const code = result.code?.toLowerCase() ?? '';
  if (code.includes('insufficient') || result.status === 409) return 'insufficient';
  if (code.includes('confirmation')) return 'confirmation_required';
  if (code.includes('invalid') || (result.status === 400 && code === '')) return 'invalid_amount';
  return 'unknown';
}

/** Human text only — raw backend codes are never shown to the player. */
export function withdrawalMessage(code: WithdrawalErrorCode): string {
  switch (code) {
    case 'offline':
      return 'The bank is unreachable right now. Please try again shortly; no money was moved.';
    case 'insufficient':
      return 'Your balance is too low for that withdrawal.';
    case 'confirmation_required':
      return 'This withdrawal needs a confirmation code. Enter the code sent to you and try again.';
    case 'invalid_amount':
      return 'Enter a positive amount with at most two decimal places.';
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
