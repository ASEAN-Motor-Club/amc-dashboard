import { presenceEndpoints } from '$lib/api/endpoints/presence';
import type {
  BankPreviewResponse,
  MoneyActionKind,
  MoneyActionResponse,
  RateUpdateResponse,
  VoucherRedeemResponse,
} from '$lib/api/types/money';
import type { PresenceResponse } from '$lib/api/types/presence';
import { parsePositiveMoneyAmount, parseRatePercent } from '$lib/components/bank/money-helpers';
import { parseSeriesDays } from '$lib/charts';
import { randomUUID } from 'node:crypto';
import {
  characterPath,
  dashboardFetch,
  dashboardRequest,
  type DashboardRequestResult,
} from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { parseLedgerDirection, parseLedgerLimit, parseLedgerPage } from '$lib/ledger';
import {
  classifyWithdrawalFailure,
  isValidAttemptId,
  parseWithdrawalAmount,
  shouldPreserveAttemptId,
} from '$lib/withdrawal';
import type { BankResponse, LedgerResponse, SeriesResponse, WithdrawalResponse } from '$lib/types';
import { fail, redirect, type Cookies } from '@sveltejs/kit';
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

  const [bank, ledger, balanceSeries, cashflowSeries, presence] = await Promise.all([
    dashboardFetch<BankResponse>(characterPath('/dashboard/bank', guid), locals),
    dashboardFetch<LedgerResponse>(ledgerPath, locals),
    dashboardFetch<SeriesResponse>(
      characterPath(`/dashboard/series?metric=bank_balance&days=${seriesDays}`, guid),
      locals,
    ),
    dashboardFetch<SeriesResponse>(
      characterPath(`/dashboard/series?metric=bank_cashflow&days=${seriesDays}`, guid),
      locals,
    ),
    dashboardFetch<PresenceResponse>(presenceEndpoints.presence(guid), locals),
  ]);
  return {
    bank,
    ledger,
    balanceSeries,
    cashflowSeries,
    presence,
    query,
    seriesDays,
    // One id per form attempt. The hidden field echoes it back so a retry -
    // including a confirmation retry - resumes the same backend attempt.
    attemptId: randomUUID(),
  };
};

function requestFailureCode(result: DashboardRequestResult<unknown>): {
  status: number;
  code: string;
} {
  if (result.state === 'unauthorized') return { status: 401, code: 'unauthorized' };
  if (result.state !== 'error') return { status: 502, code: 'unknown' };
  const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
  return { status, code: result.code ?? 'unknown' };
}

async function handleRateUpdate(
  kind: 'saving' | 'repayment',
  endpoint: string,
  locals: App.Locals,
  cookies: Cookies,
  request: Request,
) {
  if (!locals.session) redirect(302, '/auth/login');
  const form = await request.formData();
  const ratePercent = parseRatePercent(form.get('rate_percent'));
  if (ratePercent === null) {
    return fail(422, { rateAction: kind, rateError: 'invalid_rate' });
  }
  const characterGuid = await selectedCharacterGuid(locals, cookies);
  const result = await dashboardRequest<RateUpdateResponse>(endpoint, locals, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ character_guid: characterGuid, rate_percent: ratePercent }),
  });
  if (result.state !== 'ok') {
    const { status, code } = requestFailureCode(result);
    return fail(status, { rateAction: kind, rateError: code });
  }
  return {
    rateAction: kind,
    rateSuccess: true as const,
    ratePercent: result.data.rate_percent,
  };
}

async function handleConfirmedMoneyAction(
  kind: MoneyActionKind,
  endpoint: string,
  locals: App.Locals,
  cookies: Cookies,
  request: Request,
) {
  if (!locals.session) redirect(302, '/auth/login');
  const form = await request.formData();
  const amount = parsePositiveMoneyAmount(form.get('amount'));
  const rawToken = form.get('confirm_token');
  const confirmToken = typeof rawToken === 'string' ? rawToken.trim() : '';
  const rawAttemptId = form.get('attempt_id');
  const attemptId = isValidAttemptId(rawAttemptId) ? rawAttemptId : null;

  if (amount === null) {
    return fail(422, {
      moneyAction: kind,
      moneyError: 'invalid_amount',
      moneyAttemptId: randomUUID(),
    });
  }
  if (!confirmToken) {
    return fail(400, {
      moneyAction: kind,
      moneyError: 'invalid_confirm_token',
      moneyAttemptId: randomUUID(),
    });
  }
  if (!attemptId) {
    return fail(400, {
      moneyAction: kind,
      moneyError: 'invalid_attempt',
      moneyAttemptId: randomUUID(),
    });
  }

  const characterGuid = await selectedCharacterGuid(locals, cookies);
  const result = await dashboardRequest<MoneyActionResponse>(endpoint, locals, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'Idempotency-Key': attemptId,
    },
    body: JSON.stringify({
      character_guid: characterGuid,
      amount,
      confirm_token: confirmToken,
    }),
  });

  if (result.state !== 'ok') {
    const { status, code } = requestFailureCode(result);
    return fail(status, {
      moneyAction: kind,
      moneyError: code,
      moneyAttemptId: randomUUID(),
    });
  }
  return {
    moneyAction: kind,
    moneySuccess: true as const,
    moneyResult: result.data,
    moneyAttemptId: randomUUID(),
  };
}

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
    const characterGuid = await selectedCharacterGuid(locals, cookies);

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

  setSavingRate: async ({ cookies, locals, request }) =>
    handleRateUpdate('saving', '/dashboard/character/saving-rate', locals, cookies, request),

  setRepaymentRate: async ({ cookies, locals, request }) =>
    handleRateUpdate('repayment', '/dashboard/character/repayment-rate', locals, cookies, request),

  preview: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const form = await request.formData();
    const rawAction = form.get('action');
    const action = typeof rawAction === 'string' ? rawAction.trim().toLowerCase() : '';
    if (action !== 'donate' && action !== 'loan' && action !== 'burn') {
      return fail(422, { previewError: 'invalid_action' });
    }
    const rawAmount = form.get('amount');
    const submittedAmount = typeof rawAmount === 'string' ? rawAmount : '';
    const amount = parsePositiveMoneyAmount(rawAmount);
    if (amount === null) {
      return fail(422, {
        previewAction: action as MoneyActionKind,
        previewAmount: submittedAmount,
        previewError: 'invalid_amount',
      });
    }

    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const result = await dashboardRequest<BankPreviewResponse>('/dashboard/bank/preview', locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        character_guid: characterGuid,
        action,
        amount,
      }),
    });

    if (result.state !== 'ok') {
      const { status, code } = requestFailureCode(result);
      return fail(status, {
        previewAction: action as MoneyActionKind,
        previewAmount: submittedAmount,
        previewError: code,
      });
    }

    return {
      previewAction: action as MoneyActionKind,
      previewAmount: submittedAmount,
      preview: result.data,
      moneyAttemptId: randomUUID(),
    };
  },

  loan: async ({ cookies, locals, request }) =>
    handleConfirmedMoneyAction('loan', '/dashboard/bank/loan', locals, cookies, request),

  donate: async ({ cookies, locals, request }) =>
    handleConfirmedMoneyAction('donate', '/dashboard/bank/donate', locals, cookies, request),

  burn: async ({ cookies, locals, request }) =>
    handleConfirmedMoneyAction('burn', '/dashboard/bank/burn', locals, cookies, request),

  redeemVoucher: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const form = await request.formData();
    const rawCode = form.get('code');
    const code = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
    if (!code || code.length > 32) {
      return fail(422, {
        voucherError: 'invalid_voucher_code',
        voucherCode: typeof rawCode === 'string' ? rawCode : '',
      });
    }

    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const result = await dashboardRequest<VoucherRedeemResponse>(
      '/dashboard/vouchers/redeem',
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          character_guid: characterGuid,
          code,
        }),
      },
    );

    if (result.state !== 'ok') {
      const { status, code: errorCode } = requestFailureCode(result);
      return fail(status, {
        voucherError: errorCode,
        voucherCode: code,
      });
    }

    return {
      voucherSuccess: true as const,
      voucherResult: result.data,
      voucherCode: '',
    };
  },
} satisfies Actions;
