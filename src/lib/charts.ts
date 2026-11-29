/** Dependency-free SVG chart geometry. Deterministic, so SSR matches client. */
import type { SeriesPoint } from './types';

export type { SeriesPoint, SeriesResponse } from './types';

export const SERIES_DAYS = [30, 90, 365] as const;
export type SeriesDays = (typeof SERIES_DAYS)[number];

export function parseSeriesDays(raw: string | null): SeriesDays {
  const value = Number(raw);
  return SERIES_DAYS.find((day) => day === value) ?? 30;
}

export function seriesExtent(points: SeriesPoint[]): { min: number; max: number } {
  if (points.length === 0) return { min: 0, max: 0 };
  let min = Infinity;
  let max = -Infinity;
  for (const point of points) {
    const value = Number(point.value);
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { min, max };
}

export interface Point {
  x: number;
  y: number;
}

const round = (value: number): number => Math.round(value * 100) / 100;

export function lineCoordinates(
  points: SeriesPoint[],
  width = 320,
  height = 120,
  pad = 4,
): Point[] {
  if (points.length === 0) return [];
  const { min, max } = seriesExtent(points);
  const usableWidth = width - 2 * pad;
  const usableHeight = height - 2 * pad;
  return points.map((point, index) => ({
    x: round(points.length === 1 ? width / 2 : pad + (index / (points.length - 1)) * usableWidth),
    y: round(
      max === min ? height / 2 : pad + ((max - Number(point.value)) / (max - min)) * usableHeight,
    ),
  }));
}

export interface BarRect extends Point {
  width: number;
  height: number;
  value: number;
  date: string;
}

/** Bars grow from a zero baseline, which keeps negative cashflow honest. */
export function barRects(points: SeriesPoint[], width = 320, height = 120, gap = 2): BarRect[] {
  if (points.length === 0) return [];
  const values = points.map((point) => Number(point.value));
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const barWidth = Math.max(1, (width - gap * (points.length - 1)) / points.length);
  const baseline = max === min ? height / 2 : ((max - 0) / (max - min)) * height;
  return points.map((point, index) => {
    const valueY = max === min ? height / 2 : ((max - Number(point.value)) / (max - min)) * height;
    return {
      x: round(index * (barWidth + gap)),
      y: round(Math.min(valueY, baseline)),
      width: round(barWidth),
      height: round(Math.abs(valueY - baseline)),
      value: Number(point.value),
      date: point.date,
    };
  });
}
