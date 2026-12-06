import { describe, expect, it } from 'vitest';
import {
  formatCooldownRemaining,
  formatWantedStars,
  riskTierTone,
  thankErrorMessage,
} from './socialHelpers';

describe('socialHelpers', () => {
  it('maps known thank errors to helpful messages', () => {
    expect(thankErrorMessage('self_thank')).toContain('own character');
    expect(thankErrorMessage('cooldown_active')).toContain('last hour');
    expect(thankErrorMessage('offline')).toContain('online');
    expect(thankErrorMessage('unknown_code')).toBe('Unable to send thank-you right now.');
    expect(thankErrorMessage(undefined)).toBe('Unable to send thank-you right now.');
  });

  it('formats cooldown remaining seconds into compact labels', () => {
    expect(formatCooldownRemaining(0)).toBe('Ready');
    expect(formatCooldownRemaining(45)).toBe('1m');
    expect(formatCooldownRemaining(1200)).toBe('20m');
    expect(formatCooldownRemaining(3600)).toBe('1h');
    expect(formatCooldownRemaining(3900)).toBe('1h 5m');
  });

  it('renders wanted stars accurately including 5+ star chases', () => {
    expect(formatWantedStars(0)).toBe('☆☆☆☆☆');
    expect(formatWantedStars(3)).toBe('★★★☆☆');
    expect(formatWantedStars(5)).toBe('★★★★★');
    expect(formatWantedStars(7)).toBe('★★★★★★★');
  });

  it('assigns status tones by risk probability', () => {
    expect(riskTierTone(1, true)).toBe('danger');
    expect(riskTierTone(0.8, false)).toBe('danger');
    expect(riskTierTone(0.5, false)).toBe('warn');
    expect(riskTierTone(0.2, false)).toBe('info');
    expect(riskTierTone(0.05, false)).toBe('ok');
  });
});
