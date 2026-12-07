import type { EventControlAction } from '$lib/api/types/events';
import { withCharacter } from './_helpers';

export const eventsEndpoints = {
  list: () => '/dashboard/events',
  detail: (eventId: number) => `/dashboard/events/${eventId}`,
  scheduledDetail: (scheduledEventId: number) => `/dashboard/events/scheduled/${scheduledEventId}`,
  results: (eventId: number) => `/dashboard/events/${eventId}/results`,
  legality: (eventId: number) => `/dashboard/events/${eventId}/legality`,
  standings: (eventId: number) => `/dashboard/events/${eventId}/standings`,
  control: (eventId: number, action: EventControlAction) =>
    `/dashboard/events/${eventId}/control/${action}`,
  stream: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/stream', characterGuid),
} as const;
