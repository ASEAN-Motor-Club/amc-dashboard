<script lang="ts">
  import { groupLabelKey, normalizeLocale, t } from '$lib/i18n';
  import type { NavGroup } from '$lib/routes';

  let {
    groups,
    current = '',
    collapsed = false,
    locale = 'en',
    onToggleCollapse,
  }: {
    groups: NavGroup[];
    current?: string;
    collapsed?: boolean;
    locale?: string | null;
    onToggleCollapse?: () => void;
  } = $props();

  const activeLocale = $derived(normalizeLocale(locale));

  /** `/` is exact; every other section also owns its child routes. */
  function isActive(href: string): boolean {
    if (href === '/') return current === '/';
    return current === href || current.startsWith(`${href}/`);
  }

  function badgeText(label: string): string {
    const words = label.trim().split(/\s+/);
    if (words.length >= 2) {
      return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
    }
    return label.slice(0, 2).toUpperCase();
  }
</script>

<aside
  class="border-rule bg-canvas hidden border-r transition-[width] duration-150 lg:flex lg:shrink-0 lg:flex-col {collapsed
    ? 'w-16'
    : 'w-56'}"
>
  <div class="border-rule flex items-center justify-end border-b px-2.5 py-2">
    <button
      type="button"
      onclick={onToggleCollapse}
      aria-expanded={!collapsed}
      aria-label={t(
        activeLocale,
        collapsed ? 'shell.expandSidebar' : 'shell.collapseSidebar',
        collapsed ? 'Expand sidebar' : 'Collapse sidebar',
      )}
      class="text-fg-muted hover:bg-hover hover:text-fg inline-flex h-7 w-7 items-center justify-center rounded-[2px]"
    >
      <svg
        class="h-4 w-4 transition-transform {collapsed ? 'rotate-180' : ''}"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        aria-hidden="true"
      >
        <path d="M10 3.5 5.5 8 10 12.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </div>

  <nav
    aria-label={t(activeLocale, 'shell.dashboardSections', 'Dashboard sections')}
    data-testid="dashboard-nav"
    class="flex-1 space-y-5 overflow-y-auto px-2.5 py-4 text-sm"
  >
    {#each groups as group (group.group)}
      {@const headingId = `sidebar-group-${group.group.toLowerCase()}`}
      {@const groupLabel = t(activeLocale, groupLabelKey(group.group), group.group)}
      <div role="group" aria-labelledby={headingId}>
        <p
          id={headingId}
          class={collapsed ? 'sr-only' : 'text-fg-muted mb-1.5 px-2.5 text-xs font-medium'}
        >
          {groupLabel}
        </p>
        <ul class="space-y-0.5">
          {#each group.items as item (item.path)}
            {@const active = isActive(item.path)}
            {@const itemLabel = t(activeLocale, item.labelKey, item.label)}
            <li>
              <a
                href={item.path}
                aria-current={active ? 'page' : undefined}
                data-testid="nav-link"
                title={collapsed ? itemLabel : undefined}
                class="flex items-center gap-2.5 px-2.5 py-1.5 transition {active
                  ? 'border-accent bg-active text-fg border-l-2 font-semibold'
                  : 'text-fg-secondary hover:bg-hover hover:text-fg border-l-2 border-transparent font-normal'} {collapsed
                  ? 'justify-center px-1.5'
                  : ''}"
              >
                {#if collapsed}
                  <span
                    aria-hidden="true"
                    class="inline-flex h-6 w-6 items-center justify-center rounded-[2px] font-mono text-[11px] font-semibold {active
                      ? 'bg-accent text-on-accent'
                      : 'bg-panel text-fg-secondary'}"
                  >
                    {badgeText(itemLabel)}
                  </span>
                  <span class="sr-only">{itemLabel}</span>
                {:else}
                  <span class="truncate">{itemLabel}</span>
                {/if}
              </a>
            </li>
          {/each}
        </ul>
      </div>
    {/each}
  </nav>
</aside>
