import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Old bookmarks: the dashboard now lives at the root of this subdomain.
export const load: PageServerLoad = () => {
  redirect(301, '/');
};
