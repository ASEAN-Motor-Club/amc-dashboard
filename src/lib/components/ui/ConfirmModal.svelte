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
      class="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
    ></button>

    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      class="relative z-10 w-full max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
    >
      <div class="space-y-1.5">
        <h2 id="confirm-modal-title" class="text-lg font-semibold text-slate-100">{title}</h2>
        {#if description}
          <p class="text-sm text-slate-400">{description}</p>
        {/if}
      </div>

      {#if children}
        <div class="text-sm text-slate-300">
          {@render children()}
        </div>
      {/if}

      {#if confirmPhrase}
        <div class="space-y-1.5">
          <label for="confirm-phrase-input" class="block text-xs text-slate-400">
            Type <span class="font-mono font-semibold text-slate-200">{confirmPhrase}</span> to confirm
          </label>
          <input
            id="confirm-phrase-input"
            type="text"
            bind:value={typed}
            autocomplete="off"
            class="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          />
        </div>
      {/if}

      <div class="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onclick={close}
          disabled={busy}
          class="rounded-md border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onclick={handleConfirm}
          disabled={confirmDisabled}
          class="rounded-md px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 {tone ===
          'danger'
            ? 'bg-rose-600 text-white hover:bg-rose-500'
            : 'bg-sky-500 text-sky-950 hover:bg-sky-400'}"
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}
