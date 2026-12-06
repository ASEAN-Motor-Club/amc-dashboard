<script lang="ts">
  import StatusTelemetry from '$lib/components/tools/StatusTelemetry.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Server status · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Server status"
    description="Live server telemetry, FPS and player-count history, online roster, and world events."
  />

  <StatusTelemetry
    hours={data.hours}
    latestStatus={data.latestStatus}
    history={data.history}
    players={data.players}
    activeEvents={data.activeEvents}
    liveEvents={data.liveEvents}
  />
</section>
