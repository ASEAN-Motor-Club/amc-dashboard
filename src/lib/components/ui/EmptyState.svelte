<script lang="ts">
  /** One shared empty-state surface for lists, tables and charts. */
  let { message, testid }: { message: string; testid: string } = $props();
</script>

<p class="state-empty" data-testid={testid}>{message}</p>
