<script lang="ts">
  import type {
    RadioPlaylistDetailResponse,
    RadioPlaylistMutationResponse,
    RadioPlaylistPlayResponse,
    RadioPlaylistsListResponse,
    RadioPlaylistSummary,
  } from '$lib/api/types/radio';
  import Card from '$lib/components/ui/Card.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let {
    playlists,
    onPlayed,
  }: {
    playlists: RadioPlaylistsListResponse;
    onPlayed?: () => void | Promise<void>;
  } = $props();

  let activeTab = $state<'mine' | 'community'>('mine');
  let selectedId = $state<number | null>(null);
  let detail = $state<RadioPlaylistDetailResponse | null>(null);
  let loadingDetail = $state(false);
  let busy = $state(false);
  let feedback = $state<{ kind: 'ok' | 'err'; text: string } | null>(null);

  let newPlaylistName = $state('');
  let newSongQuery = $state('');
  let renameValue = $state('');
  let editingRename = $state(false);
  let confirmClear = $state(false);
  let confirmDelete = $state(false);

  const visiblePlaylists = $derived(
    activeTab === 'mine' ? playlists.my_playlists : playlists.community_playlists,
  );

  $effect(() => {
    const list = visiblePlaylists;
    if (list.length === 0) {
      selectedId = null;
      detail = null;
      return;
    }
    if (selectedId === null || !list.some((item) => item.id === selectedId)) {
      void selectPlaylist(list[0].id);
    }
  });

  async function refreshList(): Promise<void> {
    const res = await fetch('/radio/playlists', { headers: { Accept: 'application/json' } });
    if (res.ok) {
      playlists = (await res.json()) as RadioPlaylistsListResponse;
    }
  }

  async function selectPlaylist(id: number): Promise<void> {
    selectedId = id;
    editingRename = false;
    confirmClear = false;
    confirmDelete = false;
    loadingDetail = true;
    try {
      const res = await fetch(`/radio/playlists/${id}`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        detail = (await res.json()) as RadioPlaylistDetailResponse;
        renameValue = detail.playlist.name;
      } else {
        detail = null;
      }
    } finally {
      loadingDetail = false;
    }
  }

  function errorMessage(code: string | undefined): string {
    switch (code) {
      case 'radio_unavailable':
        return 'Radio station is unreachable right now.';
      case 'forbidden':
        return 'Only the playlist owner can edit this playlist.';
      case 'invalid_name':
        return 'Enter a playlist name (1–80 characters).';
      case 'invalid_query':
        return 'Enter a song name, artist, or YouTube URL (1–200 characters).';
      case 'empty_playlist':
        return 'This playlist has no songs to queue yet.';
      case 'rate_limited':
        return 'Please wait a moment before queueing another playlist.';
      default:
        return code || 'Playlist action failed.';
    }
  }

  async function createPlaylist(event: Event): Promise<void> {
    event.preventDefault();
    const name = newPlaylistName.trim();
    if (!name || busy) return;
    busy = true;
    feedback = null;
    try {
      const res = await fetch('/radio/playlists', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name }),
      });
      const body = (await res.json()) as RadioPlaylistMutationResponse & { error?: string };
      if (!res.ok || !body.playlist) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      newPlaylistName = '';
      activeTab = 'mine';
      await refreshList();
      await selectPlaylist(body.playlist.id);
      feedback = { kind: 'ok', text: `Created playlist "${body.playlist.name}".` };
    } finally {
      busy = false;
    }
  }

  async function addSong(event: Event): Promise<void> {
    event.preventDefault();
    if (!detail || !detail.is_owner || busy) return;
    const query = newSongQuery.trim();
    if (!query) return;
    busy = true;
    feedback = null;
    try {
      const res = await fetch(`/radio/playlists/${detail.playlist.id}/songs`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query }),
      });
      const body = (await res.json()) as RadioPlaylistMutationResponse & { error?: string };
      if (!res.ok) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      newSongQuery = '';
      if (body.songs) {
        detail = {
          ...detail,
          songs: body.songs,
          playlist: { ...detail.playlist, song_count: body.songs.length },
        };
      }
      await refreshList();
      feedback = { kind: 'ok', text: `Added "${query}" to ${detail.playlist.name}.` };
    } finally {
      busy = false;
    }
  }

  async function removeSong(songId: number): Promise<void> {
    if (!detail || !detail.is_owner || busy) return;
    busy = true;
    feedback = null;
    try {
      const res = await fetch(`/radio/playlists/${detail.playlist.id}/songs/${songId}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      });
      const body = (await res.json()) as RadioPlaylistMutationResponse & { error?: string };
      if (!res.ok) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      if (body.songs) {
        detail = {
          ...detail,
          songs: body.songs,
          playlist: { ...detail.playlist, song_count: body.songs.length },
        };
      }
      await refreshList();
    } finally {
      busy = false;
    }
  }

  async function reorderSong(songId: number, direction: 'up' | 'down'): Promise<void> {
    if (!detail || !detail.is_owner || busy) return;
    busy = true;
    feedback = null;
    try {
      const res = await fetch(`/radio/playlists/${detail.playlist.id}/reorder`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ song_id: songId, direction }),
      });
      const body = (await res.json()) as RadioPlaylistMutationResponse & { error?: string };
      if (!res.ok) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      if (body.songs) {
        detail = { ...detail, songs: body.songs };
      }
    } finally {
      busy = false;
    }
  }

  async function renamePlaylist(event: Event): Promise<void> {
    event.preventDefault();
    if (!detail || !detail.is_owner || busy) return;
    const name = renameValue.trim();
    if (!name) return;
    busy = true;
    feedback = null;
    try {
      const res = await fetch(`/radio/playlists/${detail.playlist.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name }),
      });
      const body = (await res.json()) as RadioPlaylistMutationResponse & { error?: string };
      if (!res.ok || !body.playlist) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      detail = { ...detail, playlist: body.playlist };
      editingRename = false;
      await refreshList();
      feedback = { kind: 'ok', text: `Renamed playlist to "${body.playlist.name}".` };
    } finally {
      busy = false;
    }
  }

  async function clearPlaylist(): Promise<void> {
    if (!detail || !detail.is_owner || busy) return;
    if (!confirmClear) {
      confirmClear = true;
      return;
    }
    busy = true;
    feedback = null;
    try {
      const res = await fetch(`/radio/playlists/${detail.playlist.id}/clear`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
      });
      const body = (await res.json()) as RadioPlaylistMutationResponse & { error?: string };
      if (!res.ok) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      confirmClear = false;
      detail = {
        ...detail,
        songs: [],
        playlist: { ...detail.playlist, song_count: 0 },
      };
      await refreshList();
      feedback = { kind: 'ok', text: `Cleared all songs from "${detail.playlist.name}".` };
    } finally {
      busy = false;
    }
  }

  async function deletePlaylist(): Promise<void> {
    if (!detail || !detail.is_owner || busy) return;
    if (!confirmDelete) {
      confirmDelete = true;
      return;
    }
    busy = true;
    feedback = null;
    const deletedName = detail.playlist.name;
    try {
      const res = await fetch(`/radio/playlists/${detail.playlist.id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      });
      const body = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      confirmDelete = false;
      selectedId = null;
      detail = null;
      await refreshList();
      feedback = { kind: 'ok', text: `Deleted playlist "${deletedName}".` };
    } finally {
      busy = false;
    }
  }

  async function playPlaylist(pl: RadioPlaylistSummary): Promise<void> {
    if (busy) return;
    busy = true;
    feedback = null;
    try {
      const res = await fetch(`/radio/playlists/${pl.id}/play`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
      });
      const body = (await res.json()) as RadioPlaylistPlayResponse & { error?: string };
      if (!res.ok) {
        feedback = { kind: 'err', text: errorMessage(body.error) };
        return;
      }
      const capNote =
        body.total > body.queued ? ` (capped at first ${body.queued} of ${body.total})` : '';
      feedback = {
        kind: 'ok',
        text: `Queueing ${body.queued} track${body.queued === 1 ? '' : 's'} from "${body.playlist}"${capNote}. Tracks download in the background.`,
      };
      if (onPlayed) {
        await onPlayed();
      }
    } finally {
      busy = false;
    }
  }
</script>

<Card testid="playlists-card" label="Playlists">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 class="card-title">Playlists</h2>
      <p class="text-fg-muted mt-0.5 text-xs">
        Build your own rotation lists or queue community playlists (up to {playlists.play_cap} tracks
        per play).
      </p>
    </div>

    <div class="border-rule bg-surface-muted inline-flex rounded-md border p-0.5 text-xs">
      <button
        type="button"
        data-testid="playlists-tab-mine"
        class="rounded px-2.5 py-1 font-medium transition {activeTab === 'mine'
          ? 'bg-surface text-fg shadow-xs'
          : 'text-fg-muted hover:text-fg'}"
        onclick={() => {
          activeTab = 'mine';
        }}
      >
        My Playlists ({playlists.my_playlists.length})
      </button>
      <button
        type="button"
        data-testid="playlists-tab-community"
        class="rounded px-2.5 py-1 font-medium transition {activeTab === 'community'
          ? 'bg-surface text-fg shadow-xs'
          : 'text-fg-muted hover:text-fg'}"
        onclick={() => {
          activeTab = 'community';
        }}
      >
        Community ({playlists.community_playlists.length})
      </button>
    </div>
  </div>

  {#if feedback}
    <div
      data-testid="playlists-feedback"
      class="mt-3 rounded-md border px-3 py-2 text-xs {feedback.kind === 'ok'
        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-200'}"
    >
      {feedback.text}
    </div>
  {/if}

  {#if activeTab === 'mine'}
    <form onsubmit={createPlaylist} class="mt-4 flex flex-wrap gap-2">
      <input
        type="text"
        bind:value={newPlaylistName}
        placeholder="New playlist name (e.g. night run)"
        maxlength={80}
        data-testid="playlist-create-input"
        class="border-rule bg-surface text-fg placeholder:text-fg-muted min-w-48 flex-1 rounded-md border px-3 py-1.5 text-sm"
      />
      <button
        type="submit"
        disabled={busy || !newPlaylistName.trim()}
        data-testid="playlist-create-submit"
        class="btn btn-primary text-sm disabled:opacity-50"
      >
        Create Playlist
      </button>
    </form>
  {/if}

  {#if !playlists.online}
    <div class="mt-4">
      <EmptyState
        testid="playlists-offline"
        message="Playlist service is currently offline. Check back once AMC Radio reconnects."
      />
    </div>
  {:else if visiblePlaylists.length === 0}
    <div class="mt-4">
      <EmptyState
        testid="playlists-empty"
        message={activeTab === 'mine'
          ? 'You have no playlists yet. Create one above to start building your lineup.'
          : 'No community playlists found yet.'}
      />
    </div>
  {:else}
    <div class="mt-4 grid gap-4 lg:grid-cols-12">
      <div class="space-y-1.5 lg:col-span-5" data-testid="playlists-list">
        {#each visiblePlaylists as pl (pl.id)}
          {@const active = selectedId === pl.id}
          <button
            type="button"
            data-testid={`playlist-item-${pl.id}`}
            class="border-rule flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition {active
              ? 'border-accent/60 bg-accent/10 text-fg'
              : 'bg-surface hover:bg-surface-muted text-fg'}"
            onclick={() => selectPlaylist(pl.id)}
          >
            <div class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium">{pl.name}</span>
              {#if activeTab === 'community'}
                <span class="text-fg-muted block truncate text-xs">
                  by {pl.author_name || 'Community listener'}
                </span>
              {/if}
            </div>
            <span class="text-fg-muted shrink-0 font-mono text-xs">
              {pl.song_count}
              {pl.song_count === 1 ? 'track' : 'tracks'}
            </span>
          </button>
        {/each}
      </div>

      <div class="border-rule bg-surface rounded-md border p-4 lg:col-span-7">
        {#if loadingDetail}
          <p class="text-fg-muted text-sm">Loading playlist tracks…</p>
        {:else if detail}
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              {#if editingRename && detail.is_owner}
                <form onsubmit={renamePlaylist} class="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    bind:value={renameValue}
                    maxlength={80}
                    class="border-rule bg-surface text-fg rounded-md border px-2.5 py-1 text-sm"
                  />
                  <button type="submit" disabled={busy} class="btn btn-primary text-xs">
                    Save
                  </button>
                  <button
                    type="button"
                    class="btn btn-secondary text-xs"
                    onclick={() => {
                      editingRename = false;
                    }}
                  >
                    Cancel
                  </button>
                </form>
              {:else}
                <h3
                  class="text-fg truncate text-base font-semibold"
                  data-testid="playlist-detail-title"
                >
                  {detail.playlist.name}
                </h3>
                <p class="text-fg-muted mt-0.5 text-xs">
                  {detail.songs.length}
                  {detail.songs.length === 1 ? 'track' : 'tracks'}
                  {#if !detail.is_owner}
                    <span aria-hidden="true">·</span> Community playlist by {detail.playlist
                      .author_name || 'Community listener'}
                  {/if}
                </p>
              {/if}
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={busy || detail.songs.length === 0}
                data-testid="playlist-play-btn"
                class="btn btn-primary text-xs disabled:opacity-50"
                onclick={() => detail && playPlaylist(detail.playlist)}
              >
                Queue Playlist
              </button>
              {#if detail.is_owner}
                <button
                  type="button"
                  disabled={busy}
                  class="btn btn-secondary text-xs"
                  onclick={() => {
                    renameValue = detail?.playlist.name ?? '';
                    editingRename = !editingRename;
                  }}
                >
                  Rename
                </button>
                {#if detail.songs.length > 0}
                  <button
                    type="button"
                    disabled={busy}
                    class="btn btn-secondary text-xs"
                    onclick={clearPlaylist}
                  >
                    {confirmClear ? 'Confirm Clear?' : 'Clear'}
                  </button>
                {/if}
                <button
                  type="button"
                  disabled={busy}
                  data-testid="playlist-delete-btn"
                  class="btn btn-secondary text-xs text-rose-300"
                  onclick={deletePlaylist}
                >
                  {confirmDelete ? 'Confirm Delete?' : 'Delete'}
                </button>
              {/if}
            </div>
          </div>

          {#if detail.is_owner}
            <form onsubmit={addSong} class="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                bind:value={newSongQuery}
                placeholder="Add song name, artist, or YouTube URL…"
                maxlength={200}
                data-testid="playlist-add-song-input"
                class="border-rule bg-surface text-fg placeholder:text-fg-muted min-w-44 flex-1 rounded-md border px-3 py-1.5 text-sm"
              />
              <button
                type="submit"
                disabled={busy || !newSongQuery.trim()}
                data-testid="playlist-add-song-submit"
                class="btn btn-secondary text-xs disabled:opacity-50"
              >
                Add Track
              </button>
            </form>
          {/if}

          {#if detail.songs.length === 0}
            <p class="text-fg-muted mt-4 text-sm" data-testid="playlist-detail-empty">
              No tracks in this playlist yet.
            </p>
          {:else}
            <ol class="divide-rule mt-3 divide-y" data-testid="playlist-songs-list">
              {#each detail.songs as song, idx (song.id)}
                <li class="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <div class="flex min-w-0 flex-1 items-center gap-2.5">
                    <span class="text-fg-muted font-mono text-xs">#{song.position}</span>
                    <div class="min-w-0 flex-1">
                      <p class="text-fg truncate text-sm font-medium" title={song.song_title}>
                        {song.song_title}
                      </p>
                      {#if song.song_query && song.song_query !== song.song_title}
                        <p class="text-fg-muted truncate text-xs" title={song.song_query}>
                          {song.song_query}
                        </p>
                      {/if}
                    </div>
                  </div>
                  {#if detail.is_owner}
                    <div class="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={busy || idx === 0}
                        aria-label={`Move ${song.song_title} up`}
                        class="border-rule hover:bg-surface-muted rounded border px-1.5 py-0.5 text-xs disabled:opacity-40"
                        onclick={() => reorderSong(song.id, 'up')}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={busy || idx === detail.songs.length - 1}
                        aria-label={`Move ${song.song_title} down`}
                        class="border-rule hover:bg-surface-muted rounded border px-1.5 py-0.5 text-xs disabled:opacity-40"
                        onclick={() => reorderSong(song.id, 'down')}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Remove ${song.song_title}`}
                        class="border-rule hover:bg-surface-muted rounded border px-1.5 py-0.5 text-xs text-rose-300 disabled:opacity-40"
                        onclick={() => removeSong(song.id)}
                      >
                        ✕
                      </button>
                    </div>
                  {/if}
                </li>
              {/each}
            </ol>
          {/if}
        {/if}
      </div>
    </div>
  {/if}
</Card>
