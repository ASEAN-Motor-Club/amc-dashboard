import { describe, expect, it } from 'vitest';
import {
  formatAmount,
  formatCountdown,
  formatDate,
  formatPercent,
  formatSignedAmount,
  progressPercent,
} from './format';

describe('presentation helpers', () => {
  it('formats amounts, signs and rates from backend numbers', () => {
    expect(formatAmount(125_000)).toBe('125,000');
    expect(formatSignedAmount(10_000)).toBe('+10,000');
    expect(formatSignedAmount(-2_500)).toBe('-2,500');
    expect(formatPercent(0.022)).toBe('2.2%');
    expect(formatPercent(0)).toBe('0%');
  });

  it('formats date-only ledger dates and timestamped deliveries in Asia/Bangkok', () => {
    expect(formatDate('2026-11-28')).toBe('28 Nov 2026');
    expect(formatDate('2026-11-28T12:00:00Z', true)).toBe('28 Nov 2026, 19:00');
    expect(formatDate('2026-11-28T20:00:00Z', true)).toBe('29 Nov 2026, 03:00');
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });

  it('counts down to an expiry from an injected clock', () => {
    const now = Date.parse('2026-11-29T00:00:00Z');
    expect(formatCountdown('2026-12-01T00:00:00Z', now)).toBe('2d left');
    expect(formatCountdown('2026-11-29T05:00:00Z', now)).toBe('5h left');
    expect(formatCountdown('2026-11-29T00:30:00Z', now)).toBe('Under 1h left');
    expect(formatCountdown('2026-11-28T00:00:00Z', now)).toBe('Expired');
    expect(formatCountdown(null, now)).toBe('No expiry');
  });

  it('clamps a progress ratio from the payload numbers', () => {
    expect(progressPercent(40, 100)).toBe(40);
    expect(progressPercent(120, 100)).toBe(100);
    expect(progressPercent(1, 0)).toBe(0);
  });
});
