import type { LoansResponse } from '$lib/api/types/money';
import { characterPath, dashboardFetch } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const { selectedCharacter } = await parent();
  const guid = selectedCharacter?.guid ?? null;
  const loans = await dashboardFetch<LoansResponse>(
    characterPath('/dashboard/loans', guid),
    locals,
  );
  return { loans };
};
