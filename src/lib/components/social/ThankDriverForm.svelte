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
  <p class="text-fg-muted mt-1 text-xs">
    Send an in-game thank-you as <span class="text-fg font-medium"
      >{characterName ?? 'your active character'}</span
    > (1-hour cooldown per recipient; both characters must be online).
  </p>

  {#if !online}
    <p role="status" data-testid="thank-offline-notice" class="state-warning mt-3 text-xs">
      Join the game server with your active character to send a thank-you.
    </p>
  {/if}

  {#if onlineRecipients.length > 0}
    <div class="mt-3">
      <p class="text-fg-muted text-xs font-medium">Online drivers</p>
      <div class="mt-1.5 flex flex-wrap gap-1.5" data-testid="online-recipient-chips">
        {#each onlineRecipients as recipient (recipient.name)}
          <button
            type="button"
            disabled={recipient.cooldown_active}
            onclick={() => selectRecipient(recipient.name)}
            class="inline-flex items-center gap-1.5 rounded-[2px] border-l-2 px-2.5 py-1 text-xs transition {targetName ===
            recipient.name
              ? 'border-accent bg-accent-soft text-accent font-medium'
              : recipient.cooldown_active
                ? 'border-rule bg-panel text-fg-muted cursor-not-allowed opacity-60'
                : 'border-rule-strong bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
          >
            <span>{recipient.name}</span>
            {#if recipient.cooldown_active}
              <span class="text-fg-muted text-[11px]">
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
      <label for="thank-target" class="text-fg-secondary block text-xs font-medium">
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
        class="input-field placeholder:text-fg-muted mt-1 w-full text-sm"
      />
    </div>

    <div>
      <label for="thank-reason" class="text-fg-secondary block text-xs font-medium">
        Note <span class="text-fg-muted">(optional)</span>
      </label>
      <input
        id="thank-reason"
        name="reason"
        type="text"
        maxlength={200}
        bind:value={reason}
        placeholder="e.g. Tow rescue, convoy lead, fuel assist"
        class="input-field placeholder:text-fg-muted mt-1 w-full text-sm"
      />
    </div>

    {#if form?.error}
      <p role="alert" class="state-error text-xs" data-testid="thank-error">
        {thankErrorMessage(form.error)}
      </p>
    {:else if form?.ok}
      <p
        role="status"
        class="border-ok bg-ok-soft text-ok border-l-2 px-4 py-3 text-xs"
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
        class="btn-primary"
      >
        {submitting ? 'Sending…' : 'Send thank-you'}
      </button>
    </div>
  </form>
</Card>
