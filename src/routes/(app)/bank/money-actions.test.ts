/**
 * Unit tests for Wave 1A /bank server actions (rates, preview, loan, donate, burn, voucher).
 */

import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from '$lib/server/me';
import { GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import { actions } from './+page.server';

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };
const ATTEMPT_ID = '11111111-1111-4111-8111-111111111111';

interface CapturedCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | null;
}

function stubBackend(status: number, body: Record<string, unknown>): CapturedCall[] {
  const calls: CapturedCall[] = [];
  vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
  vi.stubEnv('SESSION_SECRET', TEST_SECRET);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('/dashboard/me')) {
        return new Response(JSON.stringify(ME_PAYLOAD), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      const headers: Record<string, string> = {};
      if (init?.headers) {
        new Headers(init.headers).forEach((v, k) => {
          headers[k.toLowerCase()] = v;
        });
      }
      calls.push({
        url,
        method: init?.method ?? 'GET',
        headers,
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      });
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      });
    }),
  );
  return calls;
}

function makeCookies(): Cookies {
  const cookie = signedCharacter(GUID_DRIVER);
  return {
    get: (name: string) => (name === cookie.name ? cookie.value : undefined),
  } as unknown as Cookies;
}

function makeEvent(fields: Record<string, string>, queryAction: string) {
  const formData = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    formData.set(k, v);
  }
  return {
    cookies: makeCookies(),
    locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
    request: new Request(`http://localhost/bank?/${queryAction}`, {
      method: 'POST',
      body: formData,
    }),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('bank rate actions', () => {
  it('rejects out-of-range rate_percent without calling backend', async () => {
    const calls = stubBackend(200, {});
    const resNeg = (await actions.setSavingRate(
      makeEvent({ rate_percent: '-1' }, 'setSavingRate') as Parameters<
        typeof actions.setSavingRate
      >[0],
    )) as { status: number; data: Record<string, unknown> };
    expect(resNeg.status).toBe(422);
    expect(resNeg.data.rateError).toBe('invalid_rate');

    const resHigh = (await actions.setRepaymentRate(
      makeEvent({ rate_percent: '101' }, 'setRepaymentRate') as Parameters<
        typeof actions.setRepaymentRate
      >[0],
    )) as { status: number; data: Record<string, unknown> };
    expect(resHigh.status).toBe(422);
    expect(resHigh.data.rateError).toBe('invalid_rate');
    expect(calls).toHaveLength(0);
  });

  it('PATCHes saving-rate and repayment-rate with selected character GUID', async () => {
    const calls = stubBackend(200, {
      status: 'ok',
      character_guid: GUID_DRIVER,
      rate_percent: 35,
      rate: 0.35,
    });
    const res = (await actions.setSavingRate(
      makeEvent({ rate_percent: '35' }, 'setSavingRate') as Parameters<
        typeof actions.setSavingRate
      >[0],
    )) as { rateSuccess: boolean; ratePercent: number };
    expect(res.rateSuccess).toBe(true);
    expect(res.ratePercent).toBe(35);
    expect(calls[0]?.method).toBe('PATCH');
    expect(calls[0]?.url).toContain('/dashboard/character/saving-rate');
    expect(calls[0]?.body).toEqual({ character_guid: GUID_DRIVER, rate_percent: 35 });

    const calls2 = stubBackend(200, {
      status: 'ok',
      character_guid: GUID_DRIVER,
      rate_percent: 60,
      rate: 0.6,
    });
    const res2 = (await actions.setRepaymentRate(
      makeEvent({ rate_percent: '60' }, 'setRepaymentRate') as Parameters<
        typeof actions.setRepaymentRate
      >[0],
    )) as { rateSuccess: boolean; ratePercent: number };
    expect(res2.rateSuccess).toBe(true);
    expect(res2.ratePercent).toBe(60);
    expect(calls2[0]?.method).toBe('PATCH');
    expect(calls2[0]?.url).toContain('/dashboard/character/repayment-rate');
  });
});

describe('money desk preview, loan, donate, burn, and voucher actions', () => {
  it('calls POST /dashboard/bank/preview and returns preview payload', async () => {
    const calls = stubBackend(200, {
      confirm_token: 'tok-123',
      action: 'loan',
      amount: 50_000,
      fee: 5_000,
      net_amount: 50_000,
      balance_before: 125_000,
      balance_after: 125_000,
      warnings: [],
      requires_online: true,
    });
    const res = (await actions.preview(
      makeEvent({ action: 'loan', amount: '50000' }, 'preview') as Parameters<
        typeof actions.preview
      >[0],
    )) as { previewAction: string; preview: { confirm_token: string; fee: number } };

    expect(res.previewAction).toBe('loan');
    expect(res.preview.confirm_token).toBe('tok-123');
    expect(res.preview.fee).toBe(5_000);
    expect(calls[0]?.url).toContain('/dashboard/bank/preview');
  });

  it.each([
    ['loan', actions.loan, '/dashboard/bank/loan'],
    ['donate', actions.donate, '/dashboard/bank/donate'],
    ['burn', actions.burn, '/dashboard/bank/burn'],
  ] as const)(
    '%s sends Idempotency-Key and confirm_token',
    async (kind, actionFn, expectedPath) => {
      const calls = stubBackend(200, {
        status: 'ok',
        character_guid: GUID_DRIVER,
        amount: 10_000,
        balance_after: 115_000,
      });
      const res = (await actionFn(
        makeEvent(
          { amount: '10000', confirm_token: 'tok-xyz', attempt_id: ATTEMPT_ID },
          kind,
        ) as Parameters<typeof actionFn>[0],
      )) as { moneySuccess: boolean; moneyAction: string };

      expect(res.moneySuccess).toBe(true);
      expect(res.moneyAction).toBe(kind);
      expect(calls[0]?.url).toContain(expectedPath);
      expect(calls[0]?.headers['idempotency-key']).toBe(ATTEMPT_ID);
      expect(calls[0]?.body).toEqual({
        character_guid: GUID_DRIVER,
        amount: 10_000,
        confirm_token: 'tok-xyz',
      });
    },
  );

  it('redeemVoucher uppercases code and surfaces 429 rate_limited', async () => {
    const calls = stubBackend(200, {
      status: 'ok',
      character_guid: GUID_DRIVER,
      code: 'V-ABC123',
      amount: 25_000,
      reason: 'Event prize',
      balance_after: 150_000,
    });
    const ok = (await actions.redeemVoucher(
      makeEvent({ code: 'v-abc123' }, 'redeemVoucher') as Parameters<
        typeof actions.redeemVoucher
      >[0],
    )) as { voucherSuccess: boolean; voucherResult: { code: string } };
    expect(ok.voucherSuccess).toBe(true);
    expect(ok.voucherResult.code).toBe('V-ABC123');
    expect(calls[0]?.body).toEqual({ character_guid: GUID_DRIVER, code: 'V-ABC123' });

    stubBackend(429, { error: 'rate_limited' });
    const limited = (await actions.redeemVoucher(
      makeEvent({ code: 'V-ABC123' }, 'redeemVoucher') as Parameters<
        typeof actions.redeemVoucher
      >[0],
    )) as { status: number; data: Record<string, unknown> };
    expect(limited.status).toBe(429);
    expect(limited.data.voucherError).toBe('rate_limited');
  });
});
