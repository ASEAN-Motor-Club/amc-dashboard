<script lang="ts">
  interface QuickActionItem {
    href: string;
    label: string;
    hint: string;
    accent?: string;
  }

  const QUICK_ACTIONS: readonly QuickActionItem[] = [
    { href: '/events', label: 'Events', hint: 'Live races & schedule', accent: 'text-sky-300' },
    {
      href: '/radio',
      label: 'AMC Radio',
      hint: 'Listen & request tracks',
      accent: 'text-violet-300',
    },
    {
      href: '/assistance',
      label: 'Assistance',
      hint: 'Rescue, refuel & repair',
      accent: 'text-amber-300',
    },
    { href: '/travel', label: 'Travel', hint: 'Waypoints & teleports', accent: 'text-cyan-300' },
    {
      href: '/bank',
      label: 'Bank',
      hint: 'Balances, loans & transfers',
      accent: 'text-emerald-300',
    },
    { href: '/gov', label: 'Government', hint: 'Duty, UBI & treasury', accent: 'text-teal-300' },
    {
      href: '/community',
      label: 'Community',
      hint: 'Thank drivers & club news',
      accent: 'text-pink-300',
    },
    {
      href: '/community/criminals',
      label: 'Criminals',
      hint: 'Bounties & risk ladder',
      accent: 'text-rose-300',
    },
    { href: '/credits', label: 'Credits', hint: 'Club contributors', accent: 'text-slate-200' },
  ];
</script>

<section class="card" aria-label="Quick actions" data-testid="cockpit-quick-actions">
  <div class="flex items-baseline justify-between gap-2">
    <h2 class="card-title">Quick actions</h2>
    <a href="/commands" class="text-sm text-sky-300 hover:text-sky-200">All commands</a>
  </div>
  <ul class="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
    {#each QUICK_ACTIONS as item (item.href)}
      <li>
        <a
          href={item.href}
          class="flex h-full flex-col justify-between gap-1 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5 transition hover:border-slate-600 hover:bg-slate-900"
        >
          <span class="text-sm font-medium {item.accent ?? 'text-slate-100'}">{item.label}</span>
          <span class="text-xs text-slate-400">{item.hint}</span>
        </a>
      </li>
    {/each}
  </ul>
</section>
