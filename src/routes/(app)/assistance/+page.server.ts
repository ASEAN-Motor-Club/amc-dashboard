import { randomUUID } from 'node:crypto';
import { rescueEndpoints } from '$lib/api/endpoints/rescue';
import type {
  AssistanceStatusResponse,
  RefuelDispatchResponse,
  RepairDispatchResponse,
  RescueBoardResponse,
  RescueCreateResponse,
  RescueRespondResponse,
  RpModeResponse,
} from '$lib/api/types/rescue';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import { selectedCharacterGuid } from '$lib/server/character';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;

  const [assistanceStatus, rescueBoard] = await Promise.all([
    dashboardFetch<AssistanceStatusResponse>(rescueEndpoints.assistanceStatus(guid), locals),
    dashboardFetch<RescueBoardResponse>(rescueEndpoints.board(guid), locals),
  ]);

  return {
    assistanceStatus,
    rescueBoard,
    refuelAttemptId: randomUUID(),
  };
};

export const actions = {
  requestRescue: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rawMsg = formData.get('message');
    const message = typeof rawMsg === 'string' ? rawMsg.trim().slice(0, 500) : '';

    const res = await dashboardRequest<RescueCreateResponse>(rescueEndpoints.create(), locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ character_guid: characterGuid, message }),
    });

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'requestRescue' as const,
        error: res.code ?? 'rescue_failed',
      });
    }

    return {
      action: 'requestRescue' as const,
      success: true as const,
      rescue_id: res.data.rescue_id,
      cooldown_remaining_seconds: res.data.cooldown_remaining_seconds,
    };
  },

  respondRescue: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rawId = formData.get('rescue_id');
    const rescueId = typeof rawId === 'string' ? Number.parseInt(rawId, 10) : Number.NaN;
    if (!Number.isInteger(rescueId) || rescueId <= 0) {
      return fail(400, {
        action: 'respondRescue' as const,
        error: 'rescue_not_found',
      });
    }

    const res = await dashboardRequest<RescueRespondResponse>(
      rescueEndpoints.respond(rescueId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ character_guid: characterGuid }),
      },
    );

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'respondRescue' as const,
        error: res.code ?? 'respond_failed',
      });
    }

    return {
      action: 'respondRescue' as const,
      success: true as const,
      rescue_id: res.data.rescue_id,
    };
  },

  dispatchRefuel: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rawAttempt = formData.get('attempt_id');
    const attemptId =
      typeof rawAttempt === 'string' && UUID_RE.test(rawAttempt.trim())
        ? rawAttempt.trim()
        : randomUUID();

    const res = await dashboardRequest<RefuelDispatchResponse>(rescueEndpoints.refuel(), locals, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'Idempotency-Key': attemptId,
      },
      body: JSON.stringify({ character_guid: characterGuid }),
    });

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'dispatchRefuel' as const,
        error: res.code ?? 'refuel_failed',
        attemptId,
        nextAttemptId: randomUUID(),
      });
    }

    return {
      action: 'dispatchRefuel' as const,
      success: true as const,
      refuel: res.data,
      nextAttemptId: randomUUID(),
    };
  },

  triggerRepair: async ({ cookies, locals }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);

    const res = await dashboardRequest<RepairDispatchResponse>(rescueEndpoints.repair(), locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ character_guid: characterGuid }),
    });

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'triggerRepair' as const,
        error: res.code ?? 'repair_failed',
      });
    }

    return {
      action: 'triggerRepair' as const,
      success: true as const,
      countdown_seconds: res.data.countdown_seconds,
    };
  },

  toggleRpMode: async ({ cookies, locals, request }) => {
    if (!locals.session) redirect(302, '/auth/login');
    const characterGuid = await selectedCharacterGuid(locals, cookies);
    const formData = await request.formData();
    const rawEnabled = formData.get('enabled');
    const enabled = rawEnabled === 'true';

    const res = await dashboardRequest<RpModeResponse>('/dashboard/character/rp-mode', locals, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ character_guid: characterGuid, enabled }),
    });

    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') {
      const status = res.status >= 500 ? 503 : res.status;
      return fail(status, {
        action: 'toggleRpMode' as const,
        error: res.code ?? 'rp_mode_failed',
      });
    }

    return {
      action: 'toggleRpMode' as const,
      success: true as const,
      rp_mode: res.data.rp_mode,
    };
  },
} satisfies Actions;
