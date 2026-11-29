<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import GovChart from '$lib/components/gov/GovChart.svelte';
  import LineChart from '$lib/components/charts/LineChart.svelte';
  import { SERIES_DAYS } from '$lib/charts';
  import { formatAmount, formatDate } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Gov record · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <h1 class="text-2xl font-semibold">Gov record</h1>
  {#if data.gov.state === 'ok'}
    {@const gov = data.gov.data}
    <CharacterScope characterGuid={gov.character_guid} characterName={gov.character_name} />
    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <p class="text-xs tracking-wide text-slate-400 uppercase">Status</p>
      <p data-testid="gov-status" class="mt-2 text-lg font-medium">
        {gov.is_employee ? `Employee · level ${gov.level}` : 'Not currently an employee'}
      </p>
      <p data-testid="gov-contributions" class="mt-2 text-sm text-slate-400 tabular-nums">
        {formatAmount(gov.contributions)} lifetime contributions
      </p>
    </div>

    {#if data.series.state === 'ok'}
      <section
        data-testid="gov-series-chart"
        aria-label="Gov contribution series"
        class="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-lg font-semibold">Contributions over {data.days} days</h2>
          <nav aria-label="Gov series window" class="flex flex-wrap gap-2">
            {#each SERIES_DAYS as option (option)}
              <a
                href={`/dashboard/gov?days=${option}`}
                data-testid={`gov-series-${option}`}
                aria-current={option === data.days ? 'page' : undefined}
                class="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium {option ===
                data.days
                  ? 'bg-slate-700 text-slate-50'
                  : 'text-slate-300 hover:bg-slate-800'}"
              >
                {option} days
              </a>
            {/each}
          </nav>
        </div>
        <div class="mt-4">
          <LineChart
            points={data.series.data.points}
            title={`Gov contributions · ${data.days} days`}
            description="Daily government contributions over the selected window"
          />
        </div>
      </section>
    {/if}

    {#if !gov.is_employee}
      <p
        data-testid="gov-inactive"
        class="rounded-lg border border-amber-900 bg-amber-950/30 p-4 text-amber-200"
      >
        Your government role has expired. Your contributions are preserved.
      </p>
    {:else}
      <p class="text-sm text-slate-400">Role active until {formatDate(gov.until ?? '')}.</p>
    {/if}

    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 class="text-lg font-semibold">Monthly contributions</h2>
      <div class="mt-4"><GovChart monthly={gov.monthly} /></div>
      <table class="mt-4 w-full text-left text-sm" data-testid="gov-month-table">
        <tbody>
          {#each gov.monthly as month (month.month)}
            <tr class="border-t border-slate-800" data-testid="gov-month-row">
              <td class="p-2">{month.month}</td>
              <td class="p-2 tabular-nums">{formatAmount(month.contribution)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 class="text-lg font-semibold">Recent events</h2>
      {#each gov.recent as event (event.timestamp)}
        <p data-testid="gov-event" class="mt-2 text-sm text-slate-400">
          {formatDate(event.timestamp, true)} · {formatAmount(event.contribution)}
        </p>
      {/each}
    </div>
  {:else}
    <FetchError
      state={data.gov.state === 'error' ? 'error' : data.gov.state}
      resource="gov record"
      status={data.gov.state === 'error' ? data.gov.status : undefined}
    />
  {/if}
</section>
