<script lang="ts">
  import AdminEconomyConsole from '$lib/components/admin/AdminEconomyConsole.svelte';
  import AdminNavStrip from '$lib/components/admin/AdminNavStrip.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();
</script>

<svelte:head><title>Admin economy · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-6xl space-y-6">
  <PageHeader
    title="Admin Economy Knobs"
    description="Live bounded controls for job posting, bank policy, and wanted system configuration."
  />

  <AdminNavStrip active="economy" />

  <AdminEconomyConsole economy={data.economy} actionResult={form} />
</section>
