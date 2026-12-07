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
        <div class="mt-4 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-fg-muted text-xs">Current minister</p>
              <p
                data-testid="ministry-minister-name"
                class="font-display text-fg mt-1 text-lg font-semibold"
              >
                {term.minister_name}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <StatusBadge tone="ok" label="Active term" />
              <span class="text-fg-muted font-mono text-xs tabular-nums">
                {formatDate(term.start_date)} – {formatDate(term.end_date)} ({formatCountdown(
                  term.end_date,
                )})
              </span>
            </div>
          </div>

          <div
            class="metric-strip divide-rule grid-cols-2 divide-y sm:grid-cols-4 sm:divide-x sm:divide-y-0"
          >
            <div class="p-3.5">
              <p class="text-fg-muted text-xs">Initial budget</p>
              <p class="text-fg mt-1 font-mono text-base font-semibold tabular-nums">
                {formatAmount(term.initial_budget)}
              </p>
            </div>
            <div class="p-3.5">
              <p class="text-fg-muted text-xs">Remaining budget</p>
              <p class="text-fg mt-1 font-mono text-base font-semibold tabular-nums">
                {formatAmount(term.current_budget)}
              </p>
            </div>
            <div class="p-3.5">
              <p class="text-fg-muted text-xs">Total spent</p>
              <p class="text-fg mt-1 font-mono text-base font-semibold tabular-nums">
                {formatAmount(term.total_spent)}
              </p>
            </div>
            <div class="p-3.5">
              <p class="text-fg-muted text-xs">Jobs created / expired</p>
              <p class="text-fg mt-1 font-mono text-base font-semibold tabular-nums">
                {term.created_jobs_count} / {term.expired_jobs_count}
              </p>
            </div>
          </div>

          <div>
            <div class="text-fg-muted flex justify-between text-xs">
              <span>Budget utilization</span>
              <span class="font-mono tabular-nums">{spentPct}%</span>
            </div>
            <div class="bg-sunk mt-1.5 h-2">
              <div
                class="bg-accent h-2"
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
        <div class="divide-rule mt-4 divide-y">
          {#each elections as election (election.id)}
            <article data-testid="ministry-election" class="space-y-3 py-4 first:pt-0 last:pb-0">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="font-display text-fg font-medium">Election #{election.id}</h3>
                  <StatusBadge tone={electionTone(election.phase)} label={election.phase} />
                </div>
                <p class="text-fg-muted font-mono text-xs tabular-nums">
                  Candidacy ends {formatDate(election.candidacy_end_at, true)} · Poll ends
                  {formatDate(election.poll_end_at, true)}
                </p>
              </div>

              {#if election.winner_name}
                <p class="border-ok text-ok border-l-2 pl-3 text-sm">
                  Winner: <span class="font-semibold">{election.winner_name}</span>
                </p>
              {/if}

              {#if election.candidates.length === 0}
                <p class="text-fg-muted text-xs">No candidates stood in this election.</p>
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
                        <td class="text-fg font-medium">{candidate.candidate_name}</td>
                        <td class="text-fg-secondary">{candidate.manifesto || '—'}</td>
                        <td class="font-mono tabular-nums">{formatAmount(candidate.vote_count)}</td>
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
