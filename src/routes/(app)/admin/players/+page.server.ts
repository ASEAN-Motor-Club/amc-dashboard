import { error, fail, redirect } from '@sveltejs/kit';
import { adminEndpoints } from '$lib/api/endpoints/admin';
import type {
  AdminActionStatusResponse,
  AdminCargoResponse,
  AdminPlayerDetailResponse,
  AdminPlayersResponse,
} from '$lib/api/types/admin';
import {
  enforceAdminLoadResult,
  isAdminGate404,
  requireAdminOr404,
} from '$lib/components/admin/adminServer';
import { dashboardFetch, dashboardRequest } from '$lib/server/api';
import type { Actions, PageServerLoad } from './$types';

function parseTargetId(raw: FormDataEntryValue | null): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function mapActionFailure(
  actionName: string,
  res: { state: 'error'; status: number; code?: string },
) {
  if (isAdminGate404(res)) {
    throw error(404, 'Not found');
  }
  const status = res.status >= 500 ? 503 : res.status;
  return fail(status, {
    action: actionName,
    error: res.code ?? 'admin_action_failed',
  });
}

export const load: PageServerLoad = async ({ locals, url }) => {
  await requireAdminOr404(locals);

  const q = (url.searchParams.get('q') ?? '').trim();
  const rawSelected = url.searchParams.get('selected');
  const selectedId =
    rawSelected && /^\d+$/.test(rawSelected) && Number(rawSelected) > 0
      ? Number(rawSelected)
      : null;

  const [playersRes, detailRes] = await Promise.all([
    dashboardFetch<AdminPlayersResponse>(adminEndpoints.players(q || undefined), locals),
    selectedId !== null
      ? dashboardFetch<AdminPlayerDetailResponse>(adminEndpoints.playerDetail(selectedId), locals)
      : Promise.resolve(null),
  ]);

  const selectedDetail = detailRes;
  if (selectedDetail) {
    if (selectedDetail.state === 'unauthorized') redirect(302, '/auth/login');
    if (
      selectedDetail.state === 'error' &&
      selectedDetail.status === 404 &&
      (!selectedDetail.code || selectedDetail.code === 'not_found')
    ) {
      throw error(404, 'Not found');
    }
  }

  return {
    q,
    selectedId,
    players: enforceAdminLoadResult(playersRes),
    selectedDetail,
  };
};

export const actions = {
  mute: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'mute', error: 'player_not_found' });

    const rawDuration = String(formData.get('duration_minutes') ?? '').trim();
    let durationMinutes: number | null = null;
    if (rawDuration !== '') {
      const parsed = Number(rawDuration);
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 525_600) {
        return fail(422, { action: 'mute', error: 'invalid_duration' });
      }
      durationMinutes = parsed;
    }
    const reason = String(formData.get('reason') ?? '')
      .trim()
      .slice(0, 200);

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.mutePlayer(targetId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ duration_minutes: durationMinutes, reason }),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('mute', res);
    return { action: 'mute', ok: true, message: `Player #${targetId} muted.` };
  },

  unmute: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'unmute', error: 'player_not_found' });

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.unmutePlayer(targetId),
      locals,
      { method: 'POST' },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('unmute', res);
    return { action: 'unmute', ok: true, message: `Player #${targetId} unmuted.` };
  },

  cargo: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'cargo', error: 'player_not_found' });

    const res = await dashboardRequest<AdminCargoResponse>(
      adminEndpoints.playerCargo(targetId),
      locals,
      { method: 'GET' },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('cargo', res);
    return {
      action: 'cargo',
      ok: true,
      message: `Loaded live cargo for player #${targetId}.`,
      cargo: res.data,
    };
  },

  teleport: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'teleport', error: 'player_not_found' });

    const mode = String(formData.get('mode') ?? 'point');
    let body: Record<string, unknown>;
    if (mode === 'point') {
      const pointName = String(formData.get('point_name') ?? '').trim();
      if (!pointName) return fail(422, { action: 'teleport', error: 'invalid_location' });
      body = { point_name: pointName };
    } else {
      const x = Number(formData.get('x'));
      const y = Number(formData.get('y'));
      const z = Number(formData.get('z'));
      if (
        formData.get('x') === '' ||
        formData.get('y') === '' ||
        formData.get('z') === '' ||
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(z)
      ) {
        return fail(422, { action: 'teleport', error: 'invalid_coordinates' });
      }
      body = { x, y, z };
    }

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.teleportPlayer(targetId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('teleport', res);
    return { action: 'teleport', ok: true, message: `Player #${targetId} teleported.` };
  },

  forceRename: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'forceRename', error: 'player_not_found' });

    const name = String(formData.get('name') ?? '').trim();
    if (!name || name.length > 32) {
      return fail(422, { action: 'forceRename', error: 'invalid_name' });
    }

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.forceRename(targetId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name }),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('forceRename', res);
    return { action: 'forceRename', ok: true, message: `Forced name set to "${name}".` };
  },

  clearName: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'clearName', error: 'player_not_found' });

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.clearName(targetId),
      locals,
      { method: 'POST' },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('clearName', res);
    return { action: 'clearName', ok: true, message: `Forced name cleared for #${targetId}.` };
  },

  noteleport: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'noteleport', error: 'player_not_found' });

    const enabled = formData.get('enabled') !== 'false';
    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.noteleport(targetId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled }),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('noteleport', res);
    return {
      action: 'noteleport',
      ok: true,
      message: `No-teleport ${enabled ? 'enabled' : 'disabled'} for player #${targetId}.`,
    };
  },

  wanted: async ({ locals, request }) => {
    await requireAdminOr404(locals);
    const formData = await request.formData();
    const targetId = parseTargetId(formData.get('target_id'));
    if (!targetId) return fail(422, { action: 'wanted', error: 'player_not_found' });

    const stars = Number(formData.get('stars'));
    if (!Number.isInteger(stars) || stars < 0 || stars > 5) {
      return fail(422, { action: 'wanted', error: 'invalid_stars' });
    }

    const res = await dashboardRequest<AdminActionStatusResponse>(
      adminEndpoints.wanted(targetId),
      locals,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ stars }),
      },
    );
    if (res.state === 'unauthorized') redirect(302, '/auth/login');
    if (res.state !== 'ok') return mapActionFailure('wanted', res);
    return {
      action: 'wanted',
      ok: true,
      message: stars === 0 ? `Wanted cleared for #${targetId}.` : `Wanted set to ${stars}★.`,
    };
  },
} satisfies Actions;
