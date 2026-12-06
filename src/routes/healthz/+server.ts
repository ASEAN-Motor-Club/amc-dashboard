import { readFileSync } from 'node:fs';
import path from 'node:path';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

function readRevisionFile(target: string | URL): string | null {
  try {
    const revision = readFileSync(target, 'utf8').trim();
    return revision || null;
  } catch {
    return null;
  }
}

// Prefer the systemd-provided revision, then explicit REVISION_FILE, then a
// REVISION file next to the working directory, its parent, or the compiled
// server bundle so `node build/index.js` reports the release SHA after reboot.
function deployedRevision(): string {
  if (process.env.REVISION) return process.env.REVISION;

  const candidates: (string | URL)[] = [];
  if (process.env.REVISION_FILE) {
    candidates.push(process.env.REVISION_FILE);
  }
  candidates.push(
    path.resolve(process.cwd(), 'REVISION'),
    path.resolve(process.cwd(), '../REVISION'),
    new URL('../REVISION', import.meta.url),
  );

  for (const candidate of candidates) {
    const revision = readRevisionFile(candidate);
    if (revision) return revision;
  }
  return 'dev';
}

export const GET: RequestHandler = () =>
  json({ status: 'ok', revision: deployedRevision() }, { status: 200 });
