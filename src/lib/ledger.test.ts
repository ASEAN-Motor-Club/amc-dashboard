import { describe, expect, it } from 'vitest';
import {
  LEDGER_DEFAULT_LIMIT,
  LEDGER_MAX_LIMIT,
  cashflowPoints,
  ledgerHref,
  parseLedgerDirection,
  parseLedgerLimit,
  parseLedgerPage,
  type LedgerItem,
} from './ledger';

const item = (over: Partial<LedgerItem> = {}): LedgerItem => ({
  id: 1,
  journal_id: 900,
  date: '2026-11-28',
  created_at: '2026-11-28T10:00:00Z',
  description: 'Delivery payout',
  debit: '0',
  credit: '10000',
  amount: 10_000,
  account_name: 'Bank',
  ...over,
});

describe('ledger query parsing (CH-B-01)', () => {
  it('CH-B-01 page is a positive integer and defaults to 1', () => {
    expect(parseLedgerPage(null)).toBe(1);
    expect(parseLedgerPage('')).toBe(1);
    expect(parseLedgerPage('0')).toBe(1);
    expect(parseLedgerPage('-4')).toBe(1);
    expect(parseLedgerPage('garbage')).toBe(1);
    expect(parseLedgerPage('3')).toBe(3);
    expect(parseLedgerPage('2.7')).toBe(2);
  });

  it('CH-B-01 limit is clamped to 1..max and defaults to 50', () => {
    expect(LEDGER_DEFAULT_LIMIT).toBe(50);
    expect(parseLedgerLimit(null)).toBe(LEDGER_DEFAULT_LIMIT);
    expect(parseLedgerLimit('0')).toBe(1);
    expect(parseLedgerLimit('9999')).toBe(LEDGER_MAX_LIMIT);
    expect(parseLedgerLimit('25')).toBe(25);
  });

  it('CH-B-01 direction accepts only all, debit and credit', () => {
    expect(parseLedgerDirection(null)).toBe('all');
    expect(parseLedgerDirection('DEBIT')).toBe('all');
    expect(parseLedgerDirection('credit')).toBe('credit');
    expect(parseLedgerDirection('debit')).toBe('debit');
  });

  it('CH-B-02 ledgerHref keeps every query param for Prev/Next and filters', () => {
    expect(ledgerHref({ page: 1, limit: 50, direction: 'all' })).toBe('/dashboard/bank');
    expect(ledgerHref({ page: 2, limit: 50, direction: 'all' })).toBe(
      '/dashboard/bank?page=2&limit=50&direction=all',
    );
    expect(ledgerHref({ page: 1, limit: 10, direction: 'debit' })).toBe(
      '/dashboard/bank?page=1&limit=10&direction=debit',
    );
  });
});

describe('cashflow chart data (CH-D-02)', () => {
  it('CH-D-02 aggregates ledger items into daily net cashflow', () => {
    const points = cashflowPoints([
      item({ id: 1, date: '2026-11-27', credit: '0', debit: '2500', amount: -2_500 }),
      item({ id: 2, date: '2026-11-28', credit: '10000', debit: '0', amount: 10_000 }),
      item({ id: 3, date: '2026-11-28', credit: '500', debit: '1000', amount: -500 }),
    ]);
    expect(points).toEqual([
      { date: '2026-11-27', value: '-2500' },
      { date: '2026-11-28', value: '9500' },
    ]);
  });

  it('CH-D-02 an empty ledger yields no points', () => {
    expect(cashflowPoints([])).toEqual([]);
  });
});
