<script lang="ts">
  import { page } from '$app/state';

  const failed = $derived(page.url.searchParams.get('auth') === 'failed');
</script>

<svelte:head>
  <title>AMC Player Dashboard</title>
  <meta
    name="description"
    content="Member-only dashboard for ASEAN Motor Club players: bank, deliveries, jobs and government record."
  />
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-16">
  <div class="space-y-4">
    <p class="text-sm font-medium tracking-[0.2em] text-sky-400 uppercase">ASEAN Motor Club</p>
    <h1 class="text-4xl font-semibold tracking-tight sm:text-5xl">Your player dashboard</h1>
    <p class="max-w-xl text-base text-slate-400">
      See the same bank balance, deliveries, jobs and government record you already get from in-game
      commands — from your browser. Read-only in this first release.
    </p>
  </div>

  {#if failed}
    <p
      role="alert"
      class="rounded-lg border border-rose-900 bg-rose-950/40 px-4 py-3 text-rose-200"
    >
      Sign-in failed. Please try again.
    </p>
  {/if}

  <div>
    <a
      href="/auth/login?next=%2Fdashboard"
      data-sveltekit-reload
      class="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-3 font-medium text-white transition hover:bg-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
    >
      Sign in with Discord
    </a>
    <p class="mt-3 text-sm text-slate-500">Club membership is checked from your Discord guilds.</p>
  </div>
</main>
