<script lang="ts">
  /** Shows whose data the page is displaying, including the no-character state. */
  let {
    characterId,
    characterName,
  }: { characterId: number | null; characterName?: string | null } = $props();
</script>

{#if characterId === null}
  <p data-testid="character-scope" class="mt-1 text-sm text-amber-300">
    No character selected — per-character data is unavailable.
  </p>
{:else}
  <p data-testid="character-scope" class="mt-1 text-sm text-slate-400">
    Viewing {characterName ?? `character ${characterId}`}
  </p>
{/if}
