<script lang="ts">
  import type { CharacterSummary } from '$lib/types';

  let {
    characters,
    selectedId,
    next = '/dashboard',
  }: {
    characters: CharacterSummary[];
    selectedId: number | null;
    next?: string;
  } = $props();

  function submitOnChange(event: Event): void {
    // Small progressive-enhancement hook: keyboard/mouse users switch
    // immediately, while the submit button keeps the form usable without JS.
    (event.currentTarget as HTMLSelectElement).form?.requestSubmit();
  }
</script>

{#if characters.length === 0}
  <p
    data-testid="character-empty"
    class="rounded-md border border-amber-900 bg-amber-950/40 px-3 py-1.5 text-xs text-amber-200"
  >
    No linked character — data unavailable
  </p>
{:else}
  <form
    method="post"
    action="/dashboard"
    data-testid="character-selector"
    class="flex flex-wrap items-center gap-2 text-xs"
  >
    <label for="character-select" class="text-slate-400">Character</label>
    <input type="hidden" name="next" value={next} />
    <select
      id="character-select"
      name="character_id"
      data-testid="character-select"
      value={selectedId ?? ''}
      onchange={submitOnChange}
      class="max-w-[45vw] rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
    >
      {#each characters as character (character.id)}
        <option value={character.id} data-testid="character-option">{character.name}</option>
      {/each}
    </select>
    <button
      type="submit"
      class="rounded-md border border-slate-700 px-2.5 py-1.5 text-slate-300 hover:bg-slate-800"
    >
      Switch character
    </button>
  </form>
{/if}
