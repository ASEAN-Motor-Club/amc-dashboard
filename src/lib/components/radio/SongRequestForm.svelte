<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import Card from '$lib/components/ui/Card.svelte';

  export interface SongRequestActionState {
    action?: string;
    ok?: boolean;
    status?: string;
    title?: string | null;
    error?: string;
    query?: string;
  }

  const MAX_QUERY_LENGTH = 200;

  let {
    query = $bindable(''),
    selectedCharacter = null,
    form = null,
    onRequested,
  }: {
    query?: string;
    selectedCharacter?: { guid: string; name: string } | null;
    form?: SongRequestActionState | null;
    onRequested?: () => void | Promise<void>;
  } = $props();

  let submitting = $state(false);
  let clientError = $state<string | null>(null);

  const trimmedLength = $derived(query.trim().length);
  const canSubmit = $derived(
    Boolean(selectedCharacter) &&
      trimmedLength > 0 &&
      trimmedLength <= MAX_QUERY_LENGTH &&
      !submitting,
  );

  function formatRequestError(code: string | undefined): string {
    switch (code) {
      case 'invalid_query':
        return 'Enter a song title, artist, or YouTube link (1–200 characters).';
      case 'rate_limited':
        return 'You are requesting songs too quickly. Please wait a minute before trying again.';
      case 'invalid_character':
        return 'Select an active character from the header before requesting a song.';
      case 'radio_unavailable':
        return 'Radio station is unreachable right now. Please try again shortly.';
      case 'unauthorized':
        return 'Your session expired. Sign in again to request songs.';
      default:
        return code || 'Could not queue that song.';
    }
  }

  const serverFeedback = $derived.by(() => {
    if (!form || form.action !== 'request') return null;
    if (form.ok) {
      const label = form.title ? `"${form.title}"` : 'your song';
      return {
        kind: 'ok' as const,
        text:
          form.status === 'recorded'
            ? `Song request ${label} recorded (radio bridge offline).`
            : `Queued ${label} on AMC Radio.`,
      };
    }
    if (form.error) {
      return { kind: 'error' as const, text: formatRequestError(form.error) };
    }
    return null;
  });

  const onSubmit: SubmitFunction = ({ cancel }) => {
    const cleaned = query.trim();
    if (!cleaned || cleaned.length > MAX_QUERY_LENGTH) {
      clientError = 'Enter a song title, artist, or YouTube link (1–200 characters).';
      cancel();
      return;
    }
    if (!selectedCharacter) {
      clientError = 'Select an active character from the header before requesting a song.';
      cancel();
      return;
    }
    clientError = null;
    submitting = true;
    return async ({ result, update }) => {
      try {
        await update({ reset: false });
        if (result.type === 'success') {
          query = '';
          if (onRequested) {
            await onRequested();
          }
        }
      } finally {
        submitting = false;
      }
    };
  };
</script>

<Card title="Request a Song" testid="song-request-card">
  <p class="mt-1 text-sm text-slate-400">
    Search by title &amp; artist or paste a YouTube link.
    {#if selectedCharacter}
      Requesting as <span class="font-medium text-slate-200">{selectedCharacter.name}</span>.
    {:else}
      <span class="text-amber-300"
        >No character selected — select one in the header to request.</span
      >
    {/if}
  </p>

  <form
    method="post"
    action="?/request"
    class="mt-4 space-y-3"
    data-testid="song-request-form"
    novalidate
    use:enhance={onSubmit}
  >
    <div class="flex flex-col gap-2 sm:flex-row">
      <label for="radio-query-input" class="sr-only">Song query or YouTube URL</label>
      <input
        id="radio-query-input"
        name="query"
        type="text"
        bind:value={query}
        oninput={() => (clientError = null)}
        maxlength={MAX_QUERY_LENGTH}
        disabled={submitting}
        autocomplete="off"
        placeholder="e.g. Initial D - Deja Vu or https://youtu.be/..."
        data-testid="song-request-input"
        class="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
      />
      <button
        type="submit"
        disabled={!canSubmit}
        aria-busy={submitting}
        data-testid="song-request-submit"
        class="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Queueing…' : 'Request Song'}
      </button>
    </div>

    <div class="flex items-center justify-between text-xs text-slate-400">
      <span>Click any Top Liked track below to prefill this field.</span>
      <span class="tabular-nums">{query.length}/{MAX_QUERY_LENGTH}</span>
    </div>

    {#if clientError}
      <p class="state-error" role="alert" data-testid="song-request-error">
        {clientError}
      </p>
    {:else if serverFeedback}
      <p
        role={serverFeedback.kind === 'error' ? 'alert' : 'status'}
        data-testid={serverFeedback.kind === 'error'
          ? 'song-request-error'
          : 'song-request-success'}
        class={serverFeedback.kind === 'error'
          ? 'state-error'
          : 'rounded-lg border border-emerald-800 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200'}
      >
        {serverFeedback.text}
      </p>
    {/if}
  </form>
</Card>
