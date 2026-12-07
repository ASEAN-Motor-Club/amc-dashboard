<script lang="ts">
  import { formatAmount, formatDate, progressPercent } from '$lib/format';
  import type { StreakResponse } from '$lib/types';

  let { streak }: { streak: StreakResponse } = $props();

  const shieldProgress = $derived(
    progressPercent(streak.shield_every_days - streak.next_shield_in, streak.shield_every_days),
  );
  const dayWord = $derived(streak.current_streak === 1 ? 'day' : 'days');
</script>

<section aria-label="Login streak" class="card">
  <p class="text-fg-muted text-xs font-medium">Login streak</p>
  <p class="mt-1 flex items-baseline gap-2">
    <span
      data-testid="streak-current"
      class="text-fg font-mono text-3xl font-semibold tabular-nums"
    >
      {streak.current_streak}
    </span>
    <span class="text-fg-muted text-sm">{dayWord} in a row</span>
  </p>

  <p data-testid="streak-claim" class="text-fg-secondary mt-2 text-sm">
    {#if streak.claimed_today}
      Today's reward is claimed. Come back tomorrow for
      {formatAmount(streak.next_reward)}.
    {:else}
      Log in today to claim {formatAmount(streak.next_reward)}.
    {/if}
  </p>

  <dl class="mt-5 grid gap-4 text-sm sm:grid-cols-2">
    <div>
      <dt class="text-fg-muted">Shield days</dt>
      <dd data-testid="streak-shields" class="text-fg mt-0.5 font-mono font-medium tabular-nums">
        {streak.shields_available} available
        {#if streak.shields_used > 0}
          <span class="text-fg-muted font-sans">
            · {streak.shields_used} spent of {streak.shields_earned} earned
          </span>
        {/if}
      </dd>
    </div>
    <div>
      <dt class="text-fg-muted">Name tag</dt>
      <dd data-testid="streak-tag" class="mt-0.5 font-medium tabular-nums">
        {#if streak.name_tag}
          <span
            class="border-accent bg-accent-soft text-accent inline-flex items-center rounded-[2px] border-l-2 px-2 py-0.5 text-xs font-medium"
          >
            {streak.name_tag}
          </span>
        {:else}
          <span class="text-fg-muted">
            Unlocks after {streak.tag_min_streak} days
          </span>
        {/if}
      </dd>
    </div>
    <div>
      <dt class="text-fg-muted">Daily reward cap</dt>
      <dd data-testid="streak-cap" class="text-fg mt-0.5 font-mono font-medium tabular-nums">
        {formatAmount(streak.max_reward)}
      </dd>
    </div>
    <div>
      <dt class="text-fg-muted">Last claim</dt>
      <dd data-testid="streak-last-claim" class="text-fg mt-0.5 font-medium">
        {streak.last_claim_date ? formatDate(streak.last_claim_date) : 'Never claimed'}
      </dd>
    </div>
  </dl>

  <div class="mt-5">
    <div class="flex items-baseline justify-between gap-2 text-sm">
      <span class="text-fg-muted">Next shield day</span>
      <span data-testid="streak-next-shield" class="text-fg-secondary font-mono tabular-nums">
        {streak.shield_every_days - streak.next_shield_in} of {streak.shield_every_days} days ({streak.next_shield_in}
        left)
      </span>
    </div>
    <div
      data-testid="streak-shield-progress"
      role="progressbar"
      aria-label="Progress to the next shield day"
      aria-valuemin={0}
      aria-valuemax={streak.shield_every_days}
      aria-valuenow={streak.shield_every_days - streak.next_shield_in}
      class="bg-sunk mt-2 h-2 overflow-hidden"
    >
      <div class="bg-accent h-full" style="width: {shieldProgress}%"></div>
    </div>
    <p class="text-fg-muted mt-2 text-xs">
      A shield day is banked every {streak.shield_every_days} consecutive login days. Missing a single
      day spends one and keeps the streak alive.
    </p>
  </div>
</section>
