import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const me = await locals.me();
  if (me.state !== 'ok' || !me.data.capabilities?.admin) {
    throw error(404, 'Page not found');
  }
  return {
    stub: true as const,
    phase: '07',
  };
};
