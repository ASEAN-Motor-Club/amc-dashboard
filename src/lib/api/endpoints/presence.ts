import { withCharacter } from './_helpers';

export const presenceEndpoints = {
  presence: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/presence', characterGuid),
} as const;
