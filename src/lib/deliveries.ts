/** Only these bounded windows are accepted from the URL; no player ids. */

export const DELIVERY_DAY_OPTIONS = [7, 30, 90] as const;
export type DeliveryDays = (typeof DELIVERY_DAY_OPTIONS)[number];
export const DEFAULT_DELIVERY_DAYS: DeliveryDays = 30;
export const DELIVERY_LIMIT = 50;

export function parseDeliveryDays(value: string | null): DeliveryDays {
  const parsed = Number(value);
  return DELIVERY_DAY_OPTIONS.find((day) => day === parsed) ?? DEFAULT_DELIVERY_DAYS;
}
