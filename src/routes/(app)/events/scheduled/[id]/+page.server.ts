import { eventsEndpoints } from '$lib/api/endpoints';
import type { ScheduledEventDetailResponse } from '$lib/api/types/events';
import { isValidEventId } from '$lib/components/events/eventFormat';
import { dashboardFetch } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
  const { selectedCharacter } = await parent();
  const scheduledEventId = isValidEventId(params.id);
  if (scheduledEventId === null) {
    return {
      invalidId: true as const,
      scheduledEventId: null,
      detail: null,
      selectedCharacter,
    };
  }

  const detail = await dashboardFetch<ScheduledEventDetailResponse>(
    eventsEndpoints.scheduledDetail(scheduledEventId),
    locals,
  );

  return {
    invalidId: false as const,
    scheduledEventId,
    detail,
    selectedCharacter,
  };
};
