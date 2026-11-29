<script lang="ts">
  import { barRects, type SeriesPoint } from '$lib/charts';

  let {
    points,
    title,
    description,
  }: { points: SeriesPoint[]; title: string; description: string } = $props();

  const bars = $derived(barRects(points, 320, 120, 2));
</script>

{#if points.length === 0}
  <p data-testid="chart-empty" class="py-8 text-center text-sm text-slate-400">
    No chart data yet.
  </p>
{:else}
  <svg
    data-testid="bar-chart"
    role="img"
    viewBox="0 0 320 120"
    class="h-32 w-full"
    preserveAspectRatio="none"
  >
    <title>{title}</title>
    <desc>{description}</desc>
    {#each bars as bar (bar.date)}
      <rect
        data-testid="bar"
        x={bar.x}
        y={bar.y}
        width={bar.width}
        height={bar.height}
        class={bar.value < 0 ? 'fill-rose-400' : 'fill-emerald-500'}
      >
        <title>{bar.date}: {bar.value}</title>
      </rect>
    {/each}
  </svg>
{/if}
