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
  <p data-testid="chart-empty" class="state-empty">No chart data yet.</p>
{:else}
  <div class="space-y-2">
    <svg
      data-testid="bar-chart"
      role="img"
      aria-label={title}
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

    <!-- Screen-reader fallback for the plotted values. -->
    <table class="sr-only" data-testid="bar-chart-data">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Value</th>
        </tr>
      </thead>
      <tbody>
        {#each points as point (point.date)}
          <tr>
            <td>{point.date}</td>
            <td>{point.value}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
