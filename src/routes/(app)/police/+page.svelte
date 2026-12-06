<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import {
    assistanceErrorMessage,
    formatDuration,
  } from '$lib/components/assistance/assistanceErrors';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatDate } from '$lib/format';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  let submitting = $state(false);
  let confirmResetOpen = $state(false);
  let confirmDutyFormEl: HTMLFormElement | undefined = $state();

  const onDuty = $derived(
    data.police.state === 'ok'
      ? data.police.data.stats.on_duty
      : Boolean(data.capabilities?.police_on_duty),
  );
  const isOnline = $derived(
    data.assistanceStatus.state === 'ok' ? data.assistanceStatus.data.online : false,
  );
  const dutyError = $derived(form?.action === 'toggleDuty' ? form.error : undefined);

  $effect(() => {
    if (dutyError === 'criminal_score_reset_required') {
      confirmResetOpen = true;
    }
  });

  const onDutySubmit: SubmitFunction = () => {
    submitting = true;
    return async ({ update }) => {
      try {
        await update();
      } finally {
        submitting = false;
        confirmResetOpen = false;
      }
    };
  };

  function submitConfirmedReset(): void {
    confirmResetOpen = false;
    confirmDutyFormEl?.requestSubmit();
  }
</script>

<svelte:head><title>Police · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Police Duty & Wanted Board"
    description="Duty controls, live wanted suspects, officer statistics, and shift logs."
  />

  <Card testid="police-duty-card" label="Police duty control">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="card-title">Duty Status</h2>
          <StatusBadge
            testid="police-duty-badge"
            tone={onDuty ? 'info' : 'neutral'}
            label={onDuty ? 'On Duty [P]' : 'Off Duty'}
          />
          <StatusBadge tone={isOnline ? 'ok' : 'warn'} label={isOnline ? 'Online' : 'Offline'} />
        </div>
        <p class="text-xs text-slate-400">
          Going on duty requires wearing a police uniform, standing outside a vehicle, and not being
          wanted.
        </p>
      </div>

      <form method="post" action="?/toggleDuty" use:enhance={onDutySubmit}>
        <input type="hidden" name="on_duty" value={onDuty ? 'false' : 'true'} />
        <input type="hidden" name="confirm_criminal_reset" value="false" />
        <button
          type="submit"
          data-testid="police-duty-toggle"
          disabled={submitting || (!onDuty && !isOnline)}
          aria-busy={submitting}
          class="rounded-md px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 {onDuty
            ? 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
            : 'bg-sky-500 text-slate-950 hover:bg-sky-400'}"
        >
          {submitting ? 'Updating…' : onDuty ? 'Go Off Duty' : 'Go On Duty'}
        </button>
      </form>
    </div>

    {#if dutyError && dutyError !== 'criminal_score_reset_required'}
      <p role="alert" data-testid="police-duty-error" class="state-error mt-4">
        {assistanceErrorMessage(dutyError)}
      </p>
    {:else if form?.action === 'toggleDuty' && form.success}
      <p
        role="status"
        data-testid="police-duty-success"
        class="mt-4 rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
      >
        Police duty is now {form.on_duty ? 'ON' : 'OFF'}.
      </p>
    {/if}
  </Card>

  <form
    bind:this={confirmDutyFormEl}
    method="post"
    action="?/toggleDuty"
    class="hidden"
    use:enhance={onDutySubmit}
  >
    <input type="hidden" name="on_duty" value="true" />
    <input type="hidden" name="confirm_criminal_reset" value="true" />
  </form>

  <ConfirmModal
    bind:open={confirmResetOpen}
    title="Reset criminal score to go on duty?"
    description="Your character currently has a criminal score. Going on police duty permanently resets your criminal score to 0."
    confirmLabel="Reset & Go On Duty"
    tone="danger"
    busy={submitting}
    onConfirm={submitConfirmedReset}
  />

  {#if data.police.state === 'ok'}
    {@const board = data.police.data}
    <CharacterScope characterGuid={board.character_guid} characterName={board.character_name} />

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card testid="police-stat-level">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Police Level</p>
        <p class="mt-1 text-2xl font-semibold text-sky-300 tabular-nums">
          P{board.stats.police_level}
        </p>
        <p class="mt-1 text-xs text-slate-400 tabular-nums">
          ${formatAmount(board.stats.confiscated_total)} confiscated total
        </p>
      </Card>

      <Card testid="police-stat-officers">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Active Officers</p>
        <p class="mt-1 text-2xl font-semibold text-slate-100 tabular-nums">
          {board.stats.active_officers_count}
        </p>
        <p class="mt-1 text-xs text-slate-400 tabular-nums">
          {board.stats.patrols_7d} patrols (7d)
        </p>
      </Card>

      <Card testid="police-stat-wanted">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Active Suspects</p>
        <p class="mt-1 text-2xl font-semibold text-amber-300 tabular-nums">
          {board.stats.active_wanted_count}
        </p>
        <p class="mt-1 text-xs text-slate-400 tabular-nums">
          ${formatAmount(board.stats.total_active_bounty)} total bounty
        </p>
      </Card>

      <Card testid="police-stat-confiscations">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Arrests / Confiscations</p>
        <p class="mt-1 text-2xl font-semibold text-emerald-300 tabular-nums">
          {board.stats.confiscations_count}
        </p>
        <p class="mt-1 text-xs text-slate-400 tabular-nums">
          ${formatAmount(board.stats.confiscations_amount)} seized
        </p>
      </Card>
    </div>

    <Card title="Live Wanted Suspects" testid="police-wanted-card">
      {#if board.wanted.length === 0}
        <div class="mt-3">
          <EmptyState testid="police-wanted-empty" message="No active wanted suspects right now." />
        </div>
      {:else}
        <div class="mt-3">
          <Table caption="Active wanted suspects" testid="police-wanted-table">
            <thead>
              <tr>
                <th scope="col">Suspect</th>
                <th scope="col">Status</th>
                <th scope="col">Heat</th>
                <th scope="col">Bounty</th>
                <th scope="col">Origin</th>
              </tr>
            </thead>
            <tbody>
              {#each board.wanted as w (w.id)}
                <tr data-testid="police-wanted-row">
                  <td class="font-medium text-slate-100">{w.character_name}</td>
                  <td>
                    <StatusBadge
                      tone={w.online ? 'danger' : 'neutral'}
                      label={w.online ? 'Online' : 'Offline'}
                    />
                  </td>
                  <td class="text-amber-300 tabular-nums">
                    {'★'.repeat(Math.min(5, w.stars))} ({w.stars}★ · {Math.round(
                      w.wanted_remaining,
                    )}s)
                  </td>
                  <td class="font-medium text-emerald-300 tabular-nums">
                    ${formatAmount(w.bounty)}
                  </td>
                  <td class="text-xs text-slate-400">{w.origin}</td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    </Card>

    <Card title="Shift History" testid="police-shifts-card">
      {#if board.shifts.length === 0}
        <div class="mt-3">
          <EmptyState testid="police-shifts-empty" message="No police shifts recorded yet." />
        </div>
      {:else}
        <div class="mt-3">
          <Table caption="Recent police shifts" testid="police-shifts-table">
            <thead>
              <tr>
                <th scope="col">Character</th>
                <th scope="col">Started</th>
                <th scope="col">Ended</th>
                <th scope="col">Duration</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {#each board.shifts as shift (shift.id)}
                <tr data-testid="police-shift-row">
                  <td class="font-medium text-slate-100">{shift.character_name}</td>
                  <td class="text-slate-300">{formatDate(shift.started_at, true)}</td>
                  <td class="text-slate-400">
                    {shift.ended_at ? formatDate(shift.ended_at, true) : '—'}
                  </td>
                  <td class="text-slate-300 tabular-nums"
                    >{formatDuration(shift.duration_seconds)}</td
                  >
                  <td>
                    <StatusBadge
                      tone={shift.active ? 'info' : 'neutral'}
                      label={shift.active ? 'Active' : 'Ended'}
                    />
                  </td>
                </tr>
              {/each}
            </tbody>
          </Table>
        </div>
      {/if}
    </Card>
  {:else if data.police.state === 'error' && data.police.status === 403}
    <div data-testid="police-duty-gate" class="state-warning">
      Police wanted board and shift intelligence require active police duty or administrator access.
      Use the duty control above to go on duty.
    </div>
  {:else}
    <FetchError
      state={data.police.state === 'error' ? 'error' : data.police.state}
      resource="police board"
      status={data.police.state === 'error' ? data.police.status : undefined}
    />
  {/if}
</section>
