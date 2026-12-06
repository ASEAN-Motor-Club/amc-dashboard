<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type {
    AdminCargoResponse,
    AdminPlayerDetailResponse,
    AdminPlayersResponse,
  } from '$lib/api/types/admin';
  import type { DashboardResult } from '$lib/server/api';
  import { adminErrorMessage } from '$lib/components/admin/adminServer';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount } from '$lib/format';

  export interface PlayerActionResult {
    action?: string;
    ok?: boolean;
    error?: string;
    message?: string;
    cargo?: AdminCargoResponse;
  }

  let {
    players,
    selectedDetail = null,
    query = '',
    actionResult = null,
  }: {
    players: DashboardResult<AdminPlayersResponse>;
    selectedDetail?: DashboardResult<AdminPlayerDetailResponse> | null;
    query?: string;
    actionResult?: PlayerActionResult | null;
  } = $props();

  let busy = $state(false);
  let muteMinutes = $state('');
  let muteReason = $state('');
  let forcedNameInput = $state('');
  let tpMode = $state<'point' | 'coords'>('point');
  let tpPointName = $state('');
  let tpX = $state('');
  let tpY = $state('');
  let tpZ = $state('');
  let wantedStars = $state('1');

  interface PendingConfirm {
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'danger' | 'primary';
    formId: string;
  }

  let confirmOpen = $state(false);
  let pendingConfirm = $state<PendingConfirm | null>(null);
  let confirmedFormId = $state<string | null>(null);

  function askConfirm(spec: PendingConfirm): void {
    pendingConfirm = spec;
    confirmOpen = true;
  }

  function submitConfirmed(): void {
    if (!pendingConfirm) return;
    const formEl = document.getElementById(pendingConfirm.formId) as HTMLFormElement | null;
    confirmedFormId = pendingConfirm.formId;
    confirmOpen = false;
    formEl?.requestSubmit();
  }

  function guardEnterConfirm(event: SubmitEvent, spec: PendingConfirm): void {
    if (confirmedFormId === spec.formId) {
      confirmedFormId = null;
      return;
    }
    event.preventDefault();
    askConfirm(spec);
  }

  const handleActionEnhance: SubmitFunction = () => {
    busy = true;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        busy = false;
      }
    };
  };

  function detailUrl(targetId: number): string {
    const q = query.trim();
    return q
      ? `/admin/players?q=${encodeURIComponent(q)}&selected=${targetId}`
      : `/admin/players?selected=${targetId}`;
  }
</script>

<div class="space-y-6">
  <Card title="Player Search" testid="admin-players-search-card">
    <form method="get" action="/admin/players" class="mt-3 flex flex-wrap items-center gap-3">
      <input
        type="search"
        name="q"
        value={query}
        placeholder="Search by player ID, Discord name, character name, or GUID…"
        aria-label="Search players"
        class="min-w-72 flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
      />
      <button
        type="submit"
        class="rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
      >
        Search
      </button>
    </form>
  </Card>

  {#if actionResult?.error}
    <div role="alert" data-testid="admin-player-action-error" class="state-error">
      {adminErrorMessage(actionResult.error)}
    </div>
  {:else if actionResult?.ok && actionResult.message}
    <div
      role="status"
      data-testid="admin-player-action-success"
      class="rounded-md border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
    >
      {actionResult.message}
    </div>
  {/if}

  {#if players.state === 'ok'}
    <Card title="Players ({players.data.items.length})" testid="admin-players-list-card">
      {#if players.data.items.length === 0}
        <div class="mt-3">
          <EmptyState testid="admin-players-empty" message="No players matched that query." />
        </div>
      {:else}
        <div class="mt-3">
          <Table caption="Admin player search results" testid="admin-players-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Discord / Forced Name</th>
                <th scope="col">Characters</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {#each players.data.items as item (item.target_id)}
                <tr data-testid="admin-player-row">
                  <td class="font-mono text-xs text-slate-300">{item.unique_id}</td>
                  <td>
                    <div class="text-sm font-medium text-slate-100">
                      {item.discord_name ?? `Player #${item.unique_id}`}
                    </div>
                    {#if item.forced_name}
                      <div class="text-xs text-amber-300">Forced: {item.forced_name}</div>
                    {/if}
                  </td>
                  <td class="text-xs text-slate-300">
                    {item.characters.map((c) => c.name).join(', ') || '—'}
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      <StatusBadge
                        tone={item.online === true
                          ? 'ok'
                          : item.online === false
                            ? 'neutral'
                            : 'warn'}
                        label={item.online === true
                          ? 'Online'
                          : item.online === false
                            ? 'Offline'
                            : 'Mod N/A'}
                      />
                      {#if item.muted}
                        <StatusBadge tone="danger" label="Muted" />
                      {/if}
                      {#if item.admin}
                        <StatusBadge tone="info" label="Admin" />
                      {/if}
                    </div>
                  </td>
                  <td>
                    <a
                      href={detailUrl(item.target_id)}
                      data-testid={`inspect-player-${item.target_id}`}
                      class="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-slate-800"
                    >
                      Inspect
                    </a>
                  </td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    </Card>
  {:else}
    <FetchError
      state={players.state === 'error' ? 'error' : players.state}
      resource="player list"
      status={players.state === 'error' ? players.status : undefined}
    />
  {/if}

  {#if selectedDetail}
    {#if selectedDetail.state === 'ok'}
      {@const detail = selectedDetail.data}
      <Card
        title="Moderation Drawer · {detail.discord_name ?? `Player #${detail.target_id}`}"
        testid="admin-player-detail-card"
      >
        <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span class="font-mono">ID: {detail.target_id}</span>
          <StatusBadge
            tone={detail.online === true ? 'ok' : detail.online === false ? 'neutral' : 'warn'}
            label={detail.online === true
              ? 'Online'
              : detail.online === false
                ? 'Offline'
                : 'Mod N/A'}
          />
          {#if detail.muted}
            <StatusBadge tone="danger" label="Muted" />
          {/if}
          {#if detail.forced_name}
            <StatusBadge tone="warn" label={`Forced: ${detail.forced_name}`} />
          {/if}
          {#if detail.suspect}
            <StatusBadge tone="danger" label="Suspect" />
          {/if}
        </div>

        <div class="mt-4">
          <Table caption="Player characters" testid="admin-player-chars-table">
            <thead>
              <tr>
                <th scope="col">Character</th>
                <th scope="col">GUID</th>
                <th scope="col">Flags</th>
              </tr>
            </thead>
            <tbody>
              {#each detail.characters as ch (ch.id)}
                <tr>
                  <td class="text-sm font-medium text-slate-100">
                    {ch.name}
                    {#if ch.custom_name}
                      <span class="block text-xs text-slate-400">{ch.custom_name}</span>
                    {/if}
                  </td>
                  <td class="font-mono text-xs text-slate-400">{ch.guid ?? '—'}</td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      <StatusBadge
                        tone={ch.online === true ? 'ok' : ch.online === false ? 'neutral' : 'warn'}
                        label={ch.online === true
                          ? 'Online'
                          : ch.online === false
                            ? 'Offline'
                            : 'Mod N/A'}
                      />
                      {#if ch.no_teleport}
                        <StatusBadge tone="warn" label="No-TP" />
                      {/if}
                      {#if ch.rp_mode}
                        <StatusBadge tone="info" label="RP" />
                      {/if}
                      {#if ch.gov_employee}
                        <StatusBadge tone="info" label="Gov" />
                      {/if}
                      {#if ch.police_on_duty}
                        <StatusBadge tone="info" label="Police" />
                      {/if}
                      {#if ch.jailed}
                        <StatusBadge tone="danger" label="Jailed" />
                      {/if}
                      {#if ch.wanted}
                        <StatusBadge tone="danger" label={`Wanted ${ch.wanted.stars}★`} />
                      {/if}
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>

        <div class="mt-6 grid gap-4 md:grid-cols-2">
          <!-- Mute / Unmute -->
          <div class="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <h3 class="text-sm font-semibold text-slate-100">Mute Moderation</h3>
            <form
              id="admin-mute-form"
              method="post"
              action="?/mute"
              use:enhance={handleActionEnhance}
              class="space-y-2"
            >
              <input type="hidden" name="target_id" value={detail.target_id} />
              <label class="block text-xs text-slate-400">
                Duration (minutes, blank = permanent)
                <input
                  type="number"
                  min="1"
                  max="525600"
                  name="duration_minutes"
                  bind:value={muteMinutes}
                  class="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
                />
              </label>
              <label class="block text-xs text-slate-400">
                Reason
                <input
                  type="text"
                  name="reason"
                  bind:value={muteReason}
                  maxlength="200"
                  class="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
                />
              </label>
              <div class="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  data-testid="admin-mute-btn"
                  onclick={() =>
                    askConfirm({
                      title: 'Mute player?',
                      description: muteMinutes.trim()
                        ? `Mute player #${detail.target_id} for ${muteMinutes.trim()} minute(s).`
                        : `Permanently mute player #${detail.target_id}.`,
                      confirmLabel: 'Mute',
                      tone: 'danger',
                      formId: 'admin-mute-form',
                    })}
                  class="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  Mute
                </button>

                <button
                  type="button"
                  disabled={busy}
                  data-testid="admin-unmute-btn"
                  onclick={() =>
                    askConfirm({
                      title: 'Unmute player?',
                      description: `Clear persisted mute for player #${detail.target_id}.`,
                      confirmLabel: 'Unmute',
                      tone: 'primary',
                      formId: 'admin-unmute-form',
                    })}
                  class="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                >
                  Unmute
                </button>
              </div>
            </form>
            <form
              id="admin-unmute-form"
              method="post"
              action="?/unmute"
              use:enhance={handleActionEnhance}
              class="hidden"
            >
              <input type="hidden" name="target_id" value={detail.target_id} />
            </form>
          </div>

          <!-- Force Rename / Clear Name -->
          <div class="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <h3 class="text-sm font-semibold text-slate-100">Forced Name Lock</h3>
            <form
              id="admin-rename-form"
              method="post"
              action="?/forceRename"
              onsubmit={(e) => {
                if (!forcedNameInput.trim()) {
                  e.preventDefault();
                  return;
                }
                guardEnterConfirm(e, {
                  title: 'Force rename player?',
                  description: `Lock player #${detail.target_id} to "${forcedNameInput.trim()}".`,
                  confirmLabel: 'Force Rename',
                  tone: 'danger',
                  formId: 'admin-rename-form',
                });
              }}
              use:enhance={handleActionEnhance}
              class="space-y-2"
            >
              <input type="hidden" name="target_id" value={detail.target_id} />
              <label class="block text-xs text-slate-400">
                New Forced Name (1–32 chars)
                <input
                  type="text"
                  name="name"
                  maxlength="32"
                  bind:value={forcedNameInput}
                  class="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
                />
              </label>
              <div class="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy || !forcedNameInput.trim()}
                  data-testid="admin-force-rename-btn"
                  onclick={() =>
                    askConfirm({
                      title: 'Force rename player?',
                      description: `Lock player #${detail.target_id} to "${forcedNameInput.trim()}".`,
                      confirmLabel: 'Force Rename',
                      tone: 'danger',
                      formId: 'admin-rename-form',
                    })}
                  class="rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  Force Rename
                </button>
                <button
                  type="button"
                  disabled={busy}
                  data-testid="admin-clear-name-btn"
                  onclick={() =>
                    askConfirm({
                      title: 'Clear forced name?',
                      description: `Remove forced name lock on player #${detail.target_id}.`,
                      confirmLabel: 'Clear Name',
                      tone: 'primary',
                      formId: 'admin-clear-name-form',
                    })}
                  class="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                >
                  Clear Name
                </button>
              </div>
            </form>
            <form
              id="admin-clear-name-form"
              method="post"
              action="?/clearName"
              use:enhance={handleActionEnhance}
              class="hidden"
            >
              <input type="hidden" name="target_id" value={detail.target_id} />
            </form>
          </div>

          <!-- Teleport -->
          <div class="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <h3 class="text-sm font-semibold text-slate-100">Admin Teleport</h3>
            <div class="flex gap-2 text-xs">
              <button
                type="button"
                onclick={() => (tpMode = 'point')}
                class="rounded px-2.5 py-1 {tpMode === 'point'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'}"
              >
                Teleport Point
              </button>
              <button
                type="button"
                onclick={() => (tpMode = 'coords')}
                class="rounded px-2.5 py-1 {tpMode === 'coords'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'}"
              >
                Coordinates
              </button>
            </div>
            <form
              id="admin-teleport-form"
              method="post"
              action="?/teleport"
              onsubmit={(e) =>
                guardEnterConfirm(e, {
                  title: 'Teleport player?',
                  description: `Teleport online player #${detail.target_id} to ${tpMode === 'point' ? tpPointName || 'point' : `${tpX}, ${tpY}, ${tpZ}`}.`,
                  confirmLabel: 'Teleport',
                  tone: 'primary',
                  formId: 'admin-teleport-form',
                })}
              use:enhance={handleActionEnhance}
              class="space-y-2"
            >
              <input type="hidden" name="target_id" value={detail.target_id} />
              <input type="hidden" name="mode" value={tpMode} />
              {#if tpMode === 'point'}
                <label class="block text-xs text-slate-400">
                  Public Point Name
                  <input
                    type="text"
                    name="point_name"
                    bind:value={tpPointName}
                    placeholder="e.g. Harbor"
                    class="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
                  />
                </label>
              {:else}
                <div class="grid grid-cols-3 gap-2">
                  <label class="block text-xs text-slate-400">
                    X
                    <input
                      type="number"
                      step="any"
                      name="x"
                      bind:value={tpX}
                      class="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100"
                    />
                  </label>
                  <label class="block text-xs text-slate-400">
                    Y
                    <input
                      type="number"
                      step="any"
                      name="y"
                      bind:value={tpY}
                      class="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100"
                    />
                  </label>
                  <label class="block text-xs text-slate-400">
                    Z
                    <input
                      type="number"
                      step="any"
                      name="z"
                      bind:value={tpZ}
                      class="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100"
                    />
                  </label>
                </div>
              {/if}
              <button
                type="button"
                disabled={busy}
                data-testid="admin-teleport-btn"
                onclick={() =>
                  askConfirm({
                    title: 'Teleport player?',
                    description: `Teleport online player #${detail.target_id} to ${tpMode === 'point' ? tpPointName || 'point' : `${tpX}, ${tpY}, ${tpZ}`}.`,
                    confirmLabel: 'Teleport',
                    tone: 'primary',
                    formId: 'admin-teleport-form',
                  })}
                class="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
              >
                Teleport
              </button>
            </form>
          </div>

          <!-- No-Teleport & Wanted -->
          <div class="space-y-4 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <div>
              <h3 class="text-sm font-semibold text-slate-100">No-Teleport Flag</h3>
              <div class="mt-2 flex flex-wrap gap-2">
                <form
                  id="admin-noteleport-on-form"
                  method="post"
                  action="?/noteleport"
                  use:enhance={handleActionEnhance}
                >
                  <input type="hidden" name="target_id" value={detail.target_id} />
                  <input type="hidden" name="enabled" value="true" />
                  <button
                    type="button"
                    disabled={busy}
                    data-testid="admin-noteleport-lock-btn"
                    onclick={() =>
                      askConfirm({
                        title: 'Enable No-Teleport lock?',
                        description: `Block teleport/respawn RPCs for player #${detail.target_id}.`,
                        confirmLabel: 'Enable Lock',
                        tone: 'danger',
                        formId: 'admin-noteleport-on-form',
                      })}
                    class="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                  >
                    Enable No-Teleport
                  </button>
                </form>

                <form
                  id="admin-noteleport-off-form"
                  method="post"
                  action="?/noteleport"
                  use:enhance={handleActionEnhance}
                >
                  <input type="hidden" name="target_id" value={detail.target_id} />
                  <input type="hidden" name="enabled" value="false" />
                  <button
                    type="button"
                    disabled={busy}
                    data-testid="admin-noteleport-unlock-btn"
                    onclick={() =>
                      askConfirm({
                        title: 'Disable No-Teleport lock?',
                        description: `Clear manual no-teleport flag for player #${detail.target_id}.`,
                        confirmLabel: 'Disable Lock',
                        tone: 'primary',
                        formId: 'admin-noteleport-off-form',
                      })}
                    class="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                  >
                    Disable No-Teleport
                  </button>
                </form>
              </div>
            </div>

            <div class="border-t border-slate-800 pt-3">
              <h3 class="text-sm font-semibold text-slate-100">Wanted Stars (0–5)</h3>
              <form
                id="admin-wanted-form"
                method="post"
                action="?/wanted"
                use:enhance={handleActionEnhance}
                class="mt-2 flex flex-wrap items-center gap-2"
              >
                <input type="hidden" name="target_id" value={detail.target_id} />
                <select
                  name="stars"
                  bind:value={wantedStars}
                  aria-label="Wanted stars"
                  class="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
                >
                  <option value="0">0 ★ (Clear Wanted)</option>
                  <option value="1">1 ★</option>
                  <option value="2">2 ★</option>
                  <option value="3">3 ★</option>
                  <option value="4">4 ★</option>
                  <option value="5">5 ★</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  data-testid="admin-wanted-btn"
                  onclick={() =>
                    askConfirm({
                      title:
                        wantedStars === '0'
                          ? 'Clear wanted status?'
                          : `Set ${wantedStars}★ wanted?`,
                      description: `Apply wanted stars=${wantedStars} to player #${detail.target_id}.`,
                      confirmLabel: 'Apply Wanted',
                      tone: wantedStars === '0' ? 'primary' : 'danger',
                      formId: 'admin-wanted-form',
                    })}
                  class="rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  Apply Stars
                </button>
              </form>
            </div>
          </div>
        </div>

        <!-- Cargo Inspector -->
        <div class="mt-4 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-slate-100">Live Cargo Inspector</h3>
            <form method="post" action="?/cargo" use:enhance={handleActionEnhance}>
              <input type="hidden" name="target_id" value={detail.target_id} />
              <button
                type="submit"
                disabled={busy}
                data-testid="admin-cargo-btn"
                class="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-slate-800 disabled:opacity-50"
              >
                Inspect Live Cargo
              </button>
            </form>
          </div>

          {#if actionResult?.action === 'cargo' && actionResult.cargo}
            {#if !actionResult.cargo.in_vehicle}
              <p class="mt-3 text-xs text-slate-400">Player is currently not in a vehicle.</p>
            {:else if actionResult.cargo.cargo.length === 0}
              <p class="mt-3 text-xs text-slate-400">Vehicle has no cargo loaded.</p>
            {:else}
              <div class="mt-3">
                <Table caption="Player vehicle cargo" testid="admin-cargo-table">
                  <thead>
                    <tr>
                      <th scope="col">Vehicle</th>
                      <th scope="col">Cargo</th>
                      <th scope="col">Weight</th>
                      <th scope="col">Payment</th>
                      <th scope="col">Delivery</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each actionResult.cargo.cargo as c, idx (`${c.cargo_key}-${idx}`)}
                      <tr>
                        <td class="text-xs text-slate-300">{c.vehicle}</td>
                        <td class="font-medium text-slate-100">{c.cargo_key}</td>
                        <td class="text-xs text-slate-300 tabular-nums">{c.weight} kg</td>
                        <td class="text-xs text-emerald-300 tabular-nums"
                          >${formatAmount(c.payment)}</td
                        >
                        <td class="font-mono text-xs text-slate-400">#{c.delivery_id}</td>
                      </tr>
                    {/each}
                  </tbody>
                </Table>
              </div>
            {/if}
          {/if}
        </div>
      </Card>
    {:else}
      <div role="alert" data-testid="admin-player-detail-error" class="state-error">
        {selectedDetail.state === 'error'
          ? adminErrorMessage(selectedDetail.code, 'Could not load player detail.')
          : 'Could not load player detail.'}
      </div>
    {/if}
  {/if}
</div>

{#if pendingConfirm}
  <ConfirmModal
    bind:open={confirmOpen}
    title={pendingConfirm.title}
    description={pendingConfirm.description}
    confirmLabel={pendingConfirm.confirmLabel}
    tone={pendingConfirm.tone}
    {busy}
    onConfirm={submitConfirmed}
  />
{/if}
