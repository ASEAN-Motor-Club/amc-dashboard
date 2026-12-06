import { describe, expect, it } from 'vitest';
import { assistanceErrorMessage, formatDuration, formatSecondsCountdown } from './assistanceErrors';

describe('assistanceErrors helpers', () => {
  it('formats countdowns cleanly', () => {
    expect(formatSecondsCountdown(0)).toBe('0s');
    expect(formatSecondsCountdown(45)).toBe('45s');
    expect(formatSecondsCountdown(125)).toBe('2m 05s');
  });

  it('formats shift durations cleanly', () => {
    expect(formatDuration(35)).toBe('35s');
    expect(formatDuration(180)).toBe('3m');
    expect(formatDuration(3720)).toBe('1h 2m');
  });

  it('maps known error codes and falls back safely', () => {
    expect(assistanceErrorMessage('rp_mode_blocked')).toContain('RP mode');
    expect(assistanceErrorMessage('not_in_active_event')).toContain('active event');
    expect(assistanceErrorMessage('unknown_code', 'Fallback')).toBe('Fallback');
  });
});
