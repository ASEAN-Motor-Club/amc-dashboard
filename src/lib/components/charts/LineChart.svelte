<script lang="ts">
  import { lineCoordinates, type SeriesPoint } from '$lib/charts';

  let {
    points,
    title,
    description,
  }: { points: SeriesPoint[]; title: string; description: string } = $props();

  const coordinates = $derived(lineCoordinates(points, 320, 120, 4));
  const polyline = $derived(coordinates.map(({ x, y }) => `${x},${y}`).join(' '));
</script>

{#if points.length === 0}
  <p data-testid="chart-empty" class="py-8 text-center text-sm text-slate-400">
    No chart data yet.
  </p>
{:else}
  <svg
    data-testid="line-chart"
    role="img"
    viewBox="0 0 320 120"
    class="h-32 w-full"
    preserveAspectRatio="none"
  >
    <title>{title}</title>
    <desc>{description}</desc>
    <polyline
      data-testid="line-path"
      points={polyline}
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      vector-effect="non-scaling-stroke"
      class="text-emerald-400"
    />
    {#each coordinates as point, index (index)}
      <circle cx={point.x} cy={point.y} r="1.5" class="fill-emerald-300" />
    {/each}
  </svg>
{/if}
