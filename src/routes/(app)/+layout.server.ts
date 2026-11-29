import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
  if (!locals.session) {
    const next = url.pathname + url.search;
    redirect(302, `/auth/login?next=${encodeURIComponent(next)}`);
  }

  // The JWT stays server-side: only display claims are sent to the browser.
  return {
    session: {
      sub: locals.session.sub,
      name: locals.session.name,
      avatar: locals.session.avatar,
      member: locals.session.member,
    },
  };
};
