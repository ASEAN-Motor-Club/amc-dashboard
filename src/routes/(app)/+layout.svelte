<script lang="ts">
  import { navigating, page } from '$app/state';
  import { avatarUrl } from '$lib/avatar';
  import CharacterSelector from '$lib/components/CharacterSelector.svelte';
  import RadioMiniPlayer from '$lib/components/radio/RadioMiniPlayer.svelte';
  import LiveStatusPill from '$lib/components/shell/LiveStatusPill.svelte';
  import LocaleSwitcher from '$lib/components/shell/LocaleSwitcher.svelte';
  import MobileDrawer from '$lib/components/shell/MobileDrawer.svelte';
  import SidebarNav from '$lib/components/shell/SidebarNav.svelte';
  import { normalizeLocale, t } from '$lib/i18n';
  import { navGroupsFromRoutes } from '$lib/routes';
  import { liveStream } from '$lib/stores/liveStream.svelte';
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import type { LayoutData } from './$types';

  const SIDEBAR_STORAGE_KEY = 'amc-sidebar-collapsed';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();

  // Return to the page the player was viewing after switching characters.
  const next = $derived(page.url.pathname + page.url.search);
  const current = $derived(page.url.pathname);
  const loading = $derived(navigating.to !== null);
  const groups = $derived(navGroupsFromRoutes(data.capabilities ?? null));
  const locale = $derived(normalizeLocale(data.locale));
  const hasSession = $derived(Boolean(data.session));
  const activeCharGuid = $derived(data.selectedCharacter?.guid ?? null);

  let sidebarCollapsed = $state(false);
  let mobileNavOpen = $state(false);

  $effect(() => {
    if (!hasSession) {
      liveStream.disconnect();
      return;
    }
    liveStream.connect(activeCharGuid);
    return () => {
      liveStream.disconnect();
    };
  });

  onMount(() => {
    try {
      sidebarCollapsed = localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
    } catch {
      // Ignore storage access failures.
    }
  });

  function toggleSidebar(): void {
    sidebarCollapsed = !sidebarCollapsed;
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      // Ignore storage access failures.
    }
  }
</script>

<svelte:head>
  <title>AMC Player Dashboard</title>
</svelte:head>

{#if !data.session}
  {@render children()}
{:else}
  <div class="flex min-h-screen flex-col bg-slate-950 text-slate-100">
    <a class="skip-link" href="#main-content"
      >{t(locale, 'shell.skipToContent', 'Skip to content')}</a
    >
    {#if loading}
      <div class="loading-bar" aria-hidden="true"></div>
      <span class="sr-only" role="status" aria-live="polite"
        >{t(locale, 'shell.loadingPage', 'Loading page…')}</span
      >
    {/if}

    <header
      class="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur sm:px-6"
    >
      <div class="flex items-center gap-2.5">
        <button
          type="button"
          onclick={() => (mobileNavOpen = true)}
          aria-label={t(locale, 'shell.openMenu', 'Open navigation menu')}
          aria-expanded={mobileNavOpen}
          class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
        >
          <svg
            class="h-4 w-4"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
          >
            <path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke-linecap="round" />
          </svg>
        </button>
        <a href="/" class="text-sm font-semibold tracking-wide text-slate-100">
          {t(locale, 'shell.appTitle', 'AMC Dashboard')}
        </a>
      </div>

      <div class="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:gap-3">
        <LiveStatusPill />
        <RadioMiniPlayer />
        <LocaleSwitcher {locale} />
        {#if data.session.provider === 'steam' && !data.session.avatar}
          <span
            data-testid="steam-avatar-badge"
            aria-hidden="true"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-700/70 bg-slate-800 text-xs font-semibold text-sky-200"
          >
            {(data.session.name || 'ST').slice(0, 2).toUpperCase()}
          </span>
        {:else}
          <img
            src={avatarUrl(data.session.sub, data.session.avatar)}
            alt=""
            width="32"
            height="32"
            class="h-8 w-8 shrink-0 rounded-full bg-slate-800"
          />
        {/if}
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
            {t(locale, 'shell.logout', 'Sign out')}
          </button>
        </form>
      </div>
    </header>

    <div class="flex min-h-0 flex-1">
      <SidebarNav
        {groups}
        {current}
        {locale}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
      />

      <main
        id="main-content"
        tabindex="-1"
        class="min-w-0 flex-1 px-4 py-6 sm:px-6"
        aria-busy={loading}
        data-testid="main-content"
      >
        {@render children()}
      </main>
    </div>

    <MobileDrawer
      open={mobileNavOpen}
      onClose={() => (mobileNavOpen = false)}
      {groups}
      {current}
      {locale}
    />
  </div>
{/if}
