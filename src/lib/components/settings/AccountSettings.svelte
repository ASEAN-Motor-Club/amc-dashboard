<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { PlayerAccountResponse } from '$lib/api/types/settings';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import Table from '$lib/components/ui/Table.svelte';
  import { formatAmount, formatDate, formatPercent } from '$lib/format';
  import type { SettingsResponse } from '$lib/types';

  export interface SettingsActionData {
    action?: 'language';
    error?: string;
    languageResult?: SettingsResponse;
  }

  let {
    account,
    form = null,
    discordStatus = null,
  }: {
    account: PlayerAccountResponse;
    form?: SettingsActionData | null;
    discordStatus?: string | null;
  } = $props();

  const discordStatusBanner = $derived.by(() => {
    switch (discordStatus) {
      case 'linked':
        return {
          tone: 'border-emerald-800 bg-emerald-950/60 text-emerald-200',
          text: 'Discord account linked successfully.',
        };
      case 'already_linked':
        return {
          tone: 'border-rose-800 bg-rose-950/60 text-rose-200',
          text: 'This Discord account is already linked to another AMC player.',
        };
      case 'link_failed':
        return {
          tone: 'border-rose-800 bg-rose-950/60 text-rose-200',
          text: 'Could not link Discord account. Please try again.',
        };
      default:
        return null;
    }
  });

  let selectedLanguage = $derived(form?.languageResult?.language ?? account.language);
  let pending = $state(false);

  const isDirty = $derived(selectedLanguage !== account.language);

  function errorMessage(code: string | undefined): string {
    switch (code) {
      case 'invalid_language':
        return 'Please select a supported language.';
      case 'rate_limited':
        return 'Too many language updates. Please wait a minute and try again.';
      default:
        return code ? `Failed to update language (${code}).` : 'Failed to update language.';
    }
  }

  const onLanguageEnhance: SubmitFunction = () => {
    pending = true;
    return async ({ update }) => {
      pending = false;
      await update({ reset: false });
      await invalidateAll();
    };
  };
</script>

<div class="space-y-6">
  <!-- Language Preference (EP-61) -->
  <Card title="Language Preference" testid="settings-language-card">
    <div class="flex flex-wrap items-center justify-between gap-2 pb-4">
      <p class="text-sm text-slate-300">
        Choose the language used for in-game command replies and dashboard chat translations.
      </p>
      <StatusBadge tone="info" testid="current-language-badge">
        {account.language_label}
      </StatusBadge>
    </div>

    <form
      method="post"
      action="?/language"
      data-testid="language-settings-form"
      class="space-y-4"
      use:enhance={onLanguageEnhance}
    >
      <div class="grid gap-3 sm:grid-cols-3">
        {#each account.available_languages as option (option.code)}
          {@const active = selectedLanguage === option.code}
          <label
            class="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-sm transition {active
              ? 'border-sky-500 bg-sky-500/10 text-slate-100'
              : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'}"
          >
            <span class="font-medium">{option.label}</span>
            <input
              type="radio"
              name="language"
              value={option.code}
              bind:group={selectedLanguage}
              disabled={pending}
              data-testid={`language-option-${option.code}`}
              class="accent-sky-400"
            />
          </label>
        {/each}
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          data-testid="language-save-button"
          disabled={pending || !isDirty}
          class="rounded-md bg-sky-500 px-3.5 py-1.5 text-sm font-semibold text-sky-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? 'Saving…' : 'Save language'}
        </button>

        {#if form?.action === 'language' && form.error}
          <span class="text-xs text-rose-300" role="alert" data-testid="language-error">
            {errorMessage(form.error)}
          </span>
        {:else if form?.action === 'language' && form.languageResult}
          <span class="text-xs text-emerald-300" role="status" data-testid="language-saved">
            Language updated to {form.languageResult.label}.
          </span>
        {/if}
      </div>
    </form>
  </Card>

  <!-- Account & Discord Identity (EP-76) -->
  <Card title="Account & Discord Link" testid="settings-account-card">
    <dl class="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <dt class="text-slate-400">Discord account</dt>
        <dd class="mt-0.5 font-medium text-slate-100" data-testid="account-discord-name">
          {account.discord_name ?? 'Not linked'}
        </dd>
      </div>
      <div>
        <dt class="text-slate-400">Discord ID</dt>
        <dd class="mt-0.5 font-mono text-xs text-slate-300">
          {account.discord_user_id ?? '—'}
        </dd>
      </div>
      <div>
        <dt class="text-slate-400">Steam / Player ID</dt>
        <dd class="mt-0.5 font-mono text-xs text-slate-300" data-testid="account-player-id">
          {account.player_id}
        </dd>
      </div>
      <div>
        <dt class="text-slate-400">Verification & Guild</dt>
        <dd class="mt-1 flex flex-wrap gap-1.5">
          <StatusBadge tone={account.verified ? 'ok' : 'warn'}>
            {account.verified ? 'Verified' : 'Unverified'}
          </StatusBadge>
          <StatusBadge tone={account.member ? 'ok' : 'neutral'}>
            {account.member ? 'Club Member' : 'Non-member'}
          </StatusBadge>
        </dd>
      </div>
      <div>
        <dt class="text-slate-400">Streaks & Social</dt>
        <dd class="mt-0.5 text-slate-200 tabular-nums">
          {account.login_streak}d login · {account.job_streak} job streak (best {account.longest_job_streak})
          ·
          {formatAmount(account.social_score)} social
        </dd>
      </div>
      <div>
        <dt class="text-slate-400">Active roles</dt>
        <dd class="mt-1 flex flex-wrap gap-1.5">
          {#if account.capabilities.admin}
            <StatusBadge tone="danger">Admin</StatusBadge>
          {/if}
          {#if account.capabilities.gov_employee}
            <StatusBadge tone="ok">Gov Employee</StatusBadge>
          {/if}
          {#if account.capabilities.police_on_duty}
            <StatusBadge tone="info">Police On Duty</StatusBadge>
          {/if}
          {#if account.capabilities.event_staff}
            <StatusBadge tone="info">Event Staff</StatusBadge>
          {/if}
          {#if !account.capabilities.admin && !account.capabilities.gov_employee && !account.capabilities.police_on_duty && !account.capabilities.event_staff}
            <StatusBadge tone="neutral">Standard Member</StatusBadge>
          {/if}
        </dd>
      </div>
    </dl>

    {#if discordStatusBanner}
      <p
        role="status"
        data-testid="discord-link-status"
        class="mt-4 rounded-md border px-3 py-2 text-xs {discordStatusBanner.tone}"
      >
        {discordStatusBanner.text}
      </p>
    {/if}

    {#if !account.verified}
      <div
        class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3.5"
      >
        <div>
          <p class="text-sm font-medium text-slate-100">Link your Discord account</p>
          <p class="mt-0.5 text-xs text-slate-400">
            Connect Discord in one click without running /verify in game chat.
          </p>
        </div>
        <a
          href="/auth/discord/link"
          data-sveltekit-reload
          data-testid="link-discord-button"
          class="rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
        >
          Link Discord account
        </a>
      </div>
    {/if}

    {#if account.forced_name}
      <p
        data-testid="account-forced-name-warning"
        class="mt-4 rounded-md border border-amber-800 bg-amber-950/60 px-3 py-2 text-xs text-amber-200"
      >
        An admin-imposed display name lock is active on this account: <strong class="font-semibold"
          >{account.forced_name}</strong
        >.
      </p>
    {/if}
  </Card>

  <!-- Quick Links for Character-Level Preferences -->
  <Card title="Character Preferences & Quick Links" testid="settings-links-card">
    <div class="grid gap-3 sm:grid-cols-2">
      <a
        href="/bank"
        data-testid="link-bank-rates"
        class="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 transition hover:border-sky-500/60"
      >
        <div class="text-sm font-medium text-slate-100">Saving & Loan Repayment Rates</div>
        <p class="mt-1 text-xs text-slate-400">
          Adjust automatic earnings deposit and loan repayment percentages on the Bank page.
        </p>
      </a>
      <a
        href="/gov?tab=ubi"
        data-testid="link-gov-ubi"
        class="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 transition hover:border-sky-500/60"
      >
        <div class="text-sm font-medium text-slate-100">UBI Opt-Out & Gov Status</div>
        <p class="mt-1 text-xs text-slate-400">
          Toggle Universal Basic Income eligibility or activate 24h Government Employee status.
        </p>
      </a>
      <a
        href="/character"
        data-testid="link-character-sheet"
        class="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 transition hover:border-sky-500/60"
      >
        <div class="text-sm font-medium text-slate-100">Character Sheet & Rename</div>
        <p class="mt-1 text-xs text-slate-400">
          Inspect skill levels, last known coordinates, and rename your selected character.
        </p>
      </a>
      <a
        href="/assistance"
        data-testid="link-assistance-rp"
        class="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 transition hover:border-sky-500/60"
      >
        <div class="text-sm font-medium text-slate-100">RP Mode & Road Assistance</div>
        <p class="mt-1 text-xs text-slate-400">
          Toggle RP mode or manage roadside rescue and police duty settings.
        </p>
      </a>
    </div>
  </Card>

  <!-- Linked Characters Summary -->
  <Card title="Linked Characters" testid="settings-characters-card">
    {#if account.characters.length === 0}
      <EmptyState
        testid="settings-characters-empty"
        message="No characters linked to this account yet."
      />
    {:else}
      <Table caption="Characters linked to your account">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Driver</th>
            <th scope="col">Saving</th>
            <th scope="col">Repayment</th>
            <th scope="col">UBI</th>
            <th scope="col">Roles</th>
            <th scope="col">Last seen</th>
          </tr>
        </thead>
        <tbody>
          {#each account.characters as ch (ch.id)}
            <tr data-testid="settings-character-row">
              <td class="font-medium text-slate-100">{ch.name}</td>
              <td class="tabular-nums">Lv. {ch.driver_level ?? 0}</td>
              <td class="tabular-nums">{formatPercent(ch.saving_rate)}</td>
              <td class="tabular-nums">{formatPercent(ch.loan_repayment_rate)}</td>
              <td>{ch.reject_ubi ? 'Opted out' : 'Enabled'}</td>
              <td>
                <div class="flex flex-wrap gap-1">
                  {#if ch.is_gov_employee}
                    <StatusBadge tone="ok">Gov</StatusBadge>
                  {/if}
                  {#if ch.rp_mode}
                    <StatusBadge tone="info">RP</StatusBadge>
                  {/if}
                  {#if !ch.is_gov_employee && !ch.rp_mode}
                    <span class="text-xs text-slate-500">—</span>
                  {/if}
                </div>
              </td>
              <td class="text-slate-400">
                {ch.last_online ? formatDate(ch.last_online, true) : 'Never'}
              </td>
            </tr>
          {/each}
        </tbody>
      </Table>
    {/if}
  </Card>
</div>
