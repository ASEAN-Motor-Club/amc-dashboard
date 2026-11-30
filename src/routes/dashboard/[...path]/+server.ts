import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Old `/dashboard/<section>` links, including backend webPanel values.
export const GET: RequestHandler = ({ params, url }) => {
  const rest = params.path ? `/${params.path}` : '';
  redirect(301, `${rest}${url.search}`);
};
