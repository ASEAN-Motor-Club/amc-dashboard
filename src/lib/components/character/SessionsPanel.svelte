<script lang="ts">
  import type { SessionsResponse } from '$lib/api/types/settings';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatDate } from '$lib/format';

  let { sessions }: { sessions: SessionsResponse } = $props();

  function formatDurationSeconds(seconds: number | null): string {
    if (seconds === null || seconds < 0) return '—';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hrs === 0) return `${mins}m`;
    return `${hrs}h ${mins}m`;
  }
</script>

<div class="space-y-6" data-testid="sessions-panel">
  <Card title={`Play Sessions · Last ${sessions.days} days`} testid="sessions-totals-card">
    <dl class="grid gap-4 text-sm sm:grid-cols-3">
      <div>
        <dt class="text-fg-muted">Recorded sessions</dt>
        <dd class="text-fg mt-0.5 font-mono font-medium tabular-nums" data-testid="sessions-count">
          {formatAmount(sessions.count)}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Verified play time</dt>
        <dd
          class="text-fg mt-0.5 font-mono font-medium tabular-nums"
          data-testid="sessions-total-time"
        >
          {formatDurationSeconds(sessions.total_seconds)}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Current status</dt>
        <dd class="mt-1">
          {#if sessions.sessions.some((s) => s.active)}
            <StatusBadge tone="ok" testid="session-active-badge">Session Active</StatusBadge>
          {:else}
            <StatusBadge tone="neutral">Offline</StatusBadge>
          {/if}
        </dd>
      </div>
    </dl>
  </Card>

  <Card title="Session Log" testid="sessions-table-card">
    {#if sessions.sessions.length === 0}
      <EmptyState testid="sessions-empty" message="No sessions recorded in this window." />
    {:else}
      <Table caption="Play sessions for the selected character">
        <thead>
          <tr>
            <th scope="col">Login</th>
            <th scope="col">Logout</th>
            <th scope="col">Duration</th>
            <th scope="col">Host</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {#each sessions.sessions as row (row.id)}
            <tr data-testid="session-row">
              <td>{row.login_at ? formatDate(row.login_at, true) : '—'}</td>
              <td>
                {#if row.active}
                  <span class="text-ok">Active now</span>
                {:else if row.logout_at}
                  {formatDate(row.logout_at, true)}
                {:else}
                  —
                {/if}
              </td>
              <td class="font-mono tabular-nums">{formatDurationSeconds(row.duration_seconds)}</td>
              <td class="text-fg-muted">{row.host || 'main'}</td>
              <td>
                {#if row.active}
                  <StatusBadge tone="ok">Active</StatusBadge>
                {:else if !row.plausible}
                  <StatusBadge tone="warn">Excluded (&gt;12h)</StatusBadge>
                {:else}
                  <StatusBadge tone="neutral">Closed</StatusBadge>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </Table>
    {/if}
  </Card>
</div>
