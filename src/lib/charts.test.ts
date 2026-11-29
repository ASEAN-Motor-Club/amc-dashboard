import { describe, expect, it } from 'vitest';
import { barRects, lineCoordinates, parseSeriesDays, seriesExtent } from './charts';

const points = [
  { date: '2026-11-26', value: '100' },
  { date: '2026-11-27', value: '300' },
  { date: '2026-11-28', value: '200' },
];

describe('SVG chart geometry (CH-D-01)', () => {
  it('CH-D-03 only 30, 90 and 365 day ranges are accepted', () => {
    expect(parseSeriesDays(null)).toBe(30);
    expect(parseSeriesDays('7')).toBe(30);
    expect(parseSeriesDays('90')).toBe(90);
    expect(parseSeriesDays('365')).toBe(365);
  });

  it('CH-D-01 line coordinates span the full width with payload-derived y values', () => {
    const coords = lineCoordinates(points, 100, 50, 0);
    expect(coords.map((c) => c.x)).toEqual([0, 50, 100]);
    expect(coords.map((c) => c.y)).toEqual([50, 0, 25]);
  });

  it('CH-D-01 a flat series is drawn on the midline instead of dividing by zero', () => {
    const flat = points.map((p) => ({ ...p, value: '5' }));
    expect(lineCoordinates(flat, 100, 50, 0).map((c) => c.y)).toEqual([25, 25, 25]);
  });

  it('CH-D-01 empty and single-point series stay inside the viewBox', () => {
    expect(lineCoordinates([], 100, 50, 0)).toEqual([]);
    expect(lineCoordinates([points[0]!], 100, 50, 4)).toEqual([{ x: 50, y: 25 }]);
  });

  it('CH-D-01 seriesExtent reports min and max, defaulting to zero', () => {
    expect(seriesExtent(points)).toEqual({ min: 100, max: 300 });
    expect(seriesExtent([])).toEqual({ min: 0, max: 0 });
  });

  it('CH-D-02 bars use a zero baseline and support negative cashflow', () => {
    const bars = barRects(
      [
        { date: 'a', value: '-2500' },
        { date: 'b', value: '9500' },
      ],
      100,
      100,
      0,
    );
    expect(bars).toHaveLength(2);
    expect(bars[0]!.value).toBe(-2_500);
    expect(bars[0]!.y).toBeGreaterThan(bars[1]!.y);
    expect(bars.every((bar) => bar.height >= 0)).toBe(true);
  });
});
