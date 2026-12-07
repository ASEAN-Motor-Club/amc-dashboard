<script lang="ts">
  import { page } from '$app/state';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import ClubNewsCard from '$lib/components/cockpit/ClubNewsCard.svelte';
  import CockpitEventsCard from '$lib/components/cockpit/CockpitEventsCard.svelte';
  import CockpitRadioCard from '$lib/components/cockpit/CockpitRadioCard.svelte';
  import QuickActionsDeck from '$lib/components/cockpit/QuickActionsDeck.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import ActiveJobs from '$lib/components/home/ActiveJobs.svelte';
  import MoneyPanel from '$lib/components/home/MoneyPanel.svelte';
  import RecentDeliveries from '$lib/components/home/RecentDeliveries.svelte';
  import StatStrip from '$lib/components/home/StatStrip.svelte';
  import StreakSummary from '$lib/components/streak/StreakSummary.svelte';
  import { formatAmount } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const failed = $derived(page.url.searchParams.get('auth') === 'failed');

  // Each headline number prefers the endpoint that owns it and falls back to
  // the summary so a single failure still leaves a plausible strip.
  const balance = $derived(data.bank?.state === 'ok' ? data.bank.data.balance : null);
  const earned = $derived(
    data.deliveries?.state === 'ok'
      ? data.deliveries.data.totals.payment + data.deliveries.data.totals.subsidy
      : null,
  );
  // The summary owns the 30-day count; the deliveries slice only fills in when
  // the summary call failed, so the tile never shows a truncated-history count.
  const deliveries = $derived(
    data.summary?.state === 'ok'
      ? data.summary.data.deliveries_30d
      : data.deliveries?.state === 'ok'
        ? data.deliveries.data.totals.count
        : null,
  );
  const activeJobs = $derived(
    data.jobs?.state === 'ok'
      ? data.jobs.data.active.length
      : data.summary?.state === 'ok'
        ? data.summary.data.active_jobs
        : null,
  );
  const govActive = $derived(data.summary?.state === 'ok' && data.summary.data.is_gov_employee);

  const characterGuid = $derived(
    (data.summary?.state === 'ok' ? data.summary.data.character_guid : null) ??
      (data.bank?.state === 'ok' ? data.bank.data.character_guid : null),
  );
  const characterName = $derived(
    (data.summary?.state === 'ok' ? data.summary.data.character_name : null) ??
      (data.bank?.state === 'ok' ? data.bank.data.character_name : null),
  );
  const discordName = $derived(
    data.me?.state === 'ok'
      ? (data.me.data.discord_name ?? characterName ?? data.session?.name ?? 'club member')
      : 'club member',
  );

  const communityData = $derived(data.community?.state === 'ok' ? data.community.data : null);
  const radioData = $derived(data.radio?.state === 'ok' ? data.radio.data : null);
  const eventsData = $derived(data.events?.state === 'ok' ? data.events.data : null);
</script>

<svelte:head>
  <title>AMC Player Dashboard</title>
  <meta
    name="description"
    content="Member-only dashboard for ASEAN Motor Club players: login streak, bank, deliveries, jobs, events, radio, and community."
  />
</svelte:head>

{#if data.guest}
  <main class="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-16">
    <div class="space-y-4">
      <p class="text-sm font-medium tracking-[0.2em] text-sky-300 uppercase">ASEAN Motor Club</p>
      <h1 class="text-4xl font-semibold tracking-tight sm:text-5xl">Your player dashboard</h1>
      <p class="max-w-xl text-base text-slate-300">
        Your login streak and shield days, bank balance, deliveries, jobs and government record —
        the same numbers you get from in-game commands, from your browser.
      </p>
    </div>

    {#if failed}
      <p role="alert" class="state-error">Sign-in failed. Please try again.</p>
    {/if}

    <div>
      <div class="flex flex-wrap items-center gap-3">
        <a
          href="/auth/steam/login?next=%2F"
          data-sveltekit-reload
          data-testid="steam-login-button"
          class="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-3 font-medium text-slate-950 transition hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        >
          Sign in with Steam
        </a>
        <a
          href="/auth/login?next=%2F"
          data-sveltekit-reload
          data-testid="discord-login-button"
          class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
        >
          Sign in with Discord
        </a>
      </div>
      <p class="mt-3 text-sm text-slate-300">
        Sign in with Steam directly (no Discord required), or use Discord with club membership.
      </p>
    </div>
  </main>
{:else}
  <section class="mx-auto max-w-6xl space-y-6">
    <header class="space-y-1">
      <p class="text-xs tracking-[0.2em] text-sky-300 uppercase">Club Cockpit</p>
      <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">Overview</h1>
        <p class="text-sm text-slate-400" data-testid="home-greeting">
          Welcome back, {discordName}.
        </p>
        {#if govActive}
          <span
            class="rounded border border-emerald-800 bg-emerald-950/60 px-1.5 py-0.5 text-xs text-emerald-200"
            data-testid="home-gov-badge"
          >
            Gov employee
          </span>
        {/if}
      </div>
      <CharacterScope {characterGuid} {characterName} />
    </header>

    <StatStrip {balance} {earned} {deliveries} {activeJobs} />

    <div class="grid gap-4 lg:grid-cols-3">
      <div class="min-w-0 space-y-4 lg:col-span-2">
        <QuickActionsDeck />

        {#if data.streak?.state === 'ok'}
          <StreakSummary streak={data.streak.data} />
        {:else if data.streak}
          <FetchError
            state={data.streak.state === 'error' ? 'error' : data.streak.state}
            resource="login streak"
            status={data.streak.state === 'error' ? data.streak.status : undefined}
          />
        {/if}

        <div class="grid gap-4 sm:grid-cols-2">
          <CockpitEventsCard events={eventsData} />
          <ClubNewsCard community={communityData} />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          {#if data.deliveries?.state === 'ok'}
            <RecentDeliveries
              deliveries={data.deliveries.data.deliveries}
              totals={data.deliveries.data.totals}
            />
          {:else if data.deliveries}
            <FetchError
              state={data.deliveries.state === 'error' ? 'error' : data.deliveries.state}
              resource="deliveries"
              status={data.deliveries.state === 'error' ? data.deliveries.status : undefined}
            />
          {/if}

          {#if data.jobs?.state === 'ok'}
            <ActiveJobs jobs={data.jobs.data.active.slice(0, 3)} />
          {:else if data.jobs}
            <FetchError
              state={data.jobs.state === 'error' ? 'error' : data.jobs.state}
              resource="jobs"
              status={data.jobs.state === 'error' ? data.jobs.status : undefined}
            />
          {/if}
        </div>
      </div>

      <div class="min-w-0 space-y-4">
        {#if data.bank?.state === 'ok'}
          <MoneyPanel bank={data.bank.data} />
        {:else if data.bank}
          <FetchError
            state={data.bank.state === 'error' ? 'error' : data.bank.state}
            resource="bank"
            status={data.bank.state === 'error' ? data.bank.status : undefined}
          />
        {/if}

        <CockpitRadioCard radio={radioData} />

        {#if data.me?.state === 'ok'}
          <section class="card" aria-label="Your characters" data-testid="characters">
            <h2 class="card-title">Your characters</h2>
            {#if data.characters.length === 0}
              <p class="mt-2 text-sm text-slate-400" data-testid="characters-empty">
                No linked characters yet.
              </p>
            {:else}
              <ul class="mt-2 space-y-1 text-sm text-slate-300">
                {#each data.characters as character (character.guid)}
                  <li class="flex items-baseline justify-between gap-2">
                    <span class="truncate">{character.name}</span>
                    {#if character.guid === characterGuid}
                      <span class="shrink-0 text-xs text-sky-300">viewing</span>
                    {/if}
                  </li>
                {/each}
              </ul>
            {/if}
            <p class="mt-3 text-xs text-slate-400">Switch characters from the header.</p>
          </section>
        {/if}

        <section class="card" aria-label="Shortcuts">
          <h2 class="card-title">Shortcuts</h2>
          <ul class="mt-2 flex flex-wrap gap-2 text-sm">
            {#each [{ label: 'Login streak', href: '/streak' }, { label: 'Bank', href: '/bank' }, { label: 'Deliveries', href: '/deliveries' }, { label: 'Jobs', href: '/jobs' }, { label: 'Chat', href: '/chat' }, { label: 'Gov record', href: '/gov' }, { label: 'Commands', href: '/commands' }] as link (link.href)}
              <li>
                <a
                  href={link.href}
                  class="rounded border border-slate-700 px-2 py-1 text-slate-300 transition hover:border-slate-500 hover:text-white"
                >
                  {link.label}
                </a>
              </li>
            {/each}
          </ul>
          {#if data.summary?.state === 'ok'}
            <p class="mt-3 text-xs text-slate-400 tabular-nums">
              {formatAmount(data.summary.data.characters)}
              linked
              {data.summary.data.characters === 1 ? 'character' : 'characters'}
            </p>
          {/if}
        </section>

        {#if data.summary && data.summary.state !== 'ok'}
          <FetchError
            state={data.summary.state === 'error' ? 'error' : data.summary.state}
            resource="summary"
            status={data.summary.state === 'error' ? data.summary.status : undefined}
          />
        {/if}
        {#if data.me && data.me.state !== 'ok'}
          <FetchError
            state={data.me.state === 'error' ? 'error' : data.me.state}
            resource="player data"
            status={data.me.state === 'error' ? data.me.status : undefined}
          />
        {/if}
      </div>
    </div>
  </section>
{/if}
