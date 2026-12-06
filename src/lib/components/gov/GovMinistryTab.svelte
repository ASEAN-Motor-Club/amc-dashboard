<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatCountdown, formatDate, progressPercent } from '$lib/format';
  import type { GovTreasuryResponse } from './types';

  let { treasury }: { treasury: GovTreasuryResponse | null } = $props();

  const term = $derived(treasury?.ministry_term ?? null);
  const elections = $derived(treasury?.recent_elections ?? []);

  function electionTone(phase: string): 'ok' | 'info' | 'warn' | 'neutral' {
    switch (phase) {
      case 'POLLING':
        return 'ok';
      case 'CANDIDACY':
        return 'info';
      case 'FINALIZED':
        return 'neutral';
      default:
        return 'warn';
    }
  }
</script>

<div class="space-y-6">
  {#if !treasury}
    <EmptyState
      testid="ministry-unavailable"
      message="Ministry and election records are not available right now."
    />
  {:else}
    <Card title="Active Ministry Term" testid="ministry-term-card">
      {#if !term}
        <div class="mt-3">
          <EmptyState testid="ministry-term-empty" message="No active ministry term right now." />
        </div>
      {:else}
        {@const spentPct = progressPercent(term.total_spent, term.initial_budget)}
        <div class="mt-4 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-xs tracking-wide text-slate-400 uppercase">Current Minister</p>
              <p data-testid="ministry-minister-name" class="mt-1 text-lg font-semibold">
                {term.minister_name}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <StatusBadge tone="ok" label="Active term" />
              <span class="text-xs text-slate-400">
                {formatDate(term.start_date)} – {formatDate(term.end_date)} ({formatCountdown(
                  term.end_date,
                )})
              </span>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-4">
            <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p class="text-xs text-slate-400">Initial Budget</p>
              <p class="mt-1 text-base font-semibold tabular-nums">
                {formatAmount(term.initial_budget)}
              </p>
            </div>
            <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p class="text-xs text-slate-400">Remaining Budget</p>
              <p class="mt-1 text-base font-semibold tabular-nums">
                {formatAmount(term.current_budget)}
              </p>
            </div>
            <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p class="text-xs text-slate-400">Total Spent</p>
              <p class="mt-1 text-base font-semibold tabular-nums">
                {formatAmount(term.total_spent)}
              </p>
            </div>
            <div class="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p class="text-xs text-slate-400">Jobs Created / Expired</p>
              <p class="mt-1 text-base font-semibold tabular-nums">
                {term.created_jobs_count} / {term.expired_jobs_count}
              </p>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-xs text-slate-400">
              <span>Budget utilization</span>
              <span class="tabular-nums">{spentPct}%</span>
            </div>
            <div class="mt-1.5 h-2 rounded bg-slate-800">
              <div
                class="h-2 rounded bg-sky-500"
                style={`width:${spentPct}%`}
                role="progressbar"
                aria-label="Ministry budget utilization"
                aria-valuemin={0}
                aria-valuenow={term.total_spent}
                aria-valuemax={term.initial_budget}
              ></div>
            </div>
          </div>
        </div>
      {/if}
    </Card>

    <Card title="Recent Ministry Elections" testid="ministry-elections-card">
      {#if elections.length === 0}
        <div class="mt-3">
          <EmptyState
            testid="ministry-elections-empty"
            message="No ministry elections recorded yet."
          />
        </div>
      {:else}
        <div class="mt-4 space-y-4">
          {#each elections as election (election.id)}
            <article
              data-testid="ministry-election"
              class="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="font-medium">Election #{election.id}</h3>
                  <StatusBadge tone={electionTone(election.phase)} label={election.phase} />
                </div>
                <p class="text-xs text-slate-400">
                  Candidacy ends {formatDate(election.candidacy_end_at, true)} · Poll ends
                  {formatDate(election.poll_end_at, true)}
                </p>
              </div>

              {#if election.winner_name}
                <p class="text-sm text-emerald-300">
                  Winner: <span class="font-semibold">{election.winner_name}</span>
                </p>
              {/if}

              {#if election.candidates.length === 0}
                <p class="text-xs text-slate-400">No candidates stood in this election.</p>
              {:else}
                <Table caption={`Candidates for Ministry Election #${election.id}`}>
                  <thead>
                    <tr>
                      <th scope="col">Candidate</th>
                      <th scope="col">Manifesto</th>
                      <th scope="col">Votes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each election.candidates as candidate (candidate.candidate_name)}
                      <tr>
                        <td class="font-medium">{candidate.candidate_name}</td>
                        <td class="text-slate-300">{candidate.manifesto || '—'}</td>
                        <td class="tabular-nums">{formatAmount(candidate.vote_count)}</td>
                      </tr>
                    {/each}
                  </tbody>
                </Table>
              {/if}
            </article>
          {/each}
        </div>
      {/if}
    </Card>
  {/if}
</div>
