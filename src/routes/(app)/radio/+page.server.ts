import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  return {
    stub: true as const,
    phase: '01d',
  };
};
