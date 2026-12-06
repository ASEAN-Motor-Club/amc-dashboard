import { withCharacter } from './_helpers';

export const vehiclesEndpoints = {
  list: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/vehicles', characterGuid),
  catalog: () => '/dashboard/vehicles/catalog',
  detail: (vehicleId: number, characterGuid: string | null = null) =>
    withCharacter(`/dashboard/vehicles/${vehicleId}`, characterGuid),
  parts: (vehicleId: number, characterGuid: string | null = null) =>
    withCharacter(`/dashboard/vehicles/${vehicleId}/parts`, characterGuid),
  decals: () => '/dashboard/decals',
  deleteDecal: (decalId: number) => `/dashboard/decals/${decalId}`,
  rentals: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/rentals', characterGuid),
  toggleRental: (vehicleId: number) => `/dashboard/vehicles/${vehicleId}/rental`,
  rent: (vehicleId: number) => `/dashboard/vehicles/${vehicleId}/rent`,
  despawn: (vehicleId: number) => `/dashboard/vehicles/${vehicleId}/despawn`,
  patch: (vehicleId: number) => `/dashboard/vehicles/${vehicleId}`,
} as const;
