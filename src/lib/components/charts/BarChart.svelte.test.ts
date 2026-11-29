import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BarChart from './BarChart.svelte';

const points = [
  { date: '2026-11-27', value: '-2500' },
  { date: '2026-11-28', value: '9500' },
];

it('CH-D-02 bar chart is labelled and renders one rect per point', async () => {
  await render(BarChart, {
    points,
    title: 'Daily cashflow',
    description: 'Net credits minus debits each day',
  });

  const svg = page.getByTestId('bar-chart').elements()[0] as Element;
  expect(svg.querySelector('title')?.textContent).toBe('Daily cashflow');
  expect(svg.querySelector('desc')?.textContent).toContain('Net credits minus debits');
  expect(page.getByTestId('bar').elements()).toHaveLength(points.length);
  const heights = page
    .getByTestId('bar')
    .elements()
    .map((bar) => Number((bar as Element).getAttribute('height')));
  expect(Math.max(...heights)).toBeGreaterThan(0);
});

it('CH-D-02 an empty bar chart shows the shared empty state', async () => {
  await render(BarChart, { points: [], title: 'No data', description: 'No points available' });

  expect(page.getByTestId('bar').elements()).toHaveLength(0);
  await expect.element(page.getByTestId('chart-empty')).toHaveTextContent('No chart data');
});
