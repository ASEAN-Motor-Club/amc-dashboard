<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { LOCALE_COOKIE, LOCALE_OPTIONS, normalizeLocale, t, type Locale } from '$lib/i18n';
  import type { SubmitFunction } from '@sveltejs/kit';

  let {
    locale = 'en',
    action = '/settings?/language',
    onLocaleChange,
  }: {
    locale?: string | null;
    action?: string;
    onLocaleChange?: (next: Locale) => void;
  } = $props();

  const activeLocale = $derived(normalizeLocale(locale));
  let selected = $derived(activeLocale);
  let pending = $state(false);
  let statusMessage = $state('');
  let errorMessage = $state('');

  function persistCookie(next: Locale): void {
    if (typeof document === 'undefined') return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
  }

  function handleChange(event: Event): void {
    const select = event.currentTarget as HTMLSelectElement;
    const next = normalizeLocale(select.value);
    selected = next;
    statusMessage = '';
    errorMessage = '';
    persistCookie(next);
    onLocaleChange?.(next);
    select.form?.requestSubmit();
  }

  const onEnhance: SubmitFunction = () => {
    pending = true;
    statusMessage = '';
    errorMessage = '';
    return async ({ result }) => {
      pending = false;
      if (result.type === 'success') {
        statusMessage = t(selected, 'shell.languageUpdated', 'Language updated');
        await invalidateAll();
      } else if (result.type === 'failure' || result.type === 'error') {
        selected = activeLocale;
        persistCookie(activeLocale);
        errorMessage = t(activeLocale, 'shell.languageError', 'Could not update language');
      }
    };
  };
</script>

<form
  method="post"
  {action}
  data-testid="locale-switcher-form"
  class="inline-flex items-center gap-1.5"
  use:enhance={onEnhance}
>
  <label for="locale-switcher" class="sr-only">
    {t(selected, 'shell.languageSwitcher', 'Language')}
  </label>
  <select
    id="locale-switcher"
    name="language"
    data-testid="locale-switcher"
    aria-label={t(selected, 'shell.languageSwitcher', 'Language')}
    value={selected}
    disabled={pending}
    aria-busy={pending}
    onchange={handleChange}
    class="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 transition hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
  >
    {#each LOCALE_OPTIONS as option (option.code)}
      <option value={option.code} data-testid={`locale-option-${option.code}`}>
        {option.label}
      </option>
    {/each}
  </select>

  {#if statusMessage}
    <span class="sr-only" role="status" data-testid="locale-switcher-status">
      {statusMessage}
    </span>
  {:else if errorMessage}
    <span class="sr-only" role="alert" data-testid="locale-switcher-error">
      {errorMessage}
    </span>
  {/if}
</form>
