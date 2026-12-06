import { withCharacter } from './_helpers';

export const govEndpoints = {
  overview: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/gov/overview', characterGuid),
  treasury: () => '/dashboard/gov/treasury',
  activate: () => '/dashboard/gov/activate',
  ubi: () => '/dashboard/character/ubi',
} as const;
