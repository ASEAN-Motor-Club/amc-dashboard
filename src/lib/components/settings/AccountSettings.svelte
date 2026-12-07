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
  import { normalizeTheme, persistAndApplyTheme, THEMES, type ThemeId } from '$lib/theme/themes';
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
    theme = 'system',
  }: {
    account: PlayerAccountResponse;
    form?: SettingsActionData | null;
    discordStatus?: string | null;
    theme?: string | null;
  } = $props();

  let selectedTheme = $derived<ThemeId>(normalizeTheme(theme));

  function selectTheme(id: ThemeId): void {
    selectedTheme = id;
    persistAndApplyTheme(id);
  }

  const discordStatusBanner = $derived.by(() => {
    switch (discordStatus) {
      case 'linked':
        return {
          tone: 'border-ok bg-ok-soft text-ok',
          text: 'Discord account linked successfully.',
        };
      case 'already_linked':
        return {
          tone: 'border-danger bg-danger-soft text-danger',
          text: 'This Discord account is already linked to another AMC player.',
        };
      case 'link_failed':
        return {
          tone: 'border-danger bg-danger-soft text-danger',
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
  <!-- Appearance & Theme -->
  <Card title="Appearance & Theme" testid="settings-theme-card">
    <p class="text-fg-secondary pb-4 text-sm">
      Choose the visual theme and font pairing for your dashboard. Changes apply immediately and are
      saved to this browser.
    </p>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each THEMES as option (option.id)}
        {@const active = selectedTheme === option.id}
        <button
          type="button"
          data-testid={`settings-theme-${option.id}`}
          aria-pressed={active}
          onclick={() => selectTheme(option.id)}
          class="flex flex-col items-start justify-between gap-2 rounded-[2px] border-l-2 p-3 text-left transition {active
            ? 'border-accent bg-active text-fg'
            : 'border-rule-strong bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
        >
          <div class="flex w-full items-center justify-between gap-2">
            <span class="font-display text-fg text-sm font-semibold">{option.name}</span>
            <span class="flex shrink-0 items-center gap-1" aria-hidden="true">
              {#each option.swatches as swatch (swatch)}
                <span
                  class="border-rule-strong inline-block h-3 w-3 rounded-[2px] border"
                  style={`background-color: ${swatch}`}
                ></span>
              {/each}
            </span>
          </div>
          <p class="text-fg-muted text-xs">{option.subtitle}</p>
          <p class="text-fg-muted font-mono text-[11px]">{option.fontLabel}</p>
        </button>
      {/each}
    </div>
  </Card>

  <!-- Language Preference (EP-61) -->
  <Card title="Language Preference" testid="settings-language-card">
    <div class="flex flex-wrap items-center justify-between gap-2 pb-4">
      <p class="text-fg-secondary text-sm">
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
            class="flex cursor-pointer items-center justify-between rounded-[2px] border-l-2 px-3 py-2.5 text-sm transition {active
              ? 'border-accent bg-active text-fg'
              : 'border-rule-strong bg-panel text-fg-secondary hover:bg-hover hover:text-fg'}"
          >
            <span class="font-medium">{option.label}</span>
            <input
              type="radio"
              name="language"
              value={option.code}
              bind:group={selectedLanguage}
              disabled={pending}
              data-testid={`language-option-${option.code}`}
              class="accent-accent"
            />
          </label>
        {/each}
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          data-testid="language-save-button"
          disabled={pending || !isDirty}
          class="btn-primary"
        >
          {pending ? 'Saving…' : 'Save language'}
        </button>

        {#if form?.action === 'language' && form.error}
          <span class="text-danger text-xs" role="alert" data-testid="language-error">
            {errorMessage(form.error)}
          </span>
        {:else if form?.action === 'language' && form.languageResult}
          <span class="text-ok text-xs" role="status" data-testid="language-saved">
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
        <dt class="text-fg-muted">Discord account</dt>
        <dd class="text-fg mt-0.5 font-medium" data-testid="account-discord-name">
          {account.discord_name ?? 'Not linked'}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Discord ID</dt>
        <dd class="text-fg-secondary mt-0.5 font-mono text-xs">
          {account.discord_user_id ?? '—'}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Steam / Player ID</dt>
        <dd class="text-fg-secondary mt-0.5 font-mono text-xs" data-testid="account-player-id">
          {account.player_id}
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Verification & Guild</dt>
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
        <dt class="text-fg-muted">Streaks & Social</dt>
        <dd class="text-fg-secondary mt-0.5 font-mono tabular-nums">
          {account.login_streak}d login · {account.job_streak} job streak (best {account.longest_job_streak})
          ·
          {formatAmount(account.social_score)} social
        </dd>
      </div>
      <div>
        <dt class="text-fg-muted">Active roles</dt>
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
        class="mt-4 border-l-2 px-4 py-3 text-xs {discordStatusBanner.tone}"
      >
        {discordStatusBanner.text}
      </p>
    {/if}

    {#if !account.verified}
      <div
        class="border-accent bg-panel mt-4 flex flex-wrap items-center justify-between gap-3 border-l-2 p-4"
      >
        <div>
          <p class="text-fg text-sm font-medium">Link your Discord account</p>
          <p class="text-fg-muted mt-0.5 text-xs">
            Connect Discord in one click without running /verify in game chat.
          </p>
        </div>
        <a
          href="/auth/discord/link"
          data-sveltekit-reload
          data-testid="link-discord-button"
          class="btn-primary text-xs"
        >
          Link Discord account
        </a>
      </div>
    {/if}

    {#if account.forced_name}
      <p data-testid="account-forced-name-warning" class="state-warning mt-4 text-xs">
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
        class="border-rule-strong bg-panel hover:border-accent hover:bg-hover border-l-2 p-4 transition"
      >
        <div class="text-fg text-sm font-medium">Saving & Loan Repayment Rates</div>
        <p class="text-fg-muted mt-1 text-xs">
          Adjust automatic earnings deposit and loan repayment percentages on the Bank page.
        </p>
      </a>
      <a
        href="/gov?tab=ubi"
        data-testid="link-gov-ubi"
        class="border-rule-strong bg-panel hover:border-accent hover:bg-hover border-l-2 p-4 transition"
      >
        <div class="text-fg text-sm font-medium">UBI Opt-Out & Gov Status</div>
        <p class="text-fg-muted mt-1 text-xs">
          Toggle Universal Basic Income eligibility or activate 24h Government Employee status.
        </p>
      </a>
      <a
        href="/character"
        data-testid="link-character-sheet"
        class="border-rule-strong bg-panel hover:border-accent hover:bg-hover border-l-2 p-4 transition"
      >
        <div class="text-fg text-sm font-medium">Character Sheet & Rename</div>
        <p class="text-fg-muted mt-1 text-xs">
          Inspect skill levels, last known coordinates, and rename your selected character.
        </p>
      </a>
      <a
        href="/assistance"
        data-testid="link-assistance-rp"
        class="border-rule-strong bg-panel hover:border-accent hover:bg-hover border-l-2 p-4 transition"
      >
        <div class="text-fg text-sm font-medium">RP Mode & Road Assistance</div>
        <p class="text-fg-muted mt-1 text-xs">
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
              <td class="text-fg font-medium">{ch.name}</td>
              <td class="font-mono tabular-nums">Lv. {ch.driver_level ?? 0}</td>
              <td class="font-mono tabular-nums">{formatPercent(ch.saving_rate)}</td>
              <td class="font-mono tabular-nums">{formatPercent(ch.loan_repayment_rate)}</td>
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
                    <span class="text-fg-muted text-xs">—</span>
                  {/if}
                </div>
              </td>
              <td class="text-fg-muted">
                {ch.last_online ? formatDate(ch.last_online, true) : 'Never'}
              </td>
            </tr>
          {/each}
        </tbody>
      </Table>
    {/if}
  </Card>
</div>
