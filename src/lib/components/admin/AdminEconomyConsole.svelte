<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { AdminEconomyResponse } from '$lib/api/types/admin';
  import type { DashboardResult } from '$lib/server/api';
  import { adminErrorMessage, ECONOMY_FIELD_META } from '$lib/components/admin/adminServer';
  import FetchError from '$lib/components/FetchError.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';

  export interface EconomyActionResult {
    action?: string;
    ok?: boolean;
    error?: string;
    message?: string;
  }

  let {
    economy,
    actionResult = null,
  }: {
    economy: DashboardResult<AdminEconomyResponse>;
    actionResult?: EconomyActionResult | null;
  } = $props();

  let busy = $state(false);
  let confirmOpen = $state(false);
  let formEl: HTMLFormElement | undefined = $state();

  const handleSaveEnhance: SubmitFunction = () => {
    busy = true;
    return async ({ update }) => {
      try {
        await update({ reset: false });
      } finally {
        busy = false;
      }
    };
  };

  function currentValue(data: AdminEconomyResponse, section: string, key: string): unknown {
    if (section === 'job_posting') {
      return (data.job_posting as unknown as Record<string, unknown>)[key];
    }
    if (section === 'bank_policy') {
      return (data.bank_policy as unknown as Record<string, unknown>)[key];
    }
    return (data.wanted as unknown as Record<string, unknown>)[key];
  }

  function submitConfirmed(): void {
    confirmOpen = false;
    formEl?.requestSubmit();
  }

  const SECTIONS = [
    { id: 'job_posting', title: 'Job Posting & Trade Equilibrium' },
    { id: 'bank_policy', title: 'Bank & Fiscal Policy' },
    { id: 'wanted', title: 'Wanted System Controls' },
  ] as const;
</script>

<div class="space-y-6">
  {#if actionResult?.error}
    <div role="alert" data-testid="admin-economy-error" class="state-error">
      {adminErrorMessage(actionResult.error)}
    </div>
  {:else if actionResult?.ok && actionResult.message}
    <div
      role="status"
      data-testid="admin-economy-success"
      class="border-ok bg-ok-soft text-ok border-l-2 px-4 py-3 text-sm"
    >
      {actionResult.message}
    </div>
  {/if}

  {#if economy.state === 'ok'}
    {@const cfg = economy.data}
    <form
      bind:this={formEl}
      method="post"
      action="?/update"
      use:enhance={handleSaveEnhance}
      class="space-y-6"
    >
      {#each SECTIONS as section (section.id)}
        <Card title={section.title} testid={`admin-economy-section-${section.id}`}>
          <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {#each ECONOMY_FIELD_META.filter((m) => m.section === section.id) as field (field.key)}
              {@const val = currentValue(cfg, field.section, field.key)}
              {#if field.type === 'bool'}
                <label class="border-rule-strong bg-panel flex items-start gap-2.5 border-l-2 p-3">
                  <input type="hidden" name={`has_${field.key}`} value="1" />
                  <input
                    type="checkbox"
                    name={field.key}
                    checked={Boolean(val)}
                    class="border-rule-strong accent-accent mt-0.5 h-4 w-4 rounded-[2px]"
                  />
                  <span class="space-y-0.5">
                    <span class="text-fg block text-sm font-medium">{field.label}</span>
                    <span class="text-fg-muted block text-xs">{field.description}</span>
                  </span>
                </label>
              {:else}
                <label class="border-rule-strong bg-panel block space-y-1 border-l-2 p-3">
                  <span class="text-fg block text-sm font-medium">{field.label}</span>
                  <input
                    type="number"
                    name={field.key}
                    value={String(val ?? '')}
                    min={field.min}
                    max={field.max}
                    step={field.step ?? 'any'}
                    required
                    class="input-field w-full font-mono text-sm tabular-nums"
                  />
                  <span class="text-fg-muted block text-xs">{field.description}</span>
                </label>
              {/if}
            {/each}
          </div>
        </Card>
      {/each}

      <div class="flex justify-end">
        <button
          type="button"
          disabled={busy}
          data-testid="admin-economy-save-btn"
          onclick={() => (confirmOpen = true)}
          class="btn-primary px-5 py-2"
        >
          {busy ? 'Saving…' : 'Save Economy Settings'}
        </button>
      </div>
    </form>
  {:else}
    <FetchError
      state={economy.state === 'error' ? 'error' : economy.state}
      resource="economy configuration"
      status={economy.state === 'error' ? economy.status : undefined}
    />
  {/if}
</div>

<ConfirmModal
  bind:open={confirmOpen}
  title="Update live economy knobs?"
  description="Changes apply immediately to job posting, banking policy, and wanted configuration, and are recorded in the admin audit log."
  confirmLabel="Apply Changes"
  tone="danger"
  {busy}
  onConfirm={submitConfirmed}
/>
