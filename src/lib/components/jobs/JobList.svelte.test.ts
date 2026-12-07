import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { JOBS_PAYLOAD } from '../../../test/fixtures/dashboard';
import JobList from './JobList.svelte';

it('JOB-W-01 derives progress width, route, cargos, description and accessibility attrs', async () => {
  await render(JobList, { active: JOBS_PAYLOAD.active, history: JOBS_PAYLOAD.history });
  const bars = page.getByTestId('job-progress').elements();
  expect(bars).toHaveLength(JOBS_PAYLOAD.active.length);
  expect((bars[0] as HTMLElement).style.width).toBe('40%');
  expect((bars[1] as HTMLElement).style.width).toBe('60%');
  expect(bars[0]?.getAttribute('aria-valuemin')).toBe('0');
  expect(bars[0]?.getAttribute('aria-label')).toContain('Airport Run');

  const activeJob = page.getByTestId('active-job').elements()[0] as Element;
  expect(activeJob.textContent).toContain('Steel Coils');
  expect(activeJob.textContent).toContain('Bangkok Depot → Chiang Mai Depot');
  expect(activeJob.textContent).toContain('Run supplies up to the airport.');
  expect(activeJob.textContent).toContain('RP Mode');
  expect(activeJob.textContent).toContain('Ministry Funded');
  await expect
    .element(page.getByTestId('job-active-workers'))
    .toHaveTextContent('Working: TestDriver, SecondAlt (3 in transit)');
  const contributorLines = page.getByTestId('job-contributors').elements();
  expect(contributorLines[0]?.textContent).toContain(
    'Delivered by: TestDriver (25), SecondAlt (15)',
  );
  expect(contributorLines[1]?.textContent).toContain('Delivered by: IslandHauler (30)');
  expect(page.getByTestId('history-row').elements()[0]?.textContent).toContain('900');
});

it('JOB-W-03 shows a no-history state', async () => {
  await render(JobList, { active: [], history: [] });
  await expect.element(page.getByTestId('history-empty')).toHaveTextContent('No contributions');
  expect(page.getByTestId('active-job').elements()).toHaveLength(0);
});

it('A11Y-TBL-03 job history has a real header row and column scopes', async () => {
  await render(JobList, { active: JOBS_PAYLOAD.active, history: JOBS_PAYLOAD.history });

  const headers = page.getByRole('columnheader').elements();
  expect(headers.map((header) => header.textContent?.trim())).toEqual([
    'Job',
    'Latest',
    'Fulfilled',
    'Payment',
    'Subsidy',
  ]);
  expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true);
});
