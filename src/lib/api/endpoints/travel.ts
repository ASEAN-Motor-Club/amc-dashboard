export const travelEndpoints = {
  points: (characterGuid?: string | null) =>
    characterGuid
      ? `/dashboard/travel/points?character_guid=${encodeURIComponent(characterGuid)}`
      : '/dashboard/travel/points',
  teleport: () => '/dashboard/teleport',
} as const;
