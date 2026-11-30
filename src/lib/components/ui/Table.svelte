<script lang="ts">
  import type { Snippet } from 'svelte';

  /**
   * Accessible table shell: scrollable on narrow screens, named by a real
   * caption for screen readers, and focusable so keyboard users can scroll it.
   */
  let {
    caption,
    testid = undefined,
    className = '',
    children,
  }: { caption: string; testid?: string; className?: string; children: Snippet } = $props();
</script>

<!-- Scroll containers need a focus stop so keyboard users can scroll wide tables. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="table-scroll" role="region" aria-label={caption} tabindex="0">
  <table class="data-table {className}" data-testid={testid}>
    <caption class="sr-only">{caption}</caption>
    {@render children()}
  </table>
</div>
