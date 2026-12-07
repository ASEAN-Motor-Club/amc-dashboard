<script lang="ts">
  import { normalizeTheme, persistAndApplyTheme, THEMES, type ThemeId } from './themes';

  let {
    theme = 'system',
    onThemeChange,
  }: {
    theme?: string | null;
    onThemeChange?: (next: ThemeId) => void;
  } = $props();

  const activeTheme = $derived(normalizeTheme(theme));
  let selected = $derived<ThemeId>(activeTheme);

  function handleChange(event: Event): void {
    const select = event.currentTarget as HTMLSelectElement;
    const next = normalizeTheme(select.value);
    selected = next;
    persistAndApplyTheme(next);
    onThemeChange?.(next);
  }
</script>

<div class="inline-flex items-center gap-1.5">
  <label for="theme-switcher" class="sr-only">Theme</label>
  <select
    id="theme-switcher"
    data-testid="theme-switcher"
    aria-label="Theme"
    value={selected}
    onchange={handleChange}
    class="input-select text-xs"
  >
    {#each THEMES as option (option.id)}
      <option value={option.id} data-testid={`theme-option-${option.id}`}>
        {option.name}
      </option>
    {/each}
  </select>
</div>
