import { withCharacter } from './_helpers';

export const rescueEndpoints = {
  policeDuty: () => '/dashboard/character/police-duty',
  board: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/rescue/board', characterGuid),
  create: () => '/dashboard/rescue',
  respond: (rescueId: number) => `/dashboard/rescue/${rescueId}/respond`,
  police: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/police', characterGuid),
} as const;
