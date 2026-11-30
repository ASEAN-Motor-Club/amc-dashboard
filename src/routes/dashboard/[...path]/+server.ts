import { redirect } from '@sveltejs/kit';
import { validateNext } from '$lib/server/session';
import type { RequestHandler } from './$types';

// Old `/dashboard/<section>` links, including backend webPanel values.
// The catch-all rest parameter is URL-decoded by SvelteKit, so a crafted path
// such as /dashboard/%2F%2Fevil.example can otherwise become a protocol-relative
// redirect. Only absolute local paths from `validateNext` are allowed.
export const GET: RequestHandler = ({ params, url }) => {
  const target = `/${params.path ?? ''}${url.search}`;
  redirect(301, validateNext(target) ?? '/');
};
