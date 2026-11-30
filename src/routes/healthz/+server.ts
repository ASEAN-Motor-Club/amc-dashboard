import { readFileSync } from 'node:fs';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Prefer the systemd-provided revision. Fall back to the REVISION file the
// publisher writes next to build/, so a reboot (which clears the /run
// drop-in) still reports the deployed sha instead of "dev".
function deployedRevision(): string {
  if (process.env.REVISION) return process.env.REVISION;
  try {
    const revision = readFileSync(new URL('../REVISION', import.meta.url), 'utf8').trim();
    return revision || 'dev';
  } catch {
    return 'dev';
  }
}

export const GET: RequestHandler = () =>
  json({ status: 'ok', revision: deployedRevision() }, { status: 200 });
