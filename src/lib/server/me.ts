/** Per-request cache for GET /dashboard/me. Never shared across requests. */
import { dashboardFetch, type DashboardResult, type RequestLocals } from './api';
import type { MeResponse } from '../types';

export type MeResult = DashboardResult<MeResponse>;

export interface MeLoader {
  (): Promise<MeResult>;
}

export function createMeLoader(locals: RequestLocals): MeLoader {
  let pending: Promise<MeResult> | undefined;
  return () => (pending ??= dashboardFetch<MeResponse>('/dashboard/me', locals));
}
