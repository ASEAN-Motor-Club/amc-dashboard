<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { RescueBoardItem } from '$lib/api/types/rescue';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatDate } from '$lib/format';
  import { assistanceErrorMessage, formatSecondsCountdown } from './assistanceErrors';

  export interface RescueFormState {
    action?: string;
    success?: boolean;
    error?: string;
    rescue_id?: number;
    cooldown_remaining_seconds?: number;
  }

  let {
    online,
    openRescues,
    cooldownSeconds,
    form = null,
  }: {
    online: boolean;
    openRescues: RescueBoardItem[];
    cooldownSeconds: number;
    form?: RescueFormState | null;
  } = $props();

  let message = $state('');
  let submittingCreate = $state(false);
  let respondingId = $state<number | null>(null);

  const effectiveCooldown = $derived(
    form?.action === 'requestRescue' && typeof form.cooldown_remaining_seconds === 'number'
      ? form.cooldown_remaining_seconds
      : cooldownSeconds,
  );
  const createDisabled = $derived(!online || effectiveCooldown > 0 || submittingCreate);

  const rescueError = $derived(
    form?.action === 'requestRescue' || form?.action === 'respondRescue' ? form.error : undefined,
  );

  const onCreateSubmit: SubmitFunction = () => {
    submittingCreate = true;
    return async ({ result, update }) => {
      try {
        if (result.type === 'success') {
          message = '';
        }
        await update({ reset: false });
      } finally {
        submittingCreate = false;
      }
    };
  };

  function makeRespondSubmit(id: number): SubmitFunction {
    return () => {
      respondingId = id;
      return async ({ update }) => {
        try {
          await update();
        } finally {
          respondingId = null;
        }
      };
    };
  }
</script>

<Card title="Emergency Rescue Dispatch" testid="rescue-panel">
  <div class="mt-4 space-y-5">
    <form
      method="post"
      action="?/requestRescue"
      data-testid="rescue-create-form"
      class="space-y-3"
      use:enhance={onCreateSubmit}
    >
      <div>
        <label for="rescue-message" class="block text-sm text-slate-300">
          Situation note (optional)
        </label>
        <input
          id="rescue-message"
          data-testid="rescue-message-input"
          name="message"
          type="text"
          maxlength="500"
          placeholder="e.g. Flipped truck near Hallim coast, need winch"
          bind:value={message}
          disabled={!online || submittingCreate}
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-60"
        />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <button
          type="submit"
          data-testid="rescue-request-submit"
          disabled={createDisabled}
          aria-busy={submittingCreate}
          class="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submittingCreate ? 'Sending…' : 'Request Rescue'}
        </button>

        {#if !online}
          <span data-testid="rescue-offline-note" class="text-xs text-amber-300">
            Join the game server to call for rescue.
          </span>
        {:else if effectiveCooldown > 0}
          <span data-testid="rescue-cooldown-timer" class="text-xs text-slate-300 tabular-nums">
            Cooldown: {formatSecondsCountdown(effectiveCooldown)}
          </span>
        {/if}
      </div>
    </form>

    {#if rescueError}
      <p role="alert" data-testid="rescue-error" class="state-error">
        {assistanceErrorMessage(rescueError)}
      </p>
    {:else if form?.action === 'requestRescue' && form.success}
      <p
        role="status"
        data-testid="rescue-created-banner"
        class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
      >
        Rescue request #{form.rescue_id} sent to online rescuers.
      </p>
    {:else if form?.action === 'respondRescue' && form.success}
      <p
        role="status"
        data-testid="rescue-responded-banner"
        class="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200"
      >
        You are now responding to rescue #{form.rescue_id}. Use /tp in-game to assist.
      </p>
    {/if}

    <div class="space-y-2.5">
      <h3 class="text-sm font-semibold text-slate-200">Open Rescue Board</h3>
      {#if openRescues.length === 0}
        <EmptyState testid="rescue-board-empty" message="No open rescue requests right now." />
      {:else}
        <ul data-testid="rescue-board-list" class="space-y-3">
          {#each openRescues as item (item.id)}
            <li
              data-testid="rescue-board-item"
              class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3.5"
            >
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-medium text-slate-100">{item.character_name}</span>
                  <StatusBadge
                    tone={item.responder_count > 0 ? 'ok' : 'warn'}
                    label={`${item.responder_count} responder${item.responder_count === 1 ? '' : 's'}`}
                  />
                  {#if item.responded_by_me}
                    <StatusBadge tone="info" label="You responded" />
                  {/if}
                </div>
                <p class="text-sm text-slate-300">
                  {item.message || 'No additional notes provided.'}
                </p>
                <p class="text-xs text-slate-500">
                  Requested {formatDate(item.timestamp, true)}
                </p>
              </div>

              <form method="post" action="?/respondRescue" use:enhance={makeRespondSubmit(item.id)}>
                <input type="hidden" name="rescue_id" value={item.id} />
                <button
                  type="submit"
                  data-testid={`rescue-respond-${item.id}`}
                  disabled={!online ||
                    item.is_own ||
                    item.responded_by_me ||
                    respondingId === item.id}
                  class="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {#if item.is_own}
                    Your request
                  {:else if item.responded_by_me}
                    Responding
                  {:else if respondingId === item.id}
                    Sending…
                  {:else}
                    Respond
                  {/if}
                </button>
              </form>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
</Card>
