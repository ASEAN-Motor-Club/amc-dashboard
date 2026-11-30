<script lang="ts">
  import { page } from '$app/state';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import { formatAmount } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const failed = $derived(page.url.searchParams.get('auth') === 'failed');

  const links = [
    {
      label: 'Bank',
      href: '/bank',
      value: (s: { loan_balance: number }) => formatAmount(s.loan_balance),
      unit: 'loan balance',
    },
    {
      label: 'Deliveries',
      href: '/deliveries',
      value: (s: { deliveries_30d: number }) => formatAmount(s.deliveries_30d),
      unit: 'in 30 days',
    },
    {
      label: 'Jobs',
      href: '/jobs',
      value: (s: { active_jobs: number }) => formatAmount(s.active_jobs),
      unit: 'active',
    },
    {
      label: 'Gov record',
      href: '/gov',
      value: (s: { is_gov_employee: boolean }) => (s.is_gov_employee ? 'Active' : 'Inactive'),
      unit: 'status',
    },
  ];
</script>

<svelte:head>
  <title>AMC Player Dashboard</title>
  <meta
    name="description"
    content="Member-only dashboard for ASEAN Motor Club players: bank, deliveries, jobs and government record."
  />
</svelte:head>

{#if data.guest}
  <main class="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-16">
    <div class="space-y-4">
      <p class="text-sm font-medium tracking-[0.2em] text-sky-300 uppercase">ASEAN Motor Club</p>
      <h1 class="text-4xl font-semibold tracking-tight sm:text-5xl">Your player dashboard</h1>
      <p class="max-w-xl text-base text-slate-300">
        See the same bank balance, deliveries, jobs and government record you already get from
        in-game commands — from your browser.
      </p>
    </div>

    {#if failed}
      <p role="alert" class="state-error">Sign-in failed. Please try again.</p>
    {/if}

    <div>
      <a
        href="/auth/login?next=%2F"
        data-sveltekit-reload
        class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
      >
        Sign in with Discord
      </a>
      <p class="mt-3 text-sm text-slate-300">
        Club membership is checked from your Discord guilds.
      </p>
    </div>
  </main>
{:else}
  <section class="mx-auto max-w-4xl space-y-6">
    <PageHeader
      title="Overview"
      description="Signed in as {data.me.state === 'ok'
        ? (data.me.data.discord_name ?? 'a club member')
        : 'a club member'}."
    />

    {#if data.summary.state === 'ok'}
      <CharacterScope
        characterGuid={data.summary.data.character_guid}
        characterName={data.summary.data.character_name}
      />
      <div class="grid gap-4 sm:grid-cols-2" data-testid="summary-cards">
        {#each links as link (link.label)}
          <a href={link.href} data-testid="summary-card" class="card hover:border-slate-600">
            <p class="text-xs tracking-wide text-slate-400 uppercase">{link.label}</p>
            <p
              data-testid={`summary-${link.label.toLowerCase().replace(' ', '-')}`}
              class="mt-2 text-lg font-medium tabular-nums"
            >
              {link.value(data.summary.data)}
            </p>
            <p class="mt-1 text-sm text-slate-400">{link.unit}</p>
          </a>
        {/each}
      </div>
    {:else}
      <FetchError
        state={data.summary.state}
        resource="summary"
        status={data.summary.state === 'error' ? data.summary.status : undefined}
      />
    {/if}

    {#if data.me.state === 'ok'}
      <Card title="Your characters (switch in header)" testid="characters">
        {#if data.me.data.characters.length === 0}
          <EmptyState testid="characters-empty" message="No linked characters yet." />
        {:else}
          <ul class="mt-2 space-y-1 text-sm text-slate-400">
            {#each data.me.data.characters as character (character.id)}
              <li>{character.name}</li>
            {/each}
          </ul>
        {/if}
      </Card>
    {:else}
      <FetchError
        state={data.me.state === 'error' ? 'error' : data.me.state}
        resource="player data"
        status={data.me.state === 'error' ? data.me.status : undefined}
      />
    {/if}
  </section>
{/if}
