<script lang="ts">
  import { enhance } from '$app/forms';
  import type { OnlineRecipient } from '$lib/api/types/social';
  import Card from '$lib/components/ui/Card.svelte';
  import { formatCooldownRemaining, thankErrorMessage } from './socialHelpers';

  export interface ThankFormResult {
    ok?: boolean;
    error?: string;
    recipient_name?: string;
    reason?: string;
    target_name?: string;
  }

  let {
    onlineRecipients = [],
    characterName = null,
    online = true,
    form = null,
  }: {
    onlineRecipients?: OnlineRecipient[];
    characterName?: string | null;
    online?: boolean;
    form?: ThankFormResult | null;
  } = $props();

  let targetName = $state('');
  let reason = $state('');
  let submitting = $state(false);

  $effect(() => {
    if (form?.ok) {
      targetName = '';
      reason = '';
    } else if (form?.target_name && !targetName) {
      targetName = form.target_name;
    }
  });

  function selectRecipient(name: string): void {
    targetName = name;
  }
</script>

<Card title="Thank a driver" label="Send a thank-you" testid="thank-driver-card">
  <p class="mt-1 text-xs text-slate-400">
    Send an in-game thank-you as <span class="font-medium text-slate-200"
      >{characterName ?? 'your active character'}</span
    > (1-hour cooldown per recipient; both characters must be online).
  </p>

  {#if !online}
    <p
      role="status"
      data-testid="thank-offline-notice"
      class="mt-3 rounded-lg border border-amber-800/80 bg-amber-950/40 px-3 py-2 text-xs text-amber-200"
    >
      Join the game server with your active character to send a thank-you.
    </p>
  {/if}

  {#if onlineRecipients.length > 0}
    <div class="mt-3">
      <p class="text-xs font-medium text-slate-400">Online drivers</p>
      <div class="mt-1.5 flex flex-wrap gap-1.5" data-testid="online-recipient-chips">
        {#each onlineRecipients as recipient (recipient.name)}
          <button
            type="button"
            disabled={recipient.cooldown_active}
            onclick={() => selectRecipient(recipient.name)}
            class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition {targetName ===
            recipient.name
              ? 'border-sky-500 bg-sky-950/70 text-sky-200'
              : recipient.cooldown_active
                ? 'cursor-not-allowed border-slate-800 bg-slate-900/40 text-slate-500'
                : 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-slate-500'}"
          >
            <span>{recipient.name}</span>
            {#if recipient.cooldown_active}
              <span class="text-[11px] text-slate-500">
                ({formatCooldownRemaining(recipient.cooldown_remaining_seconds)})
              </span>
            {/if}
          </button>
        {/each}
      </div>
    </div>
  {/if}

  <form
    method="post"
    action="?/thank"
    class="mt-4 space-y-3"
    use:enhance={() => {
      submitting = true;
      return async ({ update }) => {
        submitting = false;
        await update();
      };
    }}
  >
    <div>
      <label for="thank-target" class="block text-xs font-medium text-slate-300">
        Player name
      </label>
      <input
        id="thank-target"
        name="target_name"
        type="text"
        required
        maxlength={64}
        bind:value={targetName}
        placeholder="Exact or prefix character name"
        class="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
      />
    </div>

    <div>
      <label for="thank-reason" class="block text-xs font-medium text-slate-300">
        Note <span class="text-slate-500">(optional)</span>
      </label>
      <input
        id="thank-reason"
        name="reason"
        type="text"
        maxlength={200}
        bind:value={reason}
        placeholder="e.g. Tow rescue, convoy lead, fuel assist"
        class="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
      />
    </div>

    {#if form?.error}
      <p role="alert" class="state-error text-xs" data-testid="thank-error">
        {thankErrorMessage(form.error)}
      </p>
    {:else if form?.ok}
      <p
        role="status"
        class="rounded-lg border border-emerald-800 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-200"
        data-testid="thank-success"
      >
        Thank-you sent to <span class="font-semibold">{form.recipient_name}</span>.
      </p>
    {/if}

    <div class="flex items-center justify-end">
      <button
        type="submit"
        disabled={submitting || !online || !targetName.trim()}
        title={!online ? 'Must be online in game to send a thank-you' : undefined}
        data-testid="thank-submit"
        class="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Sending…' : 'Send thank-you'}
      </button>
    </div>
  </form>
</Card>
