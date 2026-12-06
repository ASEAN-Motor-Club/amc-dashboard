<script lang="ts">
  import AdminNavStrip from '$lib/components/admin/AdminNavStrip.svelte';
  import AdminPlayersConsole from '$lib/components/admin/AdminPlayersConsole.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();
</script>

<svelte:head><title>Admin players · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-6xl space-y-6">
  <PageHeader
    title="Admin Players & Moderation"
    description="Search live roster and player database records, inspect cargo, and run moderation actions."
  />

  <AdminNavStrip active="players" />

  <AdminPlayersConsole
    players={data.players}
    selectedDetail={data.selectedDetail}
    query={data.q}
    actionResult={form}
  />
</section>
