export const powerEndpoints = {
  parts: (vehicle?: string) =>
    vehicle
      ? `/dashboard/power/parts?vehicle=${encodeURIComponent(vehicle)}`
      : '/dashboard/power/parts',
  setup: (vehicle?: string) =>
    vehicle
      ? `/dashboard/power/setup?vehicle=${encodeURIComponent(vehicle)}`
      : '/dashboard/power/setup',
  recommend: (vehicle?: string) =>
    vehicle
      ? `/dashboard/power/recommend?vehicle=${encodeURIComponent(vehicle)}`
      : '/dashboard/power/recommend',
  version: () => '/dashboard/power/version',
} as const;
