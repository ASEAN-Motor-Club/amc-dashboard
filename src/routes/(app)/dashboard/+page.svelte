<script lang="ts">
  import FetchError from '$lib/components/FetchError.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import { formatAmount } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const links = [
    {
      label: 'Bank',
      href: '/dashboard/bank',
      value: (s: { loan_balance: number }) => formatAmount(s.loan_balance),
      unit: 'loan balance',
    },
    {
      label: 'Deliveries',
      href: '/dashboard/deliveries',
      value: (s: { deliveries_30d: number }) => formatAmount(s.deliveries_30d),
      unit: 'in 30 days',
    },
    {
      label: 'Jobs',
      href: '/dashboard/jobs',
      value: (s: { active_jobs: number }) => formatAmount(s.active_jobs),
      unit: 'active',
    },
    {
      label: 'Gov record',
      href: '/dashboard/gov',
      value: (s: { is_gov_employee: boolean }) => (s.is_gov_employee ? 'Active' : 'Inactive'),
      unit: 'status',
    },
  ];
</script>

<svelte:head>
  <title>Dashboard · AMC Player Dashboard</title>
</svelte:head>

<section class="mx-auto max-w-4xl space-y-6">
  <div>
    <h1>Overview</h1>
    <p class="mt-1 text-sm text-slate-400">
      Signed in as {data.me.state === 'ok' ? data.me.data.discord_name : 'a club member'}.
    </p>
  </div>

  {#if data.summary.state === 'ok'}
    <CharacterScope
      characterGuid={data.summary.data.character_guid}
      characterName={data.summary.data.character_name}
    />
    <div class="grid gap-4 sm:grid-cols-2" data-testid="summary-cards">
      {#each links as link (link.label)}
        <a
          href={link.href}
          data-testid="summary-card"
          class="rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-slate-600"
        >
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
    <section
      class="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
      data-testid="characters"
    >
      <h2 class="text-lg font-semibold">Your characters (switch in header)</h2>
      <ul class="mt-2 space-y-1 text-sm text-slate-400">
        {#each data.me.data.characters as character (character.id)}
          <li>{character.name}</li>
        {/each}
      </ul>
    </section>
  {:else}
    <FetchError
      state={data.me.state === 'error' ? 'error' : data.me.state}
      resource="player data"
      status={data.me.state === 'error' ? data.me.status : undefined}
    />
  {/if}
</section>
