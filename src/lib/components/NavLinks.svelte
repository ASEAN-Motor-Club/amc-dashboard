<script lang="ts">
  import type { NavItem } from '$lib/types';

  let { items, current = '' }: { items: NavItem[]; current?: string } = $props();

  /** `/` is exact; every other section also owns its child routes. */
  function isActive(href: string): boolean {
    if (href === '/') return current === '/';
    return current === href || current.startsWith(`${href}/`);
  }
</script>

<nav
  aria-label="Dashboard sections"
  class="flex gap-2 overflow-x-auto pb-1 text-sm"
  data-testid="dashboard-nav"
>
  {#each items as item (item.label)}
    {#if item.href}
      <a
        href={item.href}
        aria-current={isActive(item.href) ? 'page' : undefined}
        data-testid="nav-link"
        class="nav-link"
      >
        {item.label}
      </a>
    {:else}
      <span
        aria-disabled="true"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-800 px-3 py-1.5 whitespace-nowrap text-slate-400"
      >
        {item.label}
        <span class="text-[10px] tracking-wide uppercase">soon</span>
      </span>
    {/if}
  {/each}
</nav>
