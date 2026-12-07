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

<ul
  class="metric-strip divide-rule grid-cols-2 divide-y sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
  data-testid="home-stats"
>
  {#each tiles as tile (tile.key)}
    <li>
      <a
        href={tile.href}
        data-testid={`home-stat-${tile.key}`}
        class="hover:bg-hover flex h-full flex-col justify-between gap-2 p-4 transition"
      >
        <span class="text-fg-muted text-xs font-medium">{tile.label}</span>
        <span class="text-fg font-mono text-2xl font-semibold tabular-nums">
          {tile.value === null ? '—' : formatAmount(tile.value)}
        </span>
        <span class="text-fg-muted text-xs">{tile.hint}</span>
      </a>
    </li>
  {/each}
</ul>
