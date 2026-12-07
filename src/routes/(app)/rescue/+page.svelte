<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
</script>

<svelte:head><title>Rescue · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader title="Rescue" description="Open rescue requests and responder board." />
  <Card>
    <p class="text-fg-muted text-sm">
      Rescue dispatch has moved to <a
        href="/assistance"
        class="text-accent hover:text-accent-hover underline">Road Assistance</a
      >.
    </p>
  </Card>
</section>
