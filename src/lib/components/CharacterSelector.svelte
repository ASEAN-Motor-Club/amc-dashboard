<script lang="ts">
  import type { CharacterSummary } from '$lib/types';

  let {
    characters,
    selectedGuid,
    next = '/',
  }: {
    characters: CharacterSummary[];
    selectedGuid: string | null;
    next?: string;
  } = $props();

  const selectable = $derived(
    characters.filter((character): character is CharacterSummary & { guid: string } =>
      Boolean(character.guid),
    ),
  );

  function shortGuid(guid: string): string {
    return guid.slice(0, 8);
  }

  function submitOnChange(event: Event): void {
    (event.currentTarget as HTMLSelectElement).form?.requestSubmit();
  }
</script>

{#if selectable.length === 0}
  <p
    data-testid="character-empty"
    class="border-warn bg-warn-soft text-warn border-l-2 px-3 py-1 text-xs"
  >
    No linked character — data unavailable
  </p>
{:else}
  <form
    method="post"
    action="/"
    data-testid="character-selector"
    class="flex flex-wrap items-center gap-2 text-xs"
  >
    <label for="character-select" class="text-fg-muted">Character</label>
    <input type="hidden" name="next" value={next} />
    <select
      id="character-select"
      name="character_guid"
      data-testid="character-select"
      value={selectedGuid ?? ''}
      onchange={submitOnChange}
      class="input-select max-w-[45vw] text-xs"
    >
      {#each selectable as character (character.guid)}
        <option value={character.guid} data-testid="character-option">
          {character.name} ({shortGuid(character.guid)})
        </option>
      {/each}
    </select>
    <button type="submit" class="btn-secondary px-2.5 py-1 text-xs"> Switch character </button>
  </form>
{/if}
