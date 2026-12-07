<script lang="ts">
  import { deserialize } from '$app/forms';
  import type { RadioUserRequest } from '$lib/api/types/radio';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';

  let {
    requests = [],
    selectedCharacter = null,
    onRequested,
  }: {
    requests: RadioUserRequest[];
    selectedCharacter?: { guid: string; name: string } | null;
    onRequested?: () => void | Promise<void>;
  } = $props();

  let busyIndex = $state<number | null>(null);
  let feedback = $state<{ index: number; ok: boolean; message: string } | null>(null);

  function safeUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    return url.startsWith('https://') || url.startsWith('http://') ? url : null;
  }

  function formatExactTime(iso: string | null | undefined): string {
    if (!iso) return 'Unknown time';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  function formatRelativeTime(iso: string | null | undefined): string {
    if (!iso) return '';
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';
    const diffMs = Date.now() - parsed.getTime();
    const mins = Math.floor(diffMs / 60_000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  function blockedLabel(reason: string | null | undefined): string {
    switch (reason) {
      case 'now_playing':
        return 'Playing now';
      case 'recently_queued':
        return 'Queued recently';
      case 'radio_offline':
        return 'Radio offline';
      default:
        return 'Unavailable';
    }
  }

  function formatRerequestError(code: string | undefined): string {
    switch (code) {
      case 'rate_limited':
        return 'You are requesting songs too quickly. Please wait a minute before trying again.';
      case 'invalid_character':
        return 'Select an active character from the header before re-requesting a song.';
      case 'radio_unavailable':
        return 'Radio station is unreachable right now. Please try again shortly.';
      case 'unauthorized':
        return 'Your session expired. Sign in again to request songs.';
      default:
        return code || 'Could not re-request that song.';
    }
  }

  async function rerequestTrack(item: RadioUserRequest, index: number): Promise<void> {
    if (busyIndex !== null || !item.can_rerequest) return;
    if (!selectedCharacter) {
      feedback = {
        index,
        ok: false,
        message: 'Select an active character from the header before re-requesting a song.',
      };
      return;
    }

    busyIndex = index;
    feedback = null;
    try {
      const query = (item.song_url || item.song_title).trim();
      const response = await fetch('?/request', {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-sveltekit-action': 'true',
        },
        body: new URLSearchParams({ query }).toString(),
      });
      const result = deserialize<{ status?: string; title?: string }, { error?: string }>(
        await response.text(),
      );
      if (result.type === 'success') {
        const title = result.data?.title || item.song_title;
        feedback = {
          index,
          ok: true,
          message:
            result.data?.status === 'recorded'
              ? `Recorded "${title}" (radio bridge offline).`
              : `Queued "${title}" on AMC Radio.`,
        };
        if (onRequested) {
          await onRequested();
        }
      } else if (result.type === 'failure') {
        feedback = {
          index,
          ok: false,
          message: formatRerequestError(result.data?.error),
        };
      } else {
        feedback = {
          index,
          ok: false,
          message: 'Could not re-request that song right now.',
        };
      }
    } catch {
      feedback = {
        index,
        ok: false,
        message: 'Network error while queueing song.',
      };
    } finally {
      busyIndex = null;
    }
  }
</script>

<Card title="Your Previous Requests" testid="my-requests-card">
  <p class="text-fg-muted mt-1 text-xs">
    Tracks you requested on Discord, in game, or here. Songs played or queued recently must wait
    before they can be requested again.
  </p>

  {#if requests.length === 0}
    <div class="mt-3">
      <EmptyState
        testid="my-requests-empty"
        message="You haven’t requested any tracks yet. Submit a track above and it will appear here for easy re-requests."
      />
    </div>
  {:else}
    <ul class="divide-rule mt-3 divide-y" data-testid="my-requests-list">
      {#each requests as item, index (`${item.id ?? 'mine'}-${index}-${item.song_title}`)}
        {@const href = safeUrl(item.song_url)}
        {@const ago = formatRelativeTime(item.requested_at)}
        <li class="space-y-1.5 py-3 first:pt-1 last:pb-0" data-testid={`my-request-row-${index}`}>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              {#if href}
                <a
                  {href}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-fg hover:text-accent block truncate text-sm font-medium hover:underline"
                  title={item.song_title}
                >
                  {item.song_title}
                </a>
              {:else}
                <p class="text-fg truncate text-sm font-medium" title={item.song_title}>
                  {item.song_title}
                </p>
              {/if}
              <p class="text-fg-muted mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
                <time
                  datetime={item.requested_at ?? undefined}
                  class="font-mono tabular-nums"
                  data-testid={`my-request-time-${index}`}
                >
                  {formatExactTime(item.requested_at)}
                </time>
                {#if ago}
                  <span>· {ago}</span>
                {/if}
                {#if item.requester_name}
                  <span>· as {item.requester_name}</span>
                {/if}
              </p>
            </div>

            <div class="shrink-0">
              {#if item.can_rerequest}
                <button
                  type="button"
                  data-testid={`rerequest-btn-${index}`}
                  disabled={busyIndex !== null || !selectedCharacter}
                  aria-busy={busyIndex === index}
                  onclick={() => void rerequestTrack(item, index)}
                  class="btn-secondary px-3 py-1.5 text-xs"
                >
                  {busyIndex === index ? 'Queueing…' : 'Re-request'}
                </button>
              {:else}
                <StatusBadge
                  tone={item.blocked_reason === 'now_playing' ? 'ok' : 'warn'}
                  label={blockedLabel(item.blocked_reason)}
                  testid={`rerequest-blocked-${index}`}
                />
              {/if}
            </div>
          </div>

          {#if feedback && feedback.index === index}
            <p
              role={feedback.ok ? 'status' : 'alert'}
              data-testid={`rerequest-feedback-${index}`}
              class="text-xs {feedback.ok ? 'text-ok' : 'text-danger'}"
            >
              {feedback.message}
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</Card>
