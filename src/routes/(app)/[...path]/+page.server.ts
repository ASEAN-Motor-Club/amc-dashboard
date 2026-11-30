import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/**
 * Catch-all for unknown routes. Returning 200 with a "Coming soon" placeholder
 * made every typo look like a real page; throwing here makes SvelteKit render
 * the error page with a real 404 status instead.
 */
export const load: PageServerLoad = () => {
  throw error(404, 'Page not found');
};
