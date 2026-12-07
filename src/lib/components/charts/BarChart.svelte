<script lang="ts">
  import { barRects, type SeriesPoint } from '$lib/charts';
  import { formatAmount, formatDate } from '$lib/format';

  let {
    points,
    title,
    description,
  }: { points: SeriesPoint[]; title: string; description: string } = $props();

  let activeIndex = $state<number | null>(null);

  const bars = $derived(barRects(points, 320, 120, 2));
  const values = $derived(points.map((point) => Number(point.value)));
  const yMin = $derived(points.length === 0 ? 0 : Math.min(0, ...values));
  const yMax = $derived(points.length === 0 ? 0 : Math.max(0, ...values));
  const showZero = $derived(yMin < 0 && yMax > 0);
  const baselineY = $derived(
    yMax === yMin ? 60 : Math.round(((yMax - 0) / (yMax - yMin)) * 120 * 100) / 100,
  );
  const zeroPercent = $derived(showZero ? Math.round((yMax / (yMax - yMin)) * 100) : null);
  const activeBar = $derived(activeIndex !== null ? (bars[activeIndex] ?? null) : null);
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
      {#if activeBar}
        {formatDate(activeBar.date)}: {formatAmount(activeBar.value)}
      {:else}
        <span class="text-fg-muted font-sans">Hover or focus a bar to inspect values</span>
      {/if}
    </p>

    <div class="flex gap-2">
      <div
        data-testid="chart-y-axis"
        class="text-fg-muted relative flex h-32 shrink-0 flex-col justify-between text-right font-mono text-[11px] tabular-nums"
        aria-hidden="true"
      >
        <span>{formatAmount(yMax)}</span>
        {#if showZero && zeroPercent !== null}
          <span class="absolute right-0 -translate-y-1/2" style={`top:${zeroPercent}%`}>0</span>
        {/if}
        <span>{formatAmount(yMin)}</span>
      </div>

      <div class="min-w-0 flex-1">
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
          <line
            data-testid="bar-zero-line"
            x1="0"
            y1={baselineY}
            x2="320"
            y2={baselineY}
            stroke="var(--rule-strong)"
            stroke-width="1"
            vector-effect="non-scaling-stroke"
          />
          {#each bars as bar, index (`${bar.date}:${index}`)}
            <rect
              data-testid="bar"
              x={bar.x}
              y={bar.y}
              width={bar.width}
              height={bar.height}
              tabindex="0"
              role="button"
              aria-label={`${formatDate(bar.date)}: ${formatAmount(bar.value)}`}
              class="cursor-pointer focus:outline-none {bar.value < 0
                ? 'chart-bar-neg'
                : 'chart-bar-pos'}"
              onmouseenter={() => (activeIndex = index)}
              onmouseleave={() => (activeIndex = null)}
              onfocus={() => (activeIndex = index)}
              onblur={() => (activeIndex = null)}
            >
              <title>{bar.date}: {bar.value}</title>
            </rect>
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
    <table class="sr-only" data-testid="bar-chart-data">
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
  .chart-bar-pos {
    fill: var(--ok);
    opacity: 0.85;
  }

  .chart-bar-pos:hover,
  .chart-bar-pos:focus {
    opacity: 1;
    stroke: var(--fg);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }

  .chart-bar-neg {
    fill: var(--danger);
    opacity: 0.85;
  }

  .chart-bar-neg:hover,
  .chart-bar-neg:focus {
    opacity: 1;
    stroke: var(--fg);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
</style>
