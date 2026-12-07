<script lang="ts">
  interface QuickActionItem {
    href: string;
    label: string;
    hint: string;
    accent?: string;
  }

  const QUICK_ACTIONS: readonly QuickActionItem[] = [
    { href: '/events', label: 'Events', hint: 'Live races & schedule', accent: 'text-accent' },
    {
      href: '/radio',
      label: 'AMC Radio',
      hint: 'Listen & request tracks',
      accent: 'text-info',
    },
    {
      href: '/assistance',
      label: 'Assistance',
      hint: 'Rescue, refuel & repair',
      accent: 'text-warn',
    },
    { href: '/travel', label: 'Travel', hint: 'Waypoints & teleports', accent: 'text-info' },
    {
      href: '/bank',
      label: 'Bank',
      hint: 'Balances, loans & transfers',
      accent: 'text-ok',
    },
    { href: '/gov', label: 'Government', hint: 'Duty, UBI & treasury', accent: 'text-ok' },
    {
      href: '/community',
      label: 'Community',
      hint: 'Thank drivers & club news',
      accent: 'text-accent',
    },
    {
      href: '/community/criminals',
      label: 'Criminals',
      hint: 'Bounties & risk ladder',
      accent: 'text-danger',
    },
    { href: '/credits', label: 'Credits', hint: 'Club contributors', accent: 'text-fg' },
  ];
</script>

<section class="card" aria-label="Quick actions" data-testid="cockpit-quick-actions">
  <div class="flex items-baseline justify-between gap-2">
    <h2 class="card-title">Quick actions</h2>
    <a href="/commands" class="text-accent hover:text-accent-hover text-sm">All commands</a>
  </div>
  <ul class="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
    {#each QUICK_ACTIONS as item (item.href)}
      <li>
        <a
          href={item.href}
          class="border-rule-strong bg-panel hover:border-l-accent hover:bg-hover flex h-full flex-col justify-between gap-1 border-l-2 px-3 py-2.5 transition"
        >
          <span class="text-sm font-medium {item.accent ?? 'text-fg'}">{item.label}</span>
          <span class="text-fg-muted text-xs">{item.hint}</span>
        </a>
      </li>
    {/each}
  </ul>
</section>
