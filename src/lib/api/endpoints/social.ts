import { withCharacter } from './_helpers';

export const socialEndpoints = {
  criminals: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/criminals', characterGuid),
  thank: () => '/dashboard/social/thank',
  thanks: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/social/thanks', characterGuid),
  community: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/community', characterGuid),
  credits: () => '/dashboard/credits',
  radioRequest: () => '/dashboard/radio/request',
} as const;
