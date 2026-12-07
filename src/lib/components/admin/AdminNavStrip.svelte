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

<nav
  aria-label="Admin sections"
  data-testid="admin-nav-strip"
  class="border-rule flex flex-wrap gap-2 border-b pb-2"
>
  {#each LINKS as link (link.id)}
    {@const isActive = active === link.id}
    <a href={link.href} aria-current={isActive ? 'page' : undefined} class="nav-link text-sm">
      {link.label}
    </a>
  {/each}
</nav>
