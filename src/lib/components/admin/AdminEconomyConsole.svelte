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
      class="rounded-md border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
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
                <label
                  class="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                >
                  <input type="hidden" name={`has_${field.key}`} value="1" />
                  <input
                    type="checkbox"
                    name={field.key}
                    checked={Boolean(val)}
                    class="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-sky-500"
                  />
                  <span class="space-y-0.5">
                    <span class="block text-sm font-medium text-slate-100">{field.label}</span>
                    <span class="block text-xs text-slate-400">{field.description}</span>
                  </span>
                </label>
              {:else}
                <label
                  class="block space-y-1 rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                >
                  <span class="block text-sm font-medium text-slate-100">{field.label}</span>
                  <input
                    type="number"
                    name={field.key}
                    value={String(val ?? '')}
                    min={field.min}
                    max={field.max}
                    step={field.step ?? 'any'}
                    required
                    class="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 tabular-nums"
                  />
                  <span class="block text-xs text-slate-400">{field.description}</span>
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
          class="rounded-md bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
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
