<script lang="ts">
  import AdminNavStrip from '$lib/components/admin/AdminNavStrip.svelte';
  import AdminOverviewPanel from '$lib/components/admin/AdminOverviewPanel.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Admin · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-6xl space-y-6">
  <PageHeader
    title="Admin Operations Console"
    description="Live server counts, operational alerts, and dashboard audit trail."
  />

  <AdminNavStrip active={data.tab === 'audit' ? 'audit' : 'overview'} />

  <AdminOverviewPanel
    summary={data.summary}
    audit={data.audit}
    initialTab={data.tab === 'audit' ? 'audit' : 'overview'}
    filters={data.filters}
  />
</section>
