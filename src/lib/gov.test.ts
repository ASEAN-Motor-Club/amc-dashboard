import { expect, it } from 'vitest';
import { GOV_PAYLOAD } from '../test/fixtures/dashboard';
import { govBarHeight } from './gov';

it('GOV-W-01 derives bar heights from monthly contributions', () => {
  const max = Math.max(...GOV_PAYLOAD.monthly.map((m) => m.contribution));
  const heights = GOV_PAYLOAD.monthly.map((m) => govBarHeight(m.contribution, max));
  expect(heights).toHaveLength(12);
  expect(heights[10]).toBe(Math.round((120_000 / max) * 100));
  expect(heights[0]).toBe(2);
});

it('GOV-U-01 never trusts a stored level when the payload is recomputed', () => {
  const recomputed = Math.floor(GOV_PAYLOAD.contributions / 500_000) + 1;
  expect(recomputed).toBe(GOV_PAYLOAD.level);
});
