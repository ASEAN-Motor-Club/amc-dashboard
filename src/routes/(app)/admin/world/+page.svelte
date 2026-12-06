<script lang="ts">
  import AdminNavStrip from '$lib/components/admin/AdminNavStrip.svelte';
  import AdminWorldConsole from '$lib/components/admin/AdminWorldConsole.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();
</script>

<svelte:head><title>Admin world · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-6xl space-y-6">
  <PageHeader
    title="Admin World Assets"
    description="Inspect teleport points, garages, dealerships, fuel pumps, and delivery points; spawn or remove allow-listed assets."
  />

  <AdminNavStrip active="world" />

  <AdminWorldConsole world={data.world} actionResult={form} />
</section>
