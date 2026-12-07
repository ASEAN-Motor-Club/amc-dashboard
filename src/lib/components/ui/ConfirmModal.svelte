<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    open = $bindable(false),
    title,
    description = undefined,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    tone = 'danger',
    confirmPhrase = undefined,
    busy = false,
    onConfirm,
    onCancel,
    children = undefined,
  }: {
    open?: boolean;
    title: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'danger' | 'primary';
    confirmPhrase?: string;
    busy?: boolean;
    onConfirm: () => void | Promise<void>;
    onCancel?: () => void;
    children?: Snippet;
  } = $props();

  let typed = $state('');

  const phraseMismatch = $derived(Boolean(confirmPhrase) && typed.trim() !== (confirmPhrase ?? ''));
  const confirmDisabled = $derived(busy || phraseMismatch);

  $effect(() => {
    if (!open) {
      typed = '';
    }
  });

  function close(): void {
    if (busy) return;
    open = false;
    typed = '';
    onCancel?.();
  }

  async function handleConfirm(): Promise<void> {
    if (confirmDisabled) return;
    await onConfirm();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (open && event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <button
      type="button"
      aria-label="Close confirmation dialog"
      onclick={close}
      class="bg-canvas/80 fixed inset-0 backdrop-blur-xs"
    ></button>

    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      class="border-accent bg-panel relative z-10 w-full max-w-md space-y-4 border-t-2 p-6 shadow-2xl"
    >
      <div class="space-y-1.5">
        <h2 id="confirm-modal-title" class="font-display text-fg text-lg font-semibold">
          {title}
        </h2>
        {#if description}
          <p class="text-fg-muted text-sm">{description}</p>
        {/if}
      </div>

      {#if children}
        <div class="text-fg-secondary text-sm">
          {@render children()}
        </div>
      {/if}

      {#if confirmPhrase}
        <div class="space-y-1.5">
          <label for="confirm-phrase-input" class="text-fg-muted block text-xs">
            Type <span class="text-fg font-mono font-semibold">{confirmPhrase}</span> to confirm
          </label>
          <input
            id="confirm-phrase-input"
            type="text"
            bind:value={typed}
            autocomplete="off"
            class="input-field w-full text-sm"
          />
        </div>
      {/if}

      <div class="flex items-center justify-end gap-2 pt-2">
        <button type="button" onclick={close} disabled={busy} class="btn-secondary text-sm">
          {cancelLabel}
        </button>
        <button
          type="button"
          onclick={handleConfirm}
          disabled={confirmDisabled}
          class={tone === 'danger' ? 'btn-danger text-sm' : 'btn-primary text-sm'}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}
