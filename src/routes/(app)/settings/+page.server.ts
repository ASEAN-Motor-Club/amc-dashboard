import { settingsEndpoints } from '$lib/api/endpoints';
import type { PlayerAccountResponse } from '$lib/api/types/settings';
import { LOCALE_COOKIE, normalizeLocale } from '$lib/i18n';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { CHARACTER_TTL, cookieOptions } from '$lib/server/session';
import type { SettingsResponse } from '$lib/types';
import { fail, redirect } from '@sveltejs/kit';
import { getEnv, isSecureOrigin } from '../../../env';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  return {
    account: await dashboardFetch<PlayerAccountResponse>(settingsEndpoints.player(), locals),
  };
};

export const actions = {
  language: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const formData = await request.formData();
    const raw = formData.get('language');
    const language = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (!language) {
      return fail(422, { action: 'language' as const, error: 'invalid_language' });
    }

    const response = await dashboardRequest<SettingsResponse>(
      settingsEndpoints.language(),
      locals,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ language }),
      },
    );

    if (response.state !== 'ok') {
      const status = response.state === 'error' ? response.status : 401;
      return fail(status >= 400 ? status : 400, {
        action: 'language' as const,
        error: response.state === 'error' ? (response.code ?? 'language_failed') : 'unauthorized',
      });
    }

    if (cookies) {
      const env = getEnv();
      cookies.set(LOCALE_COOKIE, normalizeLocale(response.data.language), {
        ...cookieOptions(isSecureOrigin(env.DASHBOARD_PUBLIC_URL), CHARACTER_TTL),
        httpOnly: false,
      });
    }

    return { action: 'language' as const, languageResult: response.data };
  },
} satisfies Actions;
