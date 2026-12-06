import { withCharacter } from './_helpers';

export const rescueEndpoints = {
  policeDuty: () => '/dashboard/character/police-duty',
  board: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/rescue/board', characterGuid),
  create: () => '/dashboard/rescue',
  respond: (rescueId: number) => `/dashboard/rescue/${rescueId}/respond`,
  police: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/police', characterGuid),
  assistanceStatus: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/assistance/status', characterGuid),
  refuelQuote: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/assistance/refuel-quote', characterGuid),
  refuel: () => '/dashboard/assistance/refuel',
  repair: () => '/dashboard/assistance/repair',
} as const;
