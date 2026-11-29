/** Bar heights are derived only from the payload; no stored level is trusted. */
export function govBarHeight(contribution: number, max: number): number {
  if (max <= 0 || contribution <= 0) return 2;
  return Math.max(2, Math.round((contribution / max) * 100));
}
