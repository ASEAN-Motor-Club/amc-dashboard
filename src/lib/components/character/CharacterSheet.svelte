<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type {
    CharacterLocationResponse,
    CharacterRenameResponse,
    CharacterSheetResponse,
  } from '$lib/api/types/settings';
  import Card from '$lib/components/ui/Card.svelte';
  import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { formatAmount, formatDate, formatPercent } from '$lib/format';

  export interface RenameActionData {
    action?: 'rename';
    error?: string;
    retry_after_s?: number;
    result?: CharacterRenameResponse;
  }

  let {
    sheet,
    location,
    form = null,
  }: {
    sheet: CharacterSheetResponse;
    location: CharacterLocationResponse | null;
    form?: RenameActionData | null;
  } = $props();

  let newName = $derived(sheet.name ?? '');
  let pending = $state(false);
  let confirmOpen = $state(false);
  let clientError = $state<string | null>(null);
  let renameFormEl = $state<HTMLFormElement | null>(null);

  const SKILL_ITEMS = $derived([
    { key: 'driver', label: 'Driver', level: sheet.levels.driver },
    { key: 'truck', label: 'Truck', level: sheet.levels.truck },
    { key: 'bus', label: 'Bus', level: sheet.levels.bus },
    { key: 'taxi', label: 'Taxi', level: sheet.levels.taxi },
    { key: 'police', label: 'Police', level: sheet.levels.police },
    { key: 'wrecker', label: 'Wrecker', level: sheet.levels.wrecker },
    { key: 'racer', label: 'Racer', level: sheet.levels.racer },
    { key: 'gov', label: 'Government', level: sheet.levels.gov },
  ]);

  const trimmedCandidate = $derived(newName.trim());
  const isLocked = $derived(sheet.rename_policy.locked);
  const cooldownSeconds = $derived(sheet.rename_policy.cooldown_remaining_seconds);
  const renameDisabled = $derived(
    pending || isLocked || cooldownSeconds > 0 || !trimmedCandidate || !sheet.character_guid,
  );

  function formatDuration(seconds: number): string {
    if (seconds <= 0) return '0m';
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours === 0) return `${mins}m`;
    return `${hours}h ${mins}m`;
  }

  function formatCoord(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return Math.round(value).toLocaleString('en-US');
  }

  function errorLabel(code: string | undefined, retryAfter?: number): string {
    switch (code) {
      case 'forced_name_locked':
        return 'Your character name is locked by an admin and cannot be changed.';
      case 'reserved_gov_tag':
        return 'The [GOV] tag is reserved for active government employees.';
      case 'reserved_tag':
        return 'That tag prefix is reserved for server roles.';
      case 'invalid_name':
        return 'Name must be 1–20 characters after tag stripping and cannot contain "(".';
      case 'unchanged':
        return 'Enter a different name from your current character name.';
      case 'rename_cooldown':
        return `Rename is on cooldown. Try again in ${retryAfter ?? cooldownSeconds}s.`;
      case 'invalid_character':
        return 'Selected character could not be found.';
      default:
        return code ? `Rename failed (${code}).` : 'Rename failed.';
    }
  }

  function requestRenameConfirm(): void {
    clientError = null;
    if (isLocked) {
      clientError = errorLabel('forced_name_locked');
      return;
    }
    if (!trimmedCandidate) {
      clientError = 'Enter a new character name.';
      return;
    }
    if (trimmedCandidate.includes('(')) {
      clientError = errorLabel('invalid_name');
      return;
    }
    if (trimmedCandidate === (sheet.name ?? '').trim()) {
      clientError = errorLabel('unchanged');
      return;
    }
    confirmOpen = true;
  }

  function handleFormSubmit(event: SubmitEvent): void {
    event.preventDefault();
    requestRenameConfirm();
  }

  const onRenameEnhance: SubmitFunction = () => {
    pending = true;
    confirmOpen = false;
    return async ({ update }) => {
      pending = false;
      await update({ reset: false });
      await invalidateAll();
    };
  };
</script>

{#if !sheet.character_guid}
  <EmptyState
    testid="character-empty"
    message="No characters with a GUID are linked to your account yet. Join the game server once to register your character."
  />
{:else}
  <div class="space-y-6">
    <!-- Identity & Role Flags -->
    <Card testid="character-identity-card">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-xl font-semibold text-slate-100" data-testid="character-display-name">
              {sheet.name ?? 'Unnamed'}
            </h2>
            {#if sheet.flags.guild_abbreviation}
              <StatusBadge tone="info" testid="badge-guild">
                [{sheet.flags.guild_abbreviation}] {sheet.flags.guild_name ?? ''}
              </StatusBadge>
            {/if}
          </div>
          {#if sheet.custom_name && sheet.custom_name !== sheet.name}
            <p class="text-xs text-slate-400">
              In-game display: <span class="font-mono text-slate-200">{sheet.custom_name}</span>
            </p>
          {/if}
          <p class="text-xs text-slate-400">
            Last seen {sheet.last_online ? formatDate(sheet.last_online, true) : 'never'}
            {#if sheet.last_vehicle_key}
              · Last vehicle <span class="text-slate-200">{sheet.last_vehicle_key}</span>
            {/if}
          </p>
        </div>

        <div class="flex flex-wrap gap-2" data-testid="character-role-badges">
          {#if sheet.flags.is_gov_employee}
            <StatusBadge tone="ok" testid="badge-gov">
              Gov Employee · G{sheet.levels.gov}
            </StatusBadge>
          {:else}
            <StatusBadge tone="neutral" testid="badge-gov-inactive">Gov Inactive</StatusBadge>
          {/if}

          {#if sheet.flags.police_on_duty}
            <StatusBadge tone="info" testid="badge-police">Police On Duty</StatusBadge>
          {/if}

          {#if sheet.flags.rp_mode}
            <StatusBadge tone="info" testid="badge-rp">RP Mode</StatusBadge>
          {/if}

          {#if sheet.flags.is_wanted}
            <StatusBadge tone="danger" testid="badge-criminal">
              Wanted {'★'.repeat(Math.max(1, sheet.flags.wanted_stars))}
            </StatusBadge>
          {:else if sheet.totals.criminal_score > 0}
            <StatusBadge tone="warn" testid="badge-criminal-score">
              Criminal Record ({formatAmount(sheet.totals.criminal_score)})
            </StatusBadge>
          {/if}

          {#if sheet.flags.is_jailed}
            <StatusBadge tone="danger" testid="badge-jailed">Jailed</StatusBadge>
          {/if}

          {#if sheet.flags.is_name_locked}
            <StatusBadge tone="warn" testid="badge-name-locked">Name Locked</StatusBadge>
          {/if}
        </div>
      </div>
    </Card>

    <!-- Skill Levels Grid -->
    <Card title="Skill Levels" testid="character-levels-card">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {#each SKILL_ITEMS as skill (skill.key)}
          <div
            data-testid={`skill-${skill.key}`}
            class="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5"
          >
            <div class="text-xs text-slate-400">{skill.label}</div>
            <div class="mt-0.5 text-lg font-semibold text-slate-100 tabular-nums">
              Lv. {skill.level}
            </div>
          </div>
        {/each}
      </div>
    </Card>

    <!-- Totals & Contributions -->
    <Card title="Totals & Contributions" testid="character-totals-card">
      <dl class="grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-4">
        <div>
          <dt class="text-slate-400">Bank balance</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatAmount(sheet.totals.bank_balance)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Loan balance</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatAmount(sheet.totals.loan_balance)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Credit score</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {sheet.totals.credit_score} · {sheet.totals.credit_label}
          </dd>
        </div>
        {#if sheet.totals.cash !== null}
          <div>
            <dt class="text-slate-400">Wallet cash</dt>
            <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
              {formatAmount(sheet.totals.cash)}
            </dd>
          </div>
        {/if}
        <div>
          <dt class="text-slate-400">Deliveries</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatAmount(sheet.totals.deliveries_count)} ({formatAmount(
              sheet.totals.deliveries_payment + sheet.totals.deliveries_subsidy,
            )})
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Total donations</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatAmount(sheet.totals.total_donations)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Gov contributions</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatAmount(sheet.totals.gov_contributions)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Play time (verified)</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatDuration(sheet.totals.total_session_seconds)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Police confiscations</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatAmount(sheet.totals.police_confiscated_total)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Respect</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatAmount(sheet.totals.respect)}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">Saving / Repayment</dt>
          <dd class="mt-0.5 font-medium text-slate-100 tabular-nums">
            {formatPercent(sheet.totals.saving_rate)} / {formatPercent(
              sheet.totals.loan_repayment_rate,
            )}
          </dd>
        </div>
        <div>
          <dt class="text-slate-400">UBI preference</dt>
          <dd class="mt-0.5 font-medium text-slate-100">
            {sheet.flags.reject_ubi ? 'Opted out' : 'Receiving UBI'}
          </dd>
        </div>
      </dl>
    </Card>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Last Known Location (EP-14) -->
      <Card title="Last Known Location" testid="character-location-card">
        {#if location && location.x !== null && location.y !== null}
          <dl class="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-slate-400">Zone / Region</dt>
              <dd class="mt-0.5 font-medium text-slate-100" data-testid="location-region">
                {location.zone ?? location.region ?? 'Open World'}
              </dd>
            </div>
            <div>
              <dt class="text-slate-400">Nearest delivery point</dt>
              <dd class="mt-0.5 font-medium text-slate-100">
                {#if location.nearest_point}
                  {location.nearest_point}
                  {#if location.nearest_point_distance_m !== null}
                    <span class="text-xs text-slate-400">
                      ({formatAmount(location.nearest_point_distance_m)}m)
                    </span>
                  {/if}
                {:else}
                  —
                {/if}
              </dd>
            </div>
            <div>
              <dt class="text-slate-400">Coordinates (X, Y, Z)</dt>
              <dd
                class="mt-0.5 font-mono text-xs text-slate-200 tabular-nums"
                data-testid="location-coords"
              >
                {formatCoord(location.x)}, {formatCoord(location.y)}, {formatCoord(location.z)}
              </dd>
            </div>
            <div>
              <dt class="text-slate-400">Recorded at</dt>
              <dd class="mt-0.5 text-slate-200">
                {location.timestamp ? formatDate(location.timestamp, true) : 'Unknown'}
              </dd>
            </div>
            {#if location.vehicle_key}
              <div class="sm:col-span-2">
                <dt class="text-slate-400">Vehicle</dt>
                <dd class="mt-0.5 text-slate-200">{location.vehicle_key}</dd>
              </div>
            {/if}
          </dl>
        {:else}
          <p class="text-sm text-slate-400" data-testid="location-empty">
            No coordinates recorded yet for this character.
          </p>
        {/if}
      </Card>

      <!-- Inline Character Rename (EP-60) -->
      <Card title="Rename Character" testid="character-rename-card">
        <div class="space-y-3">
          <ul class="space-y-1 text-xs text-slate-400">
            <li>
              • Up to {sheet.rename_policy.max_length} characters after role tags are stripped.
            </li>
            <li>• Parentheses <code>(</code> and reserved staff/role tags are not allowed.</li>
            <li>• 5-minute cooldown between renames; updates live if your character is online.</li>
          </ul>

          {#if isLocked}
            <p
              data-testid="rename-locked-banner"
              class="rounded-md border border-amber-800 bg-amber-950/60 px-3 py-2 text-xs text-amber-200"
            >
              Admin name lock active ({sheet.rename_policy.forced_name}). Self-service renaming is
              disabled until an admin clears the lock.
            </p>
          {:else if cooldownSeconds > 0}
            <p
              data-testid="rename-cooldown-banner"
              class="rounded-md border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs text-slate-200"
            >
              Rename cooldown active: {cooldownSeconds}s remaining.
            </p>
          {/if}

          <form data-testid="rename-form" class="space-y-3" onsubmit={handleFormSubmit}>
            <div>
              <label for="character-rename-input" class="block text-sm text-slate-300">
                New character name
              </label>
              <input
                id="character-rename-input"
                name="name"
                type="text"
                maxlength={sheet.rename_policy.max_length}
                bind:value={newName}
                disabled={pending || isLocked}
                placeholder="Enter new name…"
                class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 disabled:opacity-50"
              />
            </div>

            {#if clientError}
              <p class="text-xs text-rose-300" role="alert" data-testid="rename-client-error">
                {clientError}
              </p>
            {:else if form?.action === 'rename' && form.error}
              <p class="text-xs text-rose-300" role="alert" data-testid="rename-server-error">
                {errorLabel(form.error, form.retry_after_s)}
              </p>
            {:else if form?.action === 'rename' && form.result}
              <p class="text-xs text-emerald-300" role="status" data-testid="rename-success">
                Renamed from {form.result.old_name} to
                <strong class="font-semibold">{form.result.name}</strong>
                {form.result.mod_notified
                  ? ' (pushed live in-game).'
                  : ' (applied to profile; will sync on next login).'}
              </p>
            {/if}

            <button
              type="button"
              data-testid="rename-submit"
              disabled={renameDisabled}
              onclick={requestRenameConfirm}
              class="rounded-md bg-sky-500 px-3 py-1.5 text-sm font-semibold text-sky-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? 'Renaming…' : 'Rename character'}
            </button>
          </form>

          <form
            bind:this={renameFormEl}
            method="post"
            action="?/rename"
            class="hidden"
            use:enhance={onRenameEnhance}
          >
            <input type="hidden" name="name" value={trimmedCandidate} />
          </form>
        </div>
      </Card>
    </div>
  </div>

  <ConfirmModal
    bind:open={confirmOpen}
    title="Confirm character rename"
    description={`Rename ${sheet.name ?? 'this character'} to "${trimmedCandidate}"?`}
    confirmLabel="Rename"
    tone="primary"
    busy={pending}
    onConfirm={() => renameFormEl?.requestSubmit()}
  />
{/if}
