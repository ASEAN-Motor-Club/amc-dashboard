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
  <p data-testid="chart-empty" class="state-empty">No chart data yet.</p>
{:else}
  <div class="space-y-2">
    <svg
      data-testid="line-chart"
      role="img"
      aria-label={title}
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

    <!-- Screen-reader fallback for the plotted values. -->
    <table class="sr-only" data-testid="line-chart-data">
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
