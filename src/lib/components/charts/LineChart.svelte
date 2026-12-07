<script lang="ts">
  import { lineCoordinates, seriesExtent, type SeriesPoint } from '$lib/charts';
  import { formatAmount, formatDate } from '$lib/format';

  let {
    points,
    title,
    description,
  }: { points: SeriesPoint[]; title: string; description: string } = $props();

  let activeIndex = $state<number | null>(null);

  const coordinates = $derived(lineCoordinates(points, 320, 120, 4));
  const polyline = $derived(coordinates.map(({ x, y }) => `${x},${y}`).join(' '));
  const extent = $derived(seriesExtent(points));
  const showZero = $derived(extent.min < 0 && extent.max > 0);
  const zeroPercent = $derived(
    showZero ? Math.round((extent.max / (extent.max - extent.min)) * 100) : null,
  );
  const activePoint = $derived(activeIndex !== null ? (points[activeIndex] ?? null) : null);
</script>

{#if points.length === 0}
  <p data-testid="chart-empty" class="state-empty">No chart data yet.</p>
{:else}
  <div class="space-y-2">
    <p
      data-testid="chart-readout"
      class="text-fg-secondary min-h-4 font-mono text-xs tabular-nums"
      aria-live="polite"
    >
      {#if activePoint}
        {formatDate(activePoint.date)}: {formatAmount(Number(activePoint.value))}
      {:else}
        <span class="text-fg-muted font-sans">Hover or focus a point to inspect values</span>
      {/if}
    </p>

    <div class="flex gap-2">
      <div
        data-testid="chart-y-axis"
        class="text-fg-muted relative flex h-32 shrink-0 flex-col justify-between text-right font-mono text-[11px] tabular-nums"
        aria-hidden="true"
      >
        <span>{formatAmount(extent.max)}</span>
        {#if showZero && zeroPercent !== null}
          <span class="absolute right-0 -translate-y-1/2" style={`top:${zeroPercent}%`}>0</span>
        {/if}
        <span>{formatAmount(extent.min)}</span>
      </div>

      <div class="min-w-0 flex-1">
        <svg
          data-testid="line-chart"
          role="img"
          aria-label={title}
          viewBox="0 0 320 120"
          class="h-32 w-full overflow-visible"
          preserveAspectRatio="none"
        >
          <title>{title}</title>
          <desc>{description}</desc>
          <polyline
            data-testid="line-path"
            points={polyline}
            fill="none"
            stroke="var(--ok)"
            stroke-width="2"
            vector-effect="non-scaling-stroke"
          />
          {#each coordinates as point, index (index)}
            {@const item = points[index]}
            <circle
              cx={point.x}
              cy={point.y}
              r={activeIndex === index ? '3.5' : '2'}
              tabindex="0"
              role="button"
              aria-label={item
                ? `${formatDate(item.date)}: ${formatAmount(Number(item.value))}`
                : undefined}
              class="chart-point cursor-pointer focus:outline-none"
              onmouseenter={() => (activeIndex = index)}
              onmouseleave={() => (activeIndex = null)}
              onfocus={() => (activeIndex = index)}
              onblur={() => (activeIndex = null)}
            />
          {/each}
        </svg>
        <div
          data-testid="chart-x-axis"
          class="text-fg-muted mt-1 flex justify-between font-mono text-[11px] tabular-nums"
          aria-hidden="true"
        >
          <span>{formatDate(points[0]!.date)}</span>
          {#if points.length > 1}
            <span>{formatDate(points[points.length - 1]!.date)}</span>
          {/if}
        </div>
      </div>
    </div>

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
        {#each points as point, index (`${point.date}:${index}`)}
          <tr>
            <td>{point.date}</td>
            <td>{point.value}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<style>
  .chart-point {
    fill: var(--ok);
  }

  .chart-point:hover,
  .chart-point:focus {
    fill: var(--accent);
  }
</style>
