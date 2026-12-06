import { settingsEndpoints } from '$lib/api/endpoints';
import type { PlayerAccountResponse } from '$lib/api/types/settings';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import type { SettingsResponse } from '$lib/types';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  return {
    account: await dashboardFetch<PlayerAccountResponse>(settingsEndpoints.player(), locals),
  };
};

export const actions = {
  language: async ({ locals, request }) => {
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

    return { action: 'language' as const, languageResult: response.data };
  },
} satisfies Actions;
