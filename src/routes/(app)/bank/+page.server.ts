import { parseSeriesDays } from '$lib/charts';
import { randomUUID } from 'node:crypto';
import { characterPath, dashboardFetch } from '$lib/server/api';
import { parseLedgerDirection, parseLedgerLimit, parseLedgerPage } from '$lib/ledger';
import {
  classifyWithdrawalFailure,
  isValidAttemptId,
  parseWithdrawalAmount,
  shouldPreserveAttemptId,
} from '$lib/withdrawal';
import type { BankResponse, LedgerResponse, SeriesResponse, WithdrawalResponse } from '$lib/types';
import { CHARACTER_COOKIE_V2, isCharacterGuid, verifyCharacter } from '$lib/server/session';
import { fail, redirect } from '@sveltejs/kit';
import { getEnv } from '../../../env';
import type { Actions, PageServerLoad } from './$types';

// Everything is fetched through the server-side JWT client. Pagination comes
// only from the URL; identity comes only from the signed character cookie.
export const load: PageServerLoad = async ({ locals, parent, url }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const query = {
    page: parseLedgerPage(url.searchParams.get('page')),
    limit: parseLedgerLimit(url.searchParams.get('limit')),
    direction: parseLedgerDirection(url.searchParams.get('direction')),
  };
  // `series` is independent of ledger pagination, matching deliveries/gov.
  const seriesDays = parseSeriesDays(url.searchParams.get('series'));
  const ledgerPath = characterPath(
    `/dashboard/bank/ledger?page=${query.page}&limit=${query.limit}&direction=${query.direction}`,
    guid,
  );

  const [bank, ledger, balanceSeries] = await Promise.all([
    dashboardFetch<BankResponse>(characterPath('/dashboard/bank', guid), locals),
    dashboardFetch<LedgerResponse>(ledgerPath, locals),
    dashboardFetch<SeriesResponse>(
      characterPath(`/dashboard/series?metric=bank_balance&days=${seriesDays}`, guid),
      locals,
    ),
  ]);
  return {
    bank,
    ledger,
    balanceSeries,
    query,
    seriesDays,
    // One id per form attempt. The hidden field echoes it back so a retry -
    // including a confirmation retry - resumes the same backend attempt.
    attemptId: randomUUID(),
  };
};

export const actions = {
  withdraw: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');

    const form = await request.formData();
    const rawAttemptId = form.get('attempt_id');
    const attemptId = isValidAttemptId(rawAttemptId) ? rawAttemptId : null;
    const rawAmount = form.get('amount');
    const amount = parseWithdrawalAmount(rawAmount);
    const submittedAmount = typeof rawAmount === 'string' ? rawAmount : '';
    const rawCode = form.get('confirmation_code');
    const submittedCode = typeof rawCode === 'string' ? rawCode : '';
    // Every failure echoes what the player actually typed so the form can put
    // it straight back in the field instead of silently clearing it.
    const echoedConfirmationCode = { entered_confirmation_code: submittedCode };
    if (amount === null)
      return fail(400, {
        error: 'invalid_amount',
        amount: submittedAmount,
        attempt_id: randomUUID(),
        ...echoedConfirmationCode,
      });
    if (!attemptId)
      return fail(400, {
        error: 'invalid_attempt',
        amount: submittedAmount,
        ...echoedConfirmationCode,
      });

    const confirmationCode = submittedCode.trim() ? submittedCode.trim() : undefined;
    // Do not block locally: the backend owns the threshold and returns the
    // generated code in its 400 response, which the form then displays.

    // Actions have no parent(): resolve the signed selection against the
    // memoised /me list, exactly as the layout does. A forged GUID is ignored.
    const me = await locals.me();
    const cookieGuid = verifyCharacter(cookies.get(CHARACTER_COOKIE_V2), getEnv().SESSION_SECRET);
    const knownGuids =
      me.state === 'ok'
        ? me.data.characters
            .map((character) => character.guid?.toLowerCase())
            .filter((guid): guid is string => typeof guid === 'string' && isCharacterGuid(guid))
        : [];
    const characterGuid =
      cookieGuid !== null && knownGuids.includes(cookieGuid.toLowerCase())
        ? cookieGuid
        : (knownGuids[0] ?? null);

    const response = await dashboardFetch<WithdrawalResponse>('/dashboard/bank/withdraw', locals, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        // The attempt id is reused across a confirmation retry so the backend
        // resumes the same attempt instead of moving money twice.
        'Idempotency-Key': attemptId,
      },
      body: JSON.stringify({
        character_guid: characterGuid,
        amount,
        ...(confirmationCode ? { confirmation_code: confirmationCode } : {}),
      }),
    });

    if (response.state !== 'ok') {
      const error = classifyWithdrawalFailure(response);
      const status = response.state === 'error' && response.status >= 500 ? 503 : 400;
      const nextAttemptId = shouldPreserveAttemptId(error) ? attemptId : randomUUID();
      return fail(status, {
        error,
        amount: submittedAmount,
        attempt_id: nextAttemptId,
        ...echoedConfirmationCode,
        ...(response.state === 'error' && response.confirmation_code
          ? { confirmation_code: response.confirmation_code }
          : {}),
      });
    }
    return { success: true as const, withdrawal: response.data };
  },
} satisfies Actions;
