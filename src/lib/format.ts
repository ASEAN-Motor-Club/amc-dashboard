/** Pure presentation helpers. Timezone/locale are pinned so SSR and tests agree. */

const amountFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const percentFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export function formatAmount(value: number): string {
  return amountFormatter.format(value);
}

export function formatSignedAmount(value: number): string {
  return `${value > 0 ? '+' : ''}${amountFormatter.format(value)}`;
}

/** Backend dates are date-only ('YYYY-MM-DD'); timestamps carry a timezone. */
export function formatDate(value: string, withTime = false): string {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'Asia/Bangkok',
    ...(withTime ? { timeStyle: 'short' } : {}),
  }).format(date);
}

/** Backend rates are fractions: 0.022 is displayed as 2.2%. */
export function formatPercent(fraction: number): string {
  return `${percentFormatter.format(fraction * 100)}%`;
}

export function formatCountdown(value: string | null, now: number = Date.now()): string {
  if (!value) return 'No expiry';
  const end = new Date(value).getTime();
  if (Number.isNaN(end)) return 'Unknown expiry';
  const remaining = end - now;
  if (remaining <= 0) return 'Expired';
  const days = Math.floor(remaining / 86_400_000);
  if (days >= 1) return `${days}d left`;
  const hours = Math.floor(remaining / 3_600_000);
  if (hours >= 1) return `${hours}h left`;
  return 'Under 1h left';
}

/** Clamped to the ratio of a progress bar, from a payload's own numbers. */
export function progressPercent(fulfilled: number, requested: number): number {
  if (requested <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((fulfilled / requested) * 100)));
}
