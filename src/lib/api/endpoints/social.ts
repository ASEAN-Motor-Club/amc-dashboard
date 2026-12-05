import { withCharacter } from './_helpers';

export const socialEndpoints = {
  criminals: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/criminals', characterGuid),
  thank: () => '/dashboard/social/thank',
  thanks: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/social/thanks', characterGuid),
  radioRequest: () => '/dashboard/radio/request',
} as const;
