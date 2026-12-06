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
  <p class="text-xs tracking-wide text-slate-400 uppercase">Login streak</p>
  <p class="mt-1 flex items-baseline gap-2">
    <span data-testid="streak-current" class="text-3xl font-semibold tabular-nums">
      {streak.current_streak}
    </span>
    <span class="text-sm text-slate-400">{dayWord} in a row</span>
  </p>

  <p data-testid="streak-claim" class="mt-2 text-sm text-slate-300">
    {#if streak.claimed_today}
      Today's reward is claimed. Come back tomorrow for
      {formatAmount(streak.next_reward)}.
    {:else}
      Log in today to claim {formatAmount(streak.next_reward)}.
    {/if}
  </p>

  <dl class="mt-5 grid gap-4 text-sm sm:grid-cols-2">
    <div>
      <dt class="text-slate-400">Shield days</dt>
      <dd data-testid="streak-shields" class="mt-0.5 font-medium tabular-nums">
        {streak.shields_available} available
        {#if streak.shields_used > 0}
          <span class="text-slate-400">
            · {streak.shields_used} spent of {streak.shields_earned} earned
          </span>
        {/if}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Name tag</dt>
      <dd data-testid="streak-tag" class="mt-0.5 font-medium tabular-nums">
        {#if streak.name_tag}
          <span class="rounded border border-sky-800 bg-sky-950/60 px-1.5 py-0.5 text-sky-200">
            {streak.name_tag}
          </span>
        {:else}
          <span class="text-slate-400">
            Unlocks after {streak.tag_min_streak} days
          </span>
        {/if}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Daily reward cap</dt>
      <dd data-testid="streak-cap" class="mt-0.5 font-medium tabular-nums">
        {formatAmount(streak.max_reward)}
      </dd>
    </div>
    <div>
      <dt class="text-slate-400">Last claim</dt>
      <dd data-testid="streak-last-claim" class="mt-0.5 font-medium">
        {streak.last_claim_date ? formatDate(streak.last_claim_date) : 'Never claimed'}
      </dd>
    </div>
  </dl>

  <div class="mt-5">
    <div class="flex items-baseline justify-between gap-2 text-sm">
      <span class="text-slate-400">Next shield day</span>
      <span data-testid="streak-next-shield" class="text-slate-300 tabular-nums">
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
      class="mt-2 h-2 overflow-hidden rounded-full bg-slate-800"
    >
      <div class="h-full rounded-full bg-sky-600" style="width: {shieldProgress}%"></div>
    </div>
    <p class="mt-2 text-xs text-slate-400">
      A shield day is banked every {streak.shield_every_days} consecutive login days. Missing a single
      day spends one and keeps the streak alive.
    </p>
  </div>
</section>
