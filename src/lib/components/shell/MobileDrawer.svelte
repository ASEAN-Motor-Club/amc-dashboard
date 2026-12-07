<script lang="ts">
  import { groupLabelKey, normalizeLocale, t } from '$lib/i18n';
  import type { NavGroup } from '$lib/routes';

  let {
    open = false,
    onClose,
    groups,
    current = '',
    locale = 'en',
  }: {
    open: boolean;
    onClose: () => void;
    groups: NavGroup[];
    current?: string;
    locale?: string | null;
  } = $props();

  const activeLocale = $derived(normalizeLocale(locale));

  function isActive(href: string): boolean {
    if (href === '/') return current === '/';
    return current === href || current.startsWith(`${href}/`);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (open && event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div class="fixed inset-0 z-50 flex lg:hidden">
    <button
      type="button"
      aria-label={t(activeLocale, 'shell.closeMenu', 'Close navigation menu')}
      onclick={onClose}
      class="bg-canvas/80 fixed inset-0 backdrop-blur-xs"
    ></button>

    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(activeLocale, 'shell.navigationMenu', 'Navigation menu')}
      class="border-rule-strong bg-canvas relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r p-4 shadow-xl"
    >
      <div class="border-rule flex items-center justify-between border-b pb-3">
        <a href="/" onclick={onClose} class="font-display text-fg text-base font-semibold">
          {t(activeLocale, 'shell.appTitle', 'AMC Dashboard')}
        </a>
        <button
          type="button"
          onclick={onClose}
          aria-label={t(activeLocale, 'shell.closeMenu', 'Close navigation menu')}
          class="border-rule text-fg-muted hover:bg-hover hover:text-fg inline-flex h-8 w-8 items-center justify-center rounded-[2px] border"
        >
          <svg
            class="h-4 w-4"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
          >
            <path d="M4 4l8 8M12 4l-8 8" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <nav
        aria-label={t(activeLocale, 'shell.mobileDashboardSections', 'Mobile dashboard sections')}
        class="mt-4 flex-1 space-y-5 overflow-y-auto text-sm"
      >
        {#each groups as group (group.group)}
          {@const headingId = `mobile-group-${group.group.toLowerCase()}`}
          {@const groupLabel = t(activeLocale, groupLabelKey(group.group), group.group)}
          <div role="group" aria-labelledby={headingId}>
            <p id={headingId} class="text-fg-muted mb-1.5 px-2.5 text-xs font-medium">
              {groupLabel}
            </p>
            <ul class="space-y-0.5">
              {#each group.items as item (item.path)}
                {@const active = isActive(item.path)}
                {@const itemLabel = t(activeLocale, item.labelKey, item.label)}
                <li>
                  <a
                    href={item.path}
                    onclick={onClose}
                    aria-current={active ? 'page' : undefined}
                    class="block px-2.5 py-2 transition {active
                      ? 'border-accent bg-active text-fg border-l-2 font-semibold'
                      : 'text-fg-secondary hover:bg-hover hover:text-fg border-l-2 border-transparent'}"
                  >
                    {itemLabel}
                  </a>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </nav>
    </div>
  </div>
{/if}
