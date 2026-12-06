<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Road Assistance · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Road Assistance"
    description="Roadside rescue, refueling, and field repair requests."
  />
  <Card>
    <p class="text-sm text-slate-400">Ships in phase {data.phase}.</p>
  </Card>
</section>
