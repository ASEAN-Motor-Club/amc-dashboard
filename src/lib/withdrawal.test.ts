import { describe, expect, it } from 'vitest';
import {
  WITHDRAWAL_CONFIRMATION_THRESHOLD,
  WITHDRAWAL_TYPED_CONFIRM_THRESHOLD,
  classifyWithdrawalFailure,
  isValidAttemptId,
  needsConfirmation,
  needsTypedAmountConfirm,
  parseWithdrawalAmount,
  shouldPreserveAttemptId,
  withdrawalMessage,
} from './withdrawal';

describe('withdrawal form rules (CH-F-01)', () => {
  it('CH-F-01 amounts must be positive whole numbers', () => {
    expect(parseWithdrawalAmount('1000')).toBe(1_000);
    expect(parseWithdrawalAmount('1,000')).toBe(1_000);
    expect(parseWithdrawalAmount('12.50')).toBeNull();
    expect(parseWithdrawalAmount('')).toBeNull();
    expect(parseWithdrawalAmount('0')).toBeNull();
    expect(parseWithdrawalAmount('-5')).toBeNull();
    expect(parseWithdrawalAmount('1.234')).toBeNull();
    expect(parseWithdrawalAmount('abc')).toBeNull();
    expect(parseWithdrawalAmount(null)).toBeNull();
  });

  it('CH-F-01 large amounts require a confirmation code', () => {
    expect(WITHDRAWAL_CONFIRMATION_THRESHOLD).toBe(1_000_000);
    expect(needsConfirmation(999_999)).toBe(false);
    expect(needsConfirmation(1_000_000)).toBe(true);
    expect(needsConfirmation(null)).toBe(false);
  });

  it('P0-5 amounts >= 100,000 require typed-amount confirmation', () => {
    expect(WITHDRAWAL_TYPED_CONFIRM_THRESHOLD).toBe(100_000);
    expect(needsTypedAmountConfirm(99_999)).toBe(false);
    expect(needsTypedAmountConfirm(100_000)).toBe(true);
    expect(needsTypedAmountConfirm(1_000_000)).toBe(true);
    expect(needsTypedAmountConfirm(null)).toBe(false);
  });

  it('P0-4 preserves attempt_id only on resumable/in-flight failures and rotates terminal failures', () => {
    expect(shouldPreserveAttemptId('confirmation_required')).toBe(true);
    expect(shouldPreserveAttemptId('withdrawal_in_progress')).toBe(true);
    expect(shouldPreserveAttemptId('transfer_failed')).toBe(true);

    expect(shouldPreserveAttemptId('offline')).toBe(false);
    expect(shouldPreserveAttemptId('insufficient')).toBe(false);
    expect(shouldPreserveAttemptId('rate_limited')).toBe(false);
    expect(shouldPreserveAttemptId('pending_payout')).toBe(false);
    expect(shouldPreserveAttemptId('invalid_amount')).toBe(false);
    expect(shouldPreserveAttemptId('unknown')).toBe(false);
    expect(shouldPreserveAttemptId(undefined)).toBe(false);
  });

  it('P0-01 only canonical UUIDs are accepted as attempt ids', () => {
    expect(isValidAttemptId('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(isValidAttemptId('AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE')).toBe(true);
    expect(isValidAttemptId('not-a-uuid')).toBe(false);
    expect(isValidAttemptId('11111111-1111-0111-8111-111111111111')).toBe(false);
    expect(isValidAttemptId('11111111-1111-4111-7111-111111111111')).toBe(false);
    expect(isValidAttemptId('')).toBe(false);
    expect(isValidAttemptId(null)).toBe(false);
  });

  it('CH-F-02 backend and transport failures map to distinct, actionable states', () => {
    expect(classifyWithdrawalFailure({ state: 'error', status: 502 })).toBe('unknown');
    expect(classifyWithdrawalFailure({ state: 'error', status: 503 })).toBe('unknown');
    expect(
      classifyWithdrawalFailure({ state: 'error', status: 409, code: 'insufficient_funds' }),
    ).toBe('insufficient');
    expect(
      classifyWithdrawalFailure({ state: 'error', status: 400, code: 'confirmation_required' }),
    ).toBe('confirmation_required');
    expect(classifyWithdrawalFailure({ state: 'unauthorized' })).toBe('unauthorized');
    expect(
      classifyWithdrawalFailure({ state: 'error', status: 409, code: 'transfer_failed' }),
    ).toBe('transfer_failed');
    expect(classifyWithdrawalFailure({ state: 'error', status: 409, code: 'pending_payout' })).toBe(
      'pending_payout',
    );
    expect(classifyWithdrawalFailure({ state: 'error', status: 429, code: 'rate_limited' })).toBe(
      'rate_limited',
    );
    expect(classifyWithdrawalFailure({ state: 'error', status: 409, code: 'offline' })).toBe(
      'offline',
    );
    expect(classifyWithdrawalFailure({ state: 'error', status: 409, code: 'other' })).toBe(
      'unknown',
    );
  });

  it('CH-F-02 user-facing messages never echo raw backend error codes', () => {
    expect(withdrawalMessage('offline')).toMatch(/online/i);
    expect(withdrawalMessage('insufficient')).toMatch(/balance/i);
    expect(withdrawalMessage('confirmation_required')).toMatch(/confirmation/i);
    expect(withdrawalMessage('unknown')).not.toMatch(/insufficient_funds|confirmation_required/);
  });
});
