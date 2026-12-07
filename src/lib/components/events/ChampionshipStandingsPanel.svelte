<script lang="ts">
  import type {
    ChampionshipPersonalStanding,
    ChampionshipSummary,
    ChampionshipTeamStanding,
  } from '$lib/api/types/events';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Table from '$lib/components/ui/Table.svelte';

  let {
    championships,
    selectedId = null,
    personalStandings = [],
    teamStandings = [],
    loading = false,
    error = null,
    onSelect,
  }: {
    championships: readonly ChampionshipSummary[];
    selectedId?: number | null;
    personalStandings?: readonly ChampionshipPersonalStanding[];
    teamStandings?: readonly ChampionshipTeamStanding[];
    loading?: boolean;
    error?: string | null;
    onSelect: (championshipId: number) => void;
  } = $props();

  const selectedChampionship = $derived(
    championships.find((champ) => champ.id === selectedId) ?? null,
  );
</script>

{#if championships.length === 0}
  <EmptyState testid="championships-empty" message="No championships available yet." />
{:else}
  <div class="space-y-6" data-testid="championships-panel">
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each championships as champ (champ.id)}
        {@const active = champ.id === selectedId}
        <button
          type="button"
          data-testid={`championship-select-${champ.id}`}
          aria-pressed={active}
          onclick={() => onSelect(champ.id)}
          class="border-l-2 p-4 text-left transition {active
            ? 'border-accent bg-active'
            : 'border-rule bg-panel hover:border-rule-strong hover:bg-hover'}"
        >
          <p class="font-display text-fg font-semibold">{champ.name}</p>
          {#if champ.description}
            <p class="text-fg-muted mt-1 line-clamp-2 text-xs">{champ.description}</p>
          {/if}
          {#if champ.event_count !== undefined}
            <p class="text-fg-muted mt-2 font-mono text-xs tabular-nums">
              {champ.event_count} scheduled {champ.event_count === 1 ? 'event' : 'events'}
            </p>
          {/if}
        </button>
      {/each}
    </div>

    {#if selectedChampionship}
      <Card testid="championship-standings-card" title={`${selectedChampionship.name} Standings`}>
        {#if loading}
          <p class="text-fg-muted mt-2 text-sm" role="status">Loading championship standings…</p>
        {:else if error}
          <p class="state-error mt-3" role="alert">{error}</p>
        {:else}
          <div class="mt-4 grid gap-6 lg:grid-cols-2">
            <div class="space-y-2">
              <h3 class="font-display text-fg-secondary text-sm font-semibold">
                Personal Standings
              </h3>
              {#if personalStandings.length === 0}
                <EmptyState
                  testid="championship-personal-empty"
                  message="No personal championship points recorded yet."
                />
              {:else}
                <Table
                  caption={`${selectedChampionship.name} personal standings`}
                  testid="championship-personal-table"
                >
                  <thead>
                    <tr>
                      <th scope="col">Pos</th>
                      <th scope="col">Driver</th>
                      <th scope="col">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each personalStandings as row, idx (`${row.player_id}-${idx}`)}
                      <tr>
                        <td class="text-fg-muted font-mono tabular-nums">#{idx + 1}</td>
                        <td class="text-fg font-medium">{row.character_name}</td>
                        <td class="text-accent font-mono font-semibold tabular-nums"
                          >{row.total_points}</td
                        >
                      </tr>
                    {/each}
                  </tbody>
                </Table>
              {/if}
            </div>

            <div class="space-y-2">
              <h3 class="font-display text-fg-secondary text-sm font-semibold">Team Standings</h3>
              {#if teamStandings.length === 0}
                <EmptyState
                  testid="championship-team-empty"
                  message="No team championship points recorded yet."
                />
              {:else}
                <Table
                  caption={`${selectedChampionship.name} team standings`}
                  testid="championship-team-table"
                >
                  <thead>
                    <tr>
                      <th scope="col">Pos</th>
                      <th scope="col">Team</th>
                      <th scope="col">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each teamStandings as row, idx (`${row.team_id ?? idx}`)}
                      <tr>
                        <td class="text-fg-muted font-mono tabular-nums">#{idx + 1}</td>
                        <td class="text-fg font-medium">
                          {#if row.team_tag}
                            <span class="text-fg-muted mr-1.5 font-mono text-xs"
                              >[{row.team_tag}]</span
                            >
                          {/if}
                          {row.team_name ?? 'Unknown Team'}
                        </td>
                        <td class="text-accent font-mono font-semibold tabular-nums"
                          >{row.total_points}</td
                        >
                      </tr>
                    {/each}
                  </tbody>
                </Table>
              {/if}
            </div>
          </div>
        {/if}
      </Card>
    {/if}
  </div>
{/if}
