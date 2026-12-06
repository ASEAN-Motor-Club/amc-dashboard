<script lang="ts">
  import { formatAmount } from '$lib/format';

  /**
   * Headline numbers for the home cockpit. Every tile takes a nullable value so
   * a single failed backend call renders "—" instead of hiding the whole strip.
   */
  let {
    balance,
    earned,
    deliveries,
    activeJobs,
  }: {
    balance: number | null;
    earned: number | null;
    deliveries: number | null;
    activeJobs: number | null;
  } = $props();

  const tiles = $derived([
    { key: 'balance', label: 'Bank balance', value: balance, href: '/bank', hint: 'available' },
    { key: 'earned', label: 'Earned', value: earned, href: '/deliveries', hint: 'last 30 days' },
    {
      key: 'deliveries',
      label: 'Deliveries',
      value: deliveries,
      href: '/deliveries',
      hint: 'last 30 days',
    },
    { key: 'jobs', label: 'Active jobs', value: activeJobs, href: '/jobs', hint: 'in progress' },
  ]);
</script>

<ul class="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="home-stats">
  {#each tiles as tile (tile.key)}
    <li>
      <a
        href={tile.href}
        data-testid={`home-stat-${tile.key}`}
        class="card flex h-full flex-col justify-between gap-3 transition hover:border-slate-600"
      >
        <span class="text-xs tracking-wide text-slate-400 uppercase">{tile.label}</span>
        <span class="text-2xl font-semibold tabular-nums">
          {tile.value === null ? '—' : formatAmount(tile.value)}
        </span>
        <span class="text-xs text-slate-400">{tile.hint}</span>
      </a>
    </li>
  {/each}
</ul>
