import { describe, expect, it } from 'vitest';
import {
  WITHDRAWAL_CONFIRMATION_THRESHOLD,
  classifyWithdrawalFailure,
  needsConfirmation,
  parseWithdrawalAmount,
  withdrawalMessage,
} from './withdrawal';

describe('withdrawal form rules (CH-F-01)', () => {
  it('CH-F-01 amounts must be positive, finite and have at most two decimals', () => {
    expect(parseWithdrawalAmount('1000')).toBe(1_000);
    expect(parseWithdrawalAmount('12.50')).toBe(12.5);
    expect(parseWithdrawalAmount('')).toBeNull();
    expect(parseWithdrawalAmount('0')).toBeNull();
    expect(parseWithdrawalAmount('-5')).toBeNull();
    expect(parseWithdrawalAmount('1.234')).toBeNull();
    expect(parseWithdrawalAmount('abc')).toBeNull();
    expect(parseWithdrawalAmount(null)).toBeNull();
  });

  it('CH-F-01 large amounts require a confirmation code', () => {
    expect(WITHDRAWAL_CONFIRMATION_THRESHOLD).toBe(10_000);
    expect(needsConfirmation(9_999)).toBe(false);
    expect(needsConfirmation(10_000)).toBe(true);
    expect(needsConfirmation(null)).toBe(false);
  });

  it('CH-F-02 backend and transport failures map to distinct, actionable states', () => {
    expect(classifyWithdrawalFailure({ state: 'error', status: 502 })).toBe('offline');
    expect(classifyWithdrawalFailure({ state: 'error', status: 503 })).toBe('offline');
    expect(
      classifyWithdrawalFailure({ state: 'error', status: 409, code: 'insufficient_funds' }),
    ).toBe('insufficient');
    expect(
      classifyWithdrawalFailure({ state: 'error', status: 400, code: 'confirmation_required' }),
    ).toBe('confirmation_required');
    expect(classifyWithdrawalFailure({ state: 'unauthorized' })).toBe('unauthorized');
    expect(classifyWithdrawalFailure({ state: 'error', status: 400, code: 'other' })).toBe(
      'unknown',
    );
  });

  it('CH-F-02 user-facing messages never echo raw backend error codes', () => {
    expect(withdrawalMessage('offline')).toMatch(/try again/i);
    expect(withdrawalMessage('insufficient')).toMatch(/balance/i);
    expect(withdrawalMessage('confirmation_required')).toMatch(/confirmation/i);
    expect(withdrawalMessage('unknown')).not.toMatch(/insufficient_funds|confirmation_required/);
  });
});
