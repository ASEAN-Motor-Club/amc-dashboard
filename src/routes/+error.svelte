<script lang="ts">
  import { page } from '$app/state';

  const notFound = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{page.status} · AMC Player Dashboard</title>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 px-6 py-16">
  <p class="text-sm font-medium tracking-[0.2em] text-sky-300 uppercase">{page.status}</p>
  <h1 class="text-3xl font-semibold tracking-tight">
    {notFound ? 'Page not found' : 'Something went wrong'}
  </h1>
  <p class="text-slate-300">
    {notFound
      ? 'That page does not exist or may have moved.'
      : (page.error?.message ?? 'Please try again later.')}
  </p>
  <a
    href="/"
    class="inline-flex w-fit items-center rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500"
  >
    Back to dashboard
  </a>
</main>
