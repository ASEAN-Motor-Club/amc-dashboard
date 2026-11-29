import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { JOBS_PAYLOAD } from '../../../test/fixtures/dashboard';
import JobList from './JobList.svelte';

it('JOB-W-01 derives progress width from the real fulfilled/requested ratio', async () => {
  await render(JobList, { active: JOBS_PAYLOAD.active, history: JOBS_PAYLOAD.history });
  const bars = page.getByTestId('job-progress').elements();
  expect(bars).toHaveLength(JOBS_PAYLOAD.active.length);
  expect((bars[0] as HTMLElement).style.width).toBe('40%');
  expect((bars[1] as HTMLElement).style.width).toBe('60%');
});

it('JOB-W-03 shows a no-history state', async () => {
  await render(JobList, { active: [], history: [] });
  await expect.element(page.getByTestId('history-empty')).toHaveTextContent('No contributions');
  expect(page.getByTestId('active-job').elements()).toHaveLength(0);
});
