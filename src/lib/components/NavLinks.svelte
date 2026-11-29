<script lang="ts">
  import type { NavItem } from '$lib/types';

  let { items }: { items: NavItem[] } = $props();
</script>

<nav aria-label="Dashboard sections" class="flex flex-wrap items-center gap-2 text-sm">
  {#each items as item (item.label)}
    {#if item.href}
      <a
        href={item.href}
        class="rounded-md bg-slate-800 px-3 py-1.5 font-medium text-slate-100 hover:bg-slate-700"
      >
        {item.label}
      </a>
    {:else}
      <span
        aria-disabled="true"
        class="inline-flex items-center gap-1.5 rounded-md border border-slate-800 px-3 py-1.5 text-slate-500"
      >
        {item.label}
        <span class="text-[10px] tracking-wide uppercase">soon</span>
      </span>
    {/if}
  {/each}
</nav>
