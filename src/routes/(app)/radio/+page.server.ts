import { fail } from '@sveltejs/kit';
import { radioEndpoints } from '$lib/api/endpoints/radio';
import type {
  RadioActionResponse,
  RadioPlaylistsListResponse,
  RadioStateResponse,
  RadioUserRequestsResponse,
} from '$lib/api/types/radio';
import { dashboardFetch, dashboardRequest, type DashboardRequestResult } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import type { Actions, PageServerLoad } from './$types';

const MAX_QUERY_LENGTH = 200;
const RADIO_QUEUE_TIMEOUT_MS = 55_000;

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter, capabilities } = await parent();
  const [radio, myRequests, playlists] = await Promise.all([
    dashboardFetch<RadioStateResponse>('/dashboard/radio', locals),
    dashboardFetch<RadioUserRequestsResponse>('/dashboard/radio/my-requests', locals),
    dashboardFetch<RadioPlaylistsListResponse>('/dashboard/radio/playlists', locals),
  ]);
  return {
    radio,
    myRequests,
    playlists,
    selectedCharacter,
    isAdmin: Boolean(capabilities?.admin),
  };
};

async function readForm(request: Request): Promise<FormData> {
  try {
    return await request.formData();
  } catch {
    return new FormData();
  }
}

function formString(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}

function backendFailure(
  action: 'request' | 'vote' | 'skip' | 'queueTrending',
  result: DashboardRequestResult<unknown>,
  extra: Record<string, unknown> = {},
) {
  if (result.state === 'unauthorized') {
    return fail(401, { action, error: 'unauthorized', ...extra });
  }
  if (result.state !== 'error') {
    return fail(502, { action, error: 'radio_unavailable', ...extra });
  }
  const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
  return fail(status, {
    action,
    error: result.code ?? 'radio_unavailable',
    status,
    ...extra,
  });
}

export const actions = {
  request: async ({ cookies, locals, request }) => {
    if (!locals.session) {
      return fail(401, { action: 'request' as const, error: 'unauthorized' });
    }
    const form = await readForm(request);
    const query = formString(form, 'query').trim();
    if (!query || query.length > MAX_QUERY_LENGTH) {
      return fail(400, {
        action: 'request' as const,
        error: 'invalid_query',
        query,
      });
    }

    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const result = await dashboardRequest<RadioActionResponse>(radioEndpoints.request(), locals, {
      method: 'POST',
      timeoutMs: RADIO_QUEUE_TIMEOUT_MS,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        character_guid: characterGuid,
        query,
      }),
    });
    if (result.state !== 'ok') {
      return backendFailure('request', result, { query });
    }
    return {
      action: 'request' as const,
      ok: true as const,
      status: result.data.status,
      title: result.data.title ?? query,
    };
  },

  vote: async ({ cookies, locals, request }) => {
    if (!locals.session) {
      return fail(401, { action: 'vote' as const, error: 'unauthorized' });
    }
    const form = await readForm(request);
    const vote = formString(form, 'vote').trim().toLowerCase();
    if (vote !== 'like' && vote !== 'dislike') {
      return fail(400, { action: 'vote' as const, error: 'invalid_vote' });
    }

    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const result = await dashboardRequest<RadioActionResponse>(radioEndpoints.vote(), locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        character_guid: characterGuid,
        vote,
      }),
    });
    if (result.state !== 'ok') {
      return backendFailure('vote', result, { vote });
    }
    return {
      action: 'vote' as const,
      ok: true as const,
      vote,
      song_title: result.data.song_title ?? null,
      like_count: result.data.like_count ?? null,
    };
  },

  skip: async ({ locals }) => {
    if (!locals.session) {
      return fail(401, { action: 'skip' as const, error: 'unauthorized' });
    }
    const result = await dashboardRequest<RadioActionResponse>(radioEndpoints.skip(), locals, {
      method: 'POST',
    });
    if (result.state !== 'ok') {
      return backendFailure('skip', result);
    }
    return {
      action: 'skip' as const,
      ok: true as const,
    };
  },

  queueTrending: async ({ locals }) => {
    if (!locals.session) {
      return fail(401, { action: 'queueTrending' as const, error: 'unauthorized' });
    }
    const result = await dashboardRequest<RadioActionResponse>(
      radioEndpoints.queueTrending(),
      locals,
      {
        method: 'POST',
        timeoutMs: RADIO_QUEUE_TIMEOUT_MS,
      },
    );
    if (result.state !== 'ok') {
      return backendFailure('queueTrending', result);
    }
    return {
      action: 'queueTrending' as const,
      ok: true as const,
      title: result.data.title ?? null,
    };
  },
} satisfies Actions;
