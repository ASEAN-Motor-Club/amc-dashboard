import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../routes/healthz/+server';

const healthz = () => GET({} as Parameters<typeof GET>[0]);

describe('GET /healthz', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('returns 200 with the deployed revision', async () => {
    vi.stubEnv('REVISION', 'abc123');

    const response = await healthz();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', revision: 'abc123' });
  });

  it('reads REVISION_FILE when REVISION is unset', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'amc-healthz-'));
    try {
      const revFile = join(dir, 'REVISION');
      writeFileSync(revFile, 'deadbeef1234\n', 'utf8');
      vi.stubEnv('REVISION', undefined);
      vi.stubEnv('REVISION_FILE', revFile);

      const response = await healthz();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ status: 'ok', revision: 'deadbeef1234' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reads cwd REVISION file when env vars are unset', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'amc-healthz-cwd-'));
    try {
      writeFileSync(join(dir, 'REVISION'), 'cafebabe5678\n', 'utf8');
      vi.stubEnv('REVISION', undefined);
      vi.stubEnv('REVISION_FILE', undefined);
      vi.spyOn(process, 'cwd').mockReturnValue(dir);

      const response = await healthz();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ status: 'ok', revision: 'cafebabe5678' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('falls back to dev when REVISION is unset and no file exists', async () => {
    vi.stubEnv('REVISION', undefined);
    vi.stubEnv('REVISION_FILE', undefined);

    const response = await healthz();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', revision: 'dev' });
  });
});
