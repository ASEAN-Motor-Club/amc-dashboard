<script lang="ts">
  import { page } from '$app/state';

  const notFound = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{page.status} · AMC Player Dashboard</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 px-6 py-16">
  <p class="text-accent font-mono text-sm font-medium">{page.status}</p>
  <h1 class="font-display text-fg text-3xl font-semibold tracking-tight">
    {notFound ? 'Page not found' : 'Something went wrong'}
  </h1>
  <p class="text-fg-secondary">
    {notFound
      ? 'That page does not exist or may have moved.'
      : (page.error?.message ?? 'Please try again later.')}
  </p>
  <a href="/" class="btn-primary w-fit">Back to dashboard</a>
</main>
