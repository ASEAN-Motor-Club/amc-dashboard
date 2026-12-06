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
  expect(svg.getAttribute('aria-label')).toBe('Daily cashflow');
  expect(page.getByTestId('bar').elements()).toHaveLength(points.length);
  const heights = page
    .getByTestId('bar')
    .elements()
    .map((bar) => Number((bar as Element).getAttribute('height')));
  expect(Math.max(...heights)).toBeGreaterThan(0);
});

it('A11Y-CHART-02 bar chart carries a visually-hidden data table fallback', async () => {
  await render(BarChart, {
    points,
    title: 'Daily cashflow',
    description: 'Net credits minus debits each day',
  });

  const fallback = page.getByTestId('bar-chart-data').elements()[0] as Element;
  expect(fallback.getAttribute('class')).toContain('sr-only');
  expect(fallback.querySelectorAll('tbody tr')).toHaveLength(points.length);
});

it('CH-D-02 an empty bar chart shows the shared empty state', async () => {
  await render(BarChart, { points: [], title: 'No data', description: 'No points available' });

  expect(page.getByTestId('bar').elements()).toHaveLength(0);
  await expect.element(page.getByTestId('chart-empty')).toHaveTextContent('No chart data');
});

it('renders Y/X axis labels, zero baseline line and interactive readout on focus', async () => {
  await render(BarChart, {
    points,
    title: 'Daily cashflow',
    description: 'Net credits minus debits each day',
  });

  expect(page.getByTestId('bar-zero-line').elements()).toHaveLength(1);
  await expect.element(page.getByTestId('chart-y-axis')).toHaveTextContent('9,500');
  await expect.element(page.getByTestId('chart-y-axis')).toHaveTextContent('-2,500');
  await expect.element(page.getByTestId('chart-y-axis')).toHaveTextContent('0');
  await expect.element(page.getByTestId('chart-x-axis')).toHaveTextContent('27 Nov 2026');
  await expect.element(page.getByTestId('chart-x-axis')).toHaveTextContent('28 Nov 2026');

  const bars = page.getByTestId('bar').elements();
  (bars[0] as SVGRectElement).dispatchEvent(new FocusEvent('focus'));
  await expect.element(page.getByTestId('chart-readout')).toHaveTextContent('27 Nov 2026: -2,500');
});
