/**
 * Unit tests for the /bank withdraw server action (P0-4 attempt_id rotation).
 */

import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMeLoader } from '$lib/server/me';
import { isValidAttemptId } from '$lib/withdrawal';
import { GUID_DRIVER, ME_PAYLOAD } from '../../../test/fixtures/dashboard';
import { DEFAULT_CLAIMS, TEST_SECRET, signedCharacter } from '../../../test/session-fixture';
import { actions } from './+page.server';

type ActionEvent = Parameters<typeof actions.withdraw>[0];

const SESSION = { ...DEFAULT_CLAIMS, exp: 4_102_444_800 };
const INITIAL_ATTEMPT_ID = '11111111-1111-4111-8111-111111111111';

function stubBackend(withdrawStatus: number, withdrawBody: Record<string, unknown>): void {
  vi.stubEnv('PUBLIC_API_BASE', 'https://api.test.invalid/api');
  vi.stubEnv('SESSION_SECRET', TEST_SECRET);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith('/dashboard/me')) {
        return new Response(JSON.stringify(ME_PAYLOAD), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(withdrawBody), {
        status: withdrawStatus,
        headers: { 'content-type': 'application/json' },
      });
    }),
  );
}

async function runWithdraw(
  amount: string,
  attemptId = INITIAL_ATTEMPT_ID,
): Promise<{ status: number; data: Record<string, unknown> }> {
  const cookie = signedCharacter(GUID_DRIVER);
  const cookies = {
    get: (name: string) => (name === cookie.name ? cookie.value : undefined),
  } as unknown as Cookies;
  const formData = new FormData();
  formData.set('amount', amount);
  formData.set('attempt_id', attemptId);
  const request = new Request('http://localhost/bank?/withdraw', {
    method: 'POST',
    body: formData,
  });
  const result = (await actions.withdraw({
    cookies,
    locals: { session: SESSION, me: createMeLoader({ session: SESSION }) },
    request,
  } as ActionEvent)) as { status: number; data: Record<string, unknown> };
  return result;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('bank withdraw action attempt_id lifecycle (P0-4)', () => {
  it.each([
    ['offline', 409, { error: 'offline' }],
    ['insufficient', 409, { error: 'insufficient_funds' }],
    ['rate_limited', 429, { error: 'rate_limited' }],
    ['pending_payout', 409, { error: 'pending_payout' }],
  ])('rotates attempt_id on terminal failure: %s', async (expectedError, status, body) => {
    stubBackend(status, body);
    const result = await runWithdraw('50000');

    expect(result.status).toBe(400);
    expect(result.data.error).toBe(expectedError);
    expect(isValidAttemptId(result.data.attempt_id)).toBe(true);
    expect(result.data.attempt_id).not.toBe(INITIAL_ATTEMPT_ID);
  });

  it('preserves attempt_id across confirmation_required round trip', async () => {
    stubBackend(400, { error: 'confirmation_required', confirmation_code: 'ABC123' });
    const result = await runWithdraw('1500000');

    expect(result.status).toBe(400);
    expect(result.data.error).toBe('confirmation_required');
    expect(result.data.confirmation_code).toBe('ABC123');
    expect(result.data.attempt_id).toBe(INITIAL_ATTEMPT_ID);
  });

  it('preserves attempt_id on transfer_failed so accidental resubmit cannot double-debit', async () => {
    stubBackend(409, { error: 'transfer_failed' });
    const result = await runWithdraw('50000');

    expect(result.status).toBe(400);
    expect(result.data.error).toBe('transfer_failed');
    expect(result.data.attempt_id).toBe(INITIAL_ATTEMPT_ID);
  });
});
