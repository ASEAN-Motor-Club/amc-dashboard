import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { GOV_PAYLOAD } from '../../../test/fixtures/dashboard';
import GovChart from './GovChart.svelte';

it('GOV-W-01 renders one bar per month with payload-derived heights', async () => {
  await render(GovChart, { monthly: GOV_PAYLOAD.monthly });
  const bars = page.getByTestId('gov-bar').elements();
  expect(bars).toHaveLength(GOV_PAYLOAD.monthly.length);
  expect((bars[10] as HTMLElement).style.height).toBe('67px');
});

it('A11Y-CHART-03 gov chart is labelled and exposes a hidden data table', async () => {
  await render(GovChart, { monthly: GOV_PAYLOAD.monthly });

  const chart = page.getByTestId('gov-chart').elements()[0] as Element;
  expect(chart.getAttribute('role')).toBe('img');
  expect(chart.getAttribute('aria-label')).toBe('Monthly government contributions');

  const fallback = page.getByTestId('gov-chart-data').elements()[0] as Element;
  expect(fallback.querySelectorAll('tbody tr')).toHaveLength(GOV_PAYLOAD.monthly.length);
  expect(fallback.querySelector('caption')?.textContent).toBe('Monthly government contributions');
});
