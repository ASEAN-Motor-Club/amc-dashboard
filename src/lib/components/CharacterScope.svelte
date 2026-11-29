<script lang="ts">
  /** Shows whose data the page is displaying, including the no-character state. */
  let {
    characterGuid,
    characterName,
  }: { characterGuid: string | null; characterName?: string | null } = $props();
</script>

{#if !characterGuid}
  <p data-testid="character-scope" class="mt-1 text-sm text-amber-300">
    No character selected — per-character data is unavailable.
  </p>
{:else}
  <p data-testid="character-scope" data-guid={characterGuid} class="mt-1 text-sm text-slate-400">
    Viewing {characterName ?? `character ${characterGuid.slice(0, 8)}`}
  </p>
{/if}
