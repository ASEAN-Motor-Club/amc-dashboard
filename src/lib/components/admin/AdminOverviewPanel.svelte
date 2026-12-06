<script lang="ts">
  import { goto } from '$app/navigation';
  import type { AdminAuditResponse, AdminSummaryResponse } from '$lib/api/types/admin';
  import type { DashboardResult } from '$lib/server/api';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import Tabs from '$lib/components/ui/Tabs.svelte';
  import { formatAmount, formatDate } from '$lib/format';

  let {
    summary,
    audit,
    initialTab = 'overview',
    filters = { action: '', outcome: '', limit: 50 },
  }: {
    summary: DashboardResult<AdminSummaryResponse>;
    audit: DashboardResult<AdminAuditResponse>;
    initialTab?: 'overview' | 'audit';
    filters?: { action: string; outcome: string; limit: number };
  } = $props();

  let activeTab = $derived<'overview' | 'audit'>(initialTab);

  const TABS = [
    { id: 'overview', label: 'Overview & Alerts' },
    { id: 'audit', label: 'Audit Log' },
  ] as const;

  function handleTabChange(id: string): void {
    const next = id === 'audit' ? 'audit' : 'overview';
    activeTab = next;
    if (typeof window !== 'undefined') {
      const targetUrl = next === 'audit' ? '/admin?tab=audit' : '/admin';
      goto(targetUrl, { replaceState: true, noScroll: true, keepFocus: true }).catch(() => {});
    }
  }

  function alertTone(severity: string): 'info' | 'warn' | 'danger' | 'neutral' {
    if (severity === 'danger') return 'danger';
    if (severity === 'warn') return 'warn';
    if (severity === 'info') return 'info';
    return 'neutral';
  }

  function outcomeTone(outcome: string): 'ok' | 'danger' | 'warn' | 'neutral' {
    if (outcome === 'ok') return 'ok';
    if (outcome === 'error' || outcome === 'failed' || outcome === 'denied') return 'danger';
    return 'neutral';
  }
</script>

<div class="space-y-6">
  <Tabs tabs={TABS} bind:activeTab label="Admin overview tabs" onChange={handleTabChange} />

  {#if activeTab === 'overview'}
    {#if summary.state === 'ok'}
      {@const counts = summary.data.counts}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="admin-kpi-grid">
        <Card testid="admin-kpi-online">
          <p class="text-xs tracking-wide text-slate-400 uppercase">Online Players</p>
          <p class="mt-1 text-2xl font-semibold text-sky-300 tabular-nums">
            {counts.online_count === null ? 'Unavailable' : formatAmount(counts.online_count)}
          </p>
          <p class="mt-1 text-xs text-slate-400 tabular-nums">
            {formatAmount(counts.players_total)} total players · {formatAmount(
              counts.characters_total,
            )} characters
          </p>
        </Card>

        <Card testid="admin-kpi-incidents">
          <p class="text-xs tracking-wide text-slate-400 uppercase">Live Incidents</p>
          <p class="mt-1 text-2xl font-semibold text-amber-300 tabular-nums">
            {formatAmount(counts.active_bounties)} wanted
          </p>
          <p class="mt-1 text-xs text-slate-400 tabular-nums">
            {formatAmount(counts.active_rescues)} rescues · {formatAmount(counts.active_events)} active
            events
          </p>
        </Card>

        <Card testid="admin-kpi-moderation">
          <p class="text-xs tracking-wide text-slate-400 uppercase">Moderation & Audits</p>
          <p class="mt-1 text-2xl font-semibold text-slate-100 tabular-nums">
            {formatAmount(counts.muted_characters)} muted
          </p>
          <p class="mt-1 text-xs text-slate-400 tabular-nums">
            {formatAmount(counts.forced_names)} forced names · {formatAmount(
              counts.recent_audits_24h,
            )} audits (24h)
          </p>
        </Card>
      </div>

      <Card title="Operational Alerts" testid="admin-alerts-card">
        {#if summary.data.alerts.length === 0}
          <div class="mt-3">
            <EmptyState testid="admin-alerts-empty" message="No active operational alerts." />
          </div>
        {:else}
          <ul class="mt-3 space-y-2.5" data-testid="admin-alerts-list">
            {#each summary.data.alerts as alert (alert.id)}
              <li
                class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3"
              >
                <div class="space-y-1">
                  <div class="flex items-center gap-2">
                    <StatusBadge
                      tone={alertTone(alert.severity)}
                      label={alert.severity.toUpperCase()}
                    />
                    <span class="text-sm font-semibold text-slate-100">{alert.title}</span>
                  </div>
                  <p class="text-xs text-slate-400">{alert.detail}</p>
                </div>
                {#if alert.href}
                  <a
                    href={alert.href}
                    class="rounded-md border border-slate-700 px-3 py-1 text-xs font-medium text-sky-300 hover:bg-slate-800"
                  >
                    Open
                  </a>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </Card>
    {:else}
      <FetchError
        state={summary.state === 'error' ? 'error' : summary.state}
        resource="admin summary"
        status={summary.state === 'error' ? summary.status : undefined}
      />
    {/if}
  {:else}
    <Card title="Admin & Dashboard Audit Log" testid="admin-audit-card">
      <form method="get" action="/admin" class="mt-3 flex flex-wrap items-end gap-3">
        <input type="hidden" name="tab" value="audit" />
        <label class="space-y-1 text-xs text-slate-400">
          <span class="block">Action</span>
          <input
            type="text"
            name="action"
            value={filters.action}
            placeholder="e.g. admin_mute_player"
            class="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          />
        </label>

        <label class="space-y-1 text-xs text-slate-400">
          <span class="block">Outcome</span>
          <select
            name="outcome"
            value={filters.outcome}
            class="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          >
            <option value="">All</option>
            <option value="ok">ok</option>
            <option value="error">error</option>
          </select>
        </label>

        <label class="space-y-1 text-xs text-slate-400">
          <span class="block">Limit</span>
          <select
            name="limit"
            value={String(filters.limit)}
            class="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
          >
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
            <option value="200">200</option>
          </select>
        </label>

        <button
          type="submit"
          class="rounded-md bg-sky-500 px-3.5 py-1.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
        >
          Filter
        </button>
      </form>

      {#if audit.state === 'ok'}
        {#if audit.data.items.length === 0}
          <div class="mt-4">
            <EmptyState testid="admin-audit-empty" message="No matching audit entries." />
          </div>
        {:else}
          <div class="mt-4">
            <Table caption="Admin audit log entries" testid="admin-audit-table">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Action</th>
                  <th scope="col">Target</th>
                  <th scope="col">Outcome</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {#each audit.data.items as row (row.id)}
                  <tr data-testid="admin-audit-row">
                    <td class="text-xs text-slate-400">{formatDate(row.created_at, true)}</td>
                    <td class="text-sm font-medium text-slate-200">{row.actor_name}</td>
                    <td class="font-mono text-xs text-sky-300">{row.action}</td>
                    <td class="font-mono text-xs text-slate-300">
                      {row.target_kind
                        ? `${row.target_kind}:${row.target_id}`
                        : row.target_id || '—'}
                    </td>
                    <td>
                      <StatusBadge tone={outcomeTone(row.outcome)} label={row.outcome} />
                    </td>
                    <td class="max-w-xs truncate font-mono text-xs text-slate-400">
                      {JSON.stringify(row.detail)}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </Table>
          </div>
        {/if}
      {:else}
        <div class="mt-4">
          <FetchError
            state={audit.state === 'error' ? 'error' : audit.state}
            resource="audit log"
            status={audit.state === 'error' ? audit.status : undefined}
          />
        </div>
      {/if}
    </Card>
  {/if}
</div>
