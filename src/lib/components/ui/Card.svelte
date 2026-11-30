<script lang="ts">
  import type { Snippet } from 'svelte';

  /**
   * Shared card surface. Using one component keeps the border, surface and
   * radius tokens in a single place instead of repeating the same Tailwind
   * class string on every feature page.
   */
  let {
    title = undefined,
    label = undefined,
    testid = undefined,
    className = '',
    children,
  }: {
    title?: string;
    label?: string;
    testid?: string;
    className?: string;
    children: Snippet;
  } = $props();
</script>

<section class="card {className}" aria-label={label} data-testid={testid}>
  {#if title}
    <h2 class="card-title">{title}</h2>
  {/if}
  {@render children()}
</section>
