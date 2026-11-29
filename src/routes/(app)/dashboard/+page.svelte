<script lang="ts">
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head>
  <title>Dashboard · AMC Player Dashboard</title>
</svelte:head>

<section class="mx-auto max-w-3xl space-y-6">
  <div>
    <h1 class="text-2xl font-semibold">Overview</h1>
    <p class="mt-1 text-sm text-slate-400">
      Signed in as {data.me.state === 'ok' ? data.me.data.discord_name : 'a club member'}.
    </p>
  </div>

  {#if data.me.state === 'ok'}
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Account</p>
        <p class="mt-2 text-lg font-medium tabular-nums">
          {data.me.data.verified ? 'Verified' : 'Not verified'}
        </p>
        <p class="mt-1 text-sm text-slate-400">
          {data.me.data.member ? 'Club member' : 'Guild membership not found'}
        </p>
      </div>
      <div class="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <p class="text-xs tracking-wide text-slate-400 uppercase">Characters</p>
        <p class="mt-2 text-lg font-medium tabular-nums">{data.me.data.characters.length}</p>
        <ul class="mt-2 space-y-1 text-sm text-slate-400">
          {#each data.me.data.characters as character (character.id)}
            <li>{character.name}</li>
          {/each}
        </ul>
      </div>
    </div>
  {:else if data.me.state === 'not_linked'}
    <p class="rounded-lg border border-amber-900 bg-amber-950/30 p-4 text-amber-200">
      Your Discord account is not linked to a player yet.
    </p>
  {:else if data.me.state === 'not_member'}
    <p class="rounded-lg border border-amber-900 bg-amber-950/30 p-4 text-amber-200">
      Dashboard access requires club membership.
    </p>
  {:else}
    <p role="alert" class="rounded-lg border border-rose-900 bg-rose-950/30 p-4 text-rose-200">
      Your player data could not be loaded. Please try again later.
    </p>
  {/if}

  <p class="text-sm text-slate-500">
    Bank, deliveries, jobs, gov record and commands arrive in later releases.
  </p>
</section>
