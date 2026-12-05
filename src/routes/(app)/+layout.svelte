<script lang="ts">
  import { navigating, page } from '$app/state';
  import { avatarUrl } from '$lib/avatar';
  import CharacterSelector from '$lib/components/CharacterSelector.svelte';
  import NavLinks from '$lib/components/NavLinks.svelte';
  import type { NavItem } from '$lib/types';
  import type { Snippet } from 'svelte';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();

  // Return to the page the player was viewing after switching characters.
  const next = $derived(page.url.pathname + page.url.search);
  const current = $derived(page.url.pathname);
  const loading = $derived(navigating.to !== null);

  const items: NavItem[] = [
    { label: 'Dashboard', href: '/' },
    { label: 'Bank', href: '/bank' },
    { label: 'Deliveries', href: '/deliveries' },
    { label: 'Jobs', href: '/jobs' },
    { label: 'Chat', href: '/chat' },
    { label: 'Login streak', href: '/streak' },
    { label: 'Gov record', href: '/gov' },
    { label: 'Commands', href: '/commands' },
  ];
</script>

<svelte:head>
  <title>AMC Player Dashboard</title>
</svelte:head>

{#if !data.session}
  {@render children()}
{:else}
  <div class="flex min-h-screen flex-col bg-slate-950 text-slate-100">
    <a class="skip-link" href="#main-content">Skip to content</a>
    {#if loading}
      <div class="loading-bar" aria-hidden="true"></div>
      <span class="sr-only" role="status" aria-live="polite">Loading page…</span>
    {/if}
    <header
      class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-6"
    >
      <a href="/" class="text-sm font-semibold tracking-wide text-slate-100"> AMC Dashboard </a>
      <div class="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:gap-3">
        <img
          src={avatarUrl(data.session.sub, data.session.avatar)}
          alt=""
          width="32"
          height="32"
          class="h-8 w-8 shrink-0 rounded-full bg-slate-800"
        />
        <span class="max-w-[28vw] truncate text-sm text-slate-300 sm:max-w-[40vw]"
          >{data.session.name}</span
        >
        <CharacterSelector
          characters={data.characters}
          selectedGuid={data.selectedCharacter?.guid ?? null}
          {next}
        />
        {#if data.selectedCharacter}
          <span
            data-testid="active-character"
            class="rounded-full border border-sky-800 bg-sky-950/60 px-2.5 py-1 text-xs text-sky-200"
          >
            {data.selectedCharacter.name}
          </span>
        {/if}
        <form method="post" action="/auth/logout">
          <button
            type="submit"
            class="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>

    <div class="overflow-x-auto px-4 py-3 sm:px-6">
      <NavLinks {items} {current} />
    </div>

    <main
      id="main-content"
      tabindex="-1"
      class="flex-1 px-4 py-6 sm:px-6"
      aria-busy={loading}
      data-testid="main-content"
    >
      {@render children()}
    </main>
  </div>
{/if}
