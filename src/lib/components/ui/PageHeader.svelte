<script lang="ts">
  /** Consistent page title block used by every dashboard page. */
  let { title, description = undefined }: { title: string; description?: string } = $props();
</script>

<header class="page-header">
  <h1>{title}</h1>
  {#if description}
    <p>{description}</p>
  {/if}
</header>
