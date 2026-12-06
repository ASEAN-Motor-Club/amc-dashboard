<script lang="ts">
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import JobList from '$lib/components/jobs/JobList.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatPercent } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  function subsidyRewardLabel(rewardType: string, value: number): string {
    if (rewardType === 'PERCENTAGE') {
      return `+${Math.round(value * 100)}%`;
    }
    return `+${formatAmount(value)} coins`;
  }
</script>

<svelte:head><title>Jobs · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Jobs"
    description="Server-wide active jobs, treasury boost, cargo subsidies, templates, and your delivery history."
  />

  {#if data.jobs.state === 'ok'}
    {@const jobsData = data.jobs.data}
    {@const treasuryMult = jobsData.treasury_multiplier ?? 1}
    {@const treasuryBal = jobsData.treasury_balance ?? 0}
    {@const treasuryEq = jobsData.treasury_equilibrium ?? 0}
    {@const subsidies = jobsData.subsidies ?? []}
    {@const templates = jobsData.templates ?? []}
    {@const crewJobs = jobsData.active.filter(
      (j) =>
        (j.active_workers?.length ?? 0) > 0 ||
        j.rp_mode ||
        j.template_name ||
        (j.escrowed_amount ?? 0) > 0,
    )}

    <CharacterScope
      characterGuid={jobsData.character_guid}
      characterName={jobsData.character_name}
    />

    <!-- Treasury Funding & Convoy Bonus Banner -->
    <Card testid="jobs-treasury-banner">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-sm font-semibold text-slate-100">Treasury Funding Status</h2>
            <StatusBadge
              tone={treasuryMult >= 1 ? 'ok' : 'warn'}
              testid="treasury-multiplier-badge"
            >
              {Math.round(treasuryMult * 100)}% payout scale
            </StatusBadge>
            {#if jobsData.convoy_bonus_enabled}
              <StatusBadge tone="info" testid="convoy-bonus-badge">
                Convoy Bonus +{formatPercent(jobsData.convoy_min_rate ?? 0.15)}–{formatPercent(
                  jobsData.convoy_max_rate ?? 0.25,
                )} ({jobsData.convoy_window_minutes ?? 15}m window)
              </StatusBadge>
            {/if}
          </div>
          <p class="text-xs text-slate-400">
            Treasury balance: <span class="font-medium text-slate-200 tabular-nums"
              >{formatAmount(treasuryBal)}</span
            >
            {#if treasuryEq > 0}
              · Target equilibrium: <span class="font-medium text-slate-200 tabular-nums"
                >{formatAmount(treasuryEq)}</span
              >
            {/if}
          </p>
        </div>
        <a
          href="/gov?tab=treasury"
          class="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          View Treasury →
        </a>
      </div>
    </Card>

    <JobList active={jobsData.active} history={jobsData.history} />

    {#if crewJobs.length > 0}
      <Card title="Active Crew & Job Flags" testid="jobs-crew-card">
        <div class="grid gap-3 sm:grid-cols-2">
          {#each crewJobs as job (job.id)}
            <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-sm">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-medium text-slate-100">{job.name ?? `Job ${job.id}`}</span>
                <div class="flex flex-wrap gap-1">
                  {#if job.rp_mode}
                    <StatusBadge tone="info">RP Mode</StatusBadge>
                  {/if}
                  {#if (job.escrowed_amount ?? 0) > 0}
                    <StatusBadge tone="ok">Ministry Funded</StatusBadge>
                  {/if}
                </div>
              </div>
              {#if job.template_name}
                <p class="mt-1 text-xs text-slate-400">Template: {job.template_name}</p>
              {/if}
              {#if (job.active_workers?.length ?? 0) > 0}
                <p class="mt-1 text-xs text-sky-300">
                  Working: {job.active_workers?.join(', ')} ({job.in_transit_count ?? 0} in transit)
                </p>
              {/if}
            </div>
          {/each}
        </div>
      </Card>
    {/if}

    <!-- Active Cargo Subsidies -->
    <Card title="Active Cargo Subsidies" testid="jobs-subsidies-card">
      {#if subsidies.length === 0}
        <EmptyState testid="subsidies-empty" message="No active cargo subsidy rules right now." />
      {:else}
        <Table caption="Active cargo subsidy rules">
          <thead>
            <tr>
              <th scope="col">Rule</th>
              <th scope="col">Bonus</th>
              <th scope="col">Cargos</th>
              <th scope="col">Route</th>
              <th scope="col">Conditions</th>
            </tr>
          </thead>
          <tbody>
            {#each subsidies as rule (rule.id)}
              <tr data-testid="subsidy-row">
                <td class="font-medium text-slate-100">{rule.name}</td>
                <td class="font-semibold text-emerald-300 tabular-nums">
                  {subsidyRewardLabel(rule.reward_type, rule.reward_value)}
                </td>
                <td class="text-slate-300">
                  {rule.cargos.length > 0 ? rule.cargos.join(', ') : 'Any cargo'}
                </td>
                <td class="text-xs text-slate-400">
                  {rule.sources.length > 0 ? rule.sources.join(', ') : 'Any'} →
                  {rule.destinations.length > 0 ? rule.destinations.join(', ') : 'Any'}
                </td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    {#if rule.requires_on_time}
                      <StatusBadge tone="warn">On-time</StatusBadge>
                    {/if}
                    {#if rule.scales_with_damage}
                      <StatusBadge tone="info">Damage-scaled</StatusBadge>
                    {/if}
                    {#if !rule.requires_on_time && !rule.scales_with_damage}
                      <span class="text-xs text-slate-500">Standard</span>
                    {/if}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </Table>
      {/if}
    </Card>

    <!-- Job Template Breakdown -->
    <Card title="Job Template Breakdown" testid="jobs-templates-card">
      {#if templates.length === 0}
        <EmptyState testid="templates-empty" message="No enabled job templates." />
      {:else}
        <Table caption="Enabled delivery job templates">
          <thead>
            <tr>
              <th scope="col">Template</th>
              <th scope="col">Qty</th>
              <th scope="col">Bonus Mult</th>
              <th scope="col">Completion</th>
              <th scope="col">Duration</th>
              <th scope="col">Score</th>
              <th scope="col">Completed / Expired</th>
            </tr>
          </thead>
          <tbody>
            {#each templates as tpl (tpl.id)}
              <tr data-testid="template-row">
                <td class="font-medium text-slate-100">
                  {tpl.name}
                  {#if tpl.rp_mode}
                    <StatusBadge tone="info" className="ml-1.5">RP</StatusBadge>
                  {/if}
                </td>
                <td class="tabular-nums">{formatAmount(tpl.default_quantity)}</td>
                <td class="tabular-nums">×{tpl.bonus_multiplier}</td>
                <td class="tabular-nums">{formatAmount(tpl.completion_bonus)}</td>
                <td class="tabular-nums">{tpl.duration_hours}h</td>
                <td class="tabular-nums">{tpl.success_score.toFixed(2)}</td>
                <td class="text-slate-400 tabular-nums">
                  {formatAmount(tpl.lifetime_completions)} / {formatAmount(
                    tpl.lifetime_expirations,
                  )}
                </td>
              </tr>
            {/each}
          </tbody>
        </Table>
      {/if}
    </Card>
  {:else}
    <FetchError
      state={data.jobs.state === 'error' ? 'error' : data.jobs.state}
      resource="jobs"
      status={data.jobs.state === 'error' ? data.jobs.status : undefined}
    />
  {/if}
</section>
