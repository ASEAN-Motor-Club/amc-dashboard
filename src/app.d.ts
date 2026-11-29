import type { SessionPayload } from '$lib/server/session';

declare global {
  namespace App {
    interface Locals {
      /** Verified session claims, or null when the cookie is absent/invalid/expired. */
      session: SessionPayload | null;
    }
  }
}

export {};
