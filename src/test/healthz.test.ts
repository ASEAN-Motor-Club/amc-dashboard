import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../routes/healthz/+server';

const healthz = () => GET({} as Parameters<typeof GET>[0]);

describe('GET /healthz', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns 200 with the deployed revision', async () => {
    vi.stubEnv('REVISION', 'abc123');

    const response = await healthz();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', revision: 'abc123' });
  });

  it('falls back to dev when REVISION is unset', async () => {
    vi.stubEnv('REVISION', undefined);

    const response = await healthz();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', revision: 'dev' });
  });
});
