/** Pure helpers for the paginated bank ledger. No browser or backend imports. */
import type { LedgerItem } from './types';

export type { LedgerItem, LedgerResponse } from './types';
export type LedgerDirection = 'all' | 'debit' | 'credit';

export const LEDGER_DEFAULT_LIMIT = 50;
export const LEDGER_MAX_LIMIT = 100;

function boundedInt(raw: string | null, fallback: number, max: number): number {
  if (raw === null || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(1, Math.floor(value)));
}

export function parseLedgerPage(raw: string | null): number {
  return boundedInt(raw, 1, 100_000);
}

export function parseLedgerLimit(raw: string | null): number {
  return boundedInt(raw, LEDGER_DEFAULT_LIMIT, LEDGER_MAX_LIMIT);
}

export function parseLedgerDirection(raw: string | null): LedgerDirection {
  return raw === 'debit' || raw === 'credit' ? raw : 'all';
}

export interface LedgerQuery {
  page: number;
  limit: number;
  direction: LedgerDirection;
}

/** The default view stays canonical; any non-default carries every query part. */
export function ledgerHref(query: LedgerQuery): string {
  if (query.page === 1 && query.limit === LEDGER_DEFAULT_LIMIT && query.direction === 'all') {
    return '/dashboard/bank';
  }
  const params = new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
    direction: query.direction,
  });
  return `/dashboard/bank?${params.toString()}`;
}

/** Daily net movement for the cashflow bars, derived from ledger debit/credit. */
export function cashflowPoints(items: LedgerItem[]): { date: string; value: string }[] {
  const byDate = new Map<string, number>();
  for (const item of items) {
    byDate.set(item.date, (byDate.get(item.date) ?? 0) + Number(item.credit) - Number(item.debit));
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value: String(value) }));
}
