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
  audit: (limit = 50) => `/dashboard/admin/audit?limit=${limit}`,
} as const;
