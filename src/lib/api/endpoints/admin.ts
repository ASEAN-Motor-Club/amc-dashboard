export interface AdminAuditQueryOptions {
  limit?: number;
  action?: string;
  outcome?: string;
}

export const adminEndpoints = {
  summary: () => '/dashboard/admin/summary',
  players: (q?: string) =>
    q ? `/dashboard/admin/players?q=${encodeURIComponent(q)}` : '/dashboard/admin/players',
  playerDetail: (targetId: number) => `/dashboard/admin/players/${targetId}`,
  mutePlayer: (targetId: number) => `/dashboard/admin/players/${targetId}/mute`,
  unmutePlayer: (targetId: number) => `/dashboard/admin/players/${targetId}/unmute`,
  playerCargo: (targetId: number) => `/dashboard/admin/players/${targetId}/cargo`,
  teleportPlayer: (targetId: number) => `/dashboard/admin/players/${targetId}/teleport`,
  forceRename: (targetId: number) => `/dashboard/admin/players/${targetId}/force-rename`,
  clearName: (targetId: number) => `/dashboard/admin/players/${targetId}/clear-name`,
  noteleport: (targetId: number) => `/dashboard/admin/players/${targetId}/noteleport`,
  wanted: (targetId: number) => `/dashboard/admin/players/${targetId}/wanted`,
  world: () => '/dashboard/admin/world',
  worldSpawn: () => '/dashboard/admin/world/spawn',
  worldRemove: () => '/dashboard/admin/world/remove',
  economy: () => '/dashboard/admin/economy',
  audit: (opts: number | AdminAuditQueryOptions = 50) => {
    const params = new URLSearchParams();
    if (typeof opts === 'number') {
      params.set('limit', String(opts));
    } else {
      params.set('limit', String(opts.limit ?? 50));
      if (opts.action?.trim()) params.set('action', opts.action.trim());
      if (opts.outcome?.trim()) params.set('outcome', opts.outcome.trim());
    }
    return `/dashboard/admin/audit?${params.toString()}`;
  },
} as const;
