<script lang="ts">
  let {
    active,
  }: {
    active: 'overview' | 'audit' | 'players' | 'world' | 'economy';
  } = $props();

  const LINKS = [
    { id: 'overview', label: 'Overview', href: '/admin' },
    { id: 'audit', label: 'Audit Log', href: '/admin?tab=audit' },
    { id: 'players', label: 'Players', href: '/admin/players' },
    { id: 'world', label: 'World Assets', href: '/admin/world' },
    { id: 'economy', label: 'Economy Knobs', href: '/admin/economy' },
  ] as const;
</script>

<nav aria-label="Admin sections" data-testid="admin-nav-strip" class="flex flex-wrap gap-2">
  {#each LINKS as link (link.id)}
    {@const isActive = active === link.id}
    <a
      href={link.href}
      aria-current={isActive ? 'page' : undefined}
      class="rounded-md border px-3 py-1.5 text-sm font-medium transition {isActive
        ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
        : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-slate-100'}"
    >
      {link.label}
    </a>
  {/each}
</nav>
