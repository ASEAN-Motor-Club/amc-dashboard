import type { SessionPayload } from '$lib/server/session';
import type { MeLoader } from '$lib/server/me';

declare global {
  namespace App {
    interface Locals {
      /** Verified session claims, or null when the cookie is absent/invalid/expired. */
      session: SessionPayload | null;
      /** Per-request memoised GET /dashboard/me, shared by loads and actions. */
      me: MeLoader;
    }
  }
}

export {};
