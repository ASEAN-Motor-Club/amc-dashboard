import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LineChart from './LineChart.svelte';

const points = [
  { date: '2026-11-26', value: '100' },
  { date: '2026-11-27', value: '300' },
  { date: '2026-11-28', value: '200' },
];

it('CH-D-01 line chart has an accessible title/desc and one vertex per point', async () => {
  await render(LineChart, {
    points,
    title: 'Bank balance',
    description: 'Daily closing balance over 30 days',
  });

  const svg = page.getByTestId('line-chart').elements()[0] as Element;
  expect(svg.querySelector('title')?.textContent).toBe('Bank balance');
  expect(svg.querySelector('desc')?.textContent).toContain('Daily closing balance');
  expect(svg.getAttribute('role')).toBe('img');
  expect(svg.getAttribute('aria-label')).toBe('Bank balance');
  const path = page.getByTestId('line-path').elements()[0] as Element;
  const vertices = (path.getAttribute('points') ?? '').trim().split(/\s+/);
  expect(vertices).toHaveLength(points.length);
});

it('A11Y-CHART-01 line chart carries a visually-hidden data table fallback', async () => {
  await render(LineChart, {
    points,
    title: 'Bank balance',
    description: 'Daily closing balance over 30 days',
  });

  const fallback = page.getByTestId('line-chart-data').elements()[0] as Element;
  expect(fallback.getAttribute('class')).toContain('sr-only');
  expect(fallback.querySelector('caption')?.textContent).toBe('Bank balance');
  const headers = [...fallback.querySelectorAll('th')].map((th) => th.textContent?.trim());
  expect(headers).toEqual(['Date', 'Value']);
  expect(
    [...fallback.querySelectorAll('th')].every((th) => th.getAttribute('scope') === 'col'),
  ).toBe(true);
  expect(fallback.querySelectorAll('tbody tr')).toHaveLength(points.length);
});

it('CH-D-01 an empty line chart explains itself instead of drawing NaN', async () => {
  await render(LineChart, { points: [], title: 'No data', description: 'No points available' });

  expect(page.getByTestId('line-path').elements()).toHaveLength(0);
  await expect.element(page.getByTestId('chart-empty')).toHaveTextContent('No chart data');
});

it('renders Y-axis, X-axis labels and updates interactive readout on focus', async () => {
  await render(LineChart, {
    points,
    title: 'Bank balance',
    description: 'Daily closing balance',
  });

  await expect.element(page.getByTestId('chart-y-axis')).toHaveTextContent('300');
  await expect.element(page.getByTestId('chart-y-axis')).toHaveTextContent('100');
  await expect.element(page.getByTestId('chart-x-axis')).toHaveTextContent('26 Nov 2026');
  await expect.element(page.getByTestId('chart-x-axis')).toHaveTextContent('28 Nov 2026');

  const circles = page.getByTestId('line-chart').elements()[0]!.querySelectorAll('circle');
  (circles[1] as SVGCircleElement).dispatchEvent(new FocusEvent('focus'));
  await expect.element(page.getByTestId('chart-readout')).toHaveTextContent('27 Nov 2026: 300');
});
