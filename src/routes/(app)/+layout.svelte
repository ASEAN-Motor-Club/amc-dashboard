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
  import ThemeSwitcher from '$lib/theme/ThemeSwitcher.svelte';
  import { normalizeTheme } from '$lib/theme/themes';
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import type { LayoutData } from './$types';

  const SIDEBAR_STORAGE_KEY = 'amc-sidebar-collapsed';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();

  const next = $derived(page.url.pathname + page.url.search);
  const current = $derived(page.url.pathname);
  const loading = $derived(navigating.to !== null);
  const groups = $derived(navGroupsFromRoutes(data.capabilities ?? null));
  const locale = $derived(normalizeLocale(data.locale));
  const theme = $derived(normalizeTheme(data.theme));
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
  <div class="text-fg min-h-screen">
    <div class="border-rule mx-auto flex max-w-6xl items-center justify-between border-b px-6 py-3">
      <a href="/" class="font-display text-fg text-base font-semibold tracking-tight">
        ASEAN Motor Club
      </a>
      <ThemeSwitcher {theme} />
    </div>
    {@render children()}
  </div>
{:else}
  <div class="text-fg flex min-h-screen flex-col">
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
      class="border-rule bg-canvas/95 sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 backdrop-blur-sm sm:px-6"
    >
      <div class="flex items-center gap-3">
        <button
          type="button"
          onclick={() => (mobileNavOpen = true)}
          aria-label={t(locale, 'shell.openMenu', 'Open navigation menu')}
          aria-expanded={mobileNavOpen}
          class="border-rule text-fg-muted hover:bg-hover hover:text-fg inline-flex h-8 w-8 items-center justify-center rounded-[2px] border lg:hidden"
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
        <a href="/" class="font-display text-fg text-base font-semibold tracking-tight">
          {t(locale, 'shell.appTitle', 'AMC Dashboard')}
        </a>
      </div>

      <div class="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:gap-3">
        <LiveStatusPill />
        <RadioMiniPlayer />
        <ThemeSwitcher {theme} />
        <LocaleSwitcher {locale} />
        {#if data.session.provider === 'steam' && !data.session.avatar}
          <span
            data-testid="steam-avatar-badge"
            aria-hidden="true"
            class="border-rule-strong bg-panel text-fg flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border font-mono text-xs font-semibold"
          >
            {(data.session.name || 'ST').slice(0, 2).toUpperCase()}
          </span>
        {:else}
          <img
            src={avatarUrl(data.session.sub, data.session.avatar)}
            alt=""
            width="28"
            height="28"
            class="border-rule bg-panel h-7 w-7 shrink-0 rounded-[2px] border"
          />
        {/if}
        <span class="text-fg-secondary max-w-[28vw] truncate text-sm sm:max-w-[40vw]"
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
            class="border-accent bg-panel text-fg border-l-2 px-2 py-0.5 font-mono text-xs"
          >
            {data.selectedCharacter.name}
          </span>
        {/if}
        <form method="post" action="/auth/logout">
          <button type="submit" class="btn-secondary px-2.5 py-1 text-xs">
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
        class="min-w-0 flex-1 px-4 py-6 sm:px-8"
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
