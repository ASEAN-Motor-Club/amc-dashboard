import { DELIVERY_DAY_OPTIONS, parseDeliveryDays } from './deliveries';

import { describe, expect, it } from 'vitest';

describe('delivery window parsing', () => {
  it('DEL-U-01 accepts only the three bounded windows', () => {
    expect(parseDeliveryDays('7')).toBe(7);
    expect(parseDeliveryDays('30')).toBe(30);
    expect(parseDeliveryDays('90')).toBe(90);
  });

  it('DEL-U-01 falls back to 30 for absent, malformed or unbounded values', () => {
    expect(parseDeliveryDays(null)).toBe(30);
    expect(parseDeliveryDays('')).toBe(30);
    expect(parseDeliveryDays('7.5')).toBe(30);
    expect(parseDeliveryDays('365')).toBe(30);
    expect(parseDeliveryDays('-1')).toBe(30);
    expect(parseDeliveryDays('evil')).toBe(30);
  });

  it('keeps the range options stable for the selector', () => {
    expect([...DELIVERY_DAY_OPTIONS]).toEqual([7, 30, 90]);
  });
});
