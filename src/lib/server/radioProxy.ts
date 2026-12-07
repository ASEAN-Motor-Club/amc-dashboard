import { json } from '@sveltejs/kit';
import {
  dashboardFetch,
  dashboardRequest,
  type DashboardRequestResult,
  type DashboardResult,
} from '$lib/server/api';

function mapProxyFailure(result: DashboardResult<unknown> | DashboardRequestResult<unknown>) {
  if (result.state === 'unauthorized') {
    return json({ error: 'unauthorized' }, { status: 401 });
  }
  if (result.state === 'not_linked' || result.state === 'not_member') {
    return json({ error: result.state }, { status: 403 });
  }
  if (result.state !== 'error') {
    return json({ error: 'radio_unavailable' }, { status: 502 });
  }
  const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
  return json({ error: result.code ?? 'radio_unavailable' }, { status });
}

export async function proxyRadioGet<T>(path: string, locals: App.Locals): Promise<Response> {
  const result = await dashboardFetch<T>(path, locals);
  if (result.state !== 'ok') {
    return mapProxyFailure(result);
  }
  return json(result.data, { headers: { 'Cache-Control': 'no-store' } });
}

export async function proxyRadioWrite<T>(
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  locals: App.Locals,
  body?: Record<string, unknown>,
  successStatus = 200,
): Promise<Response> {
  if (!locals.session) {
    return json({ error: 'unauthorized' }, { status: 401 });
  }
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { 'content-type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const result = await dashboardRequest<T>(path, locals, init);
  if (result.state !== 'ok') {
    return mapProxyFailure(result);
  }
  return json(result.data, {
    status: successStatus,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
