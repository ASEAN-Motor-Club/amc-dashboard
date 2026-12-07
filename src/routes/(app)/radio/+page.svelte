<script lang="ts">
  import { onMount } from 'svelte';
  import type {
    RadioPlaylistsListResponse,
    RadioStateResponse,
    RadioUserRequestsResponse,
  } from '$lib/api/types/radio';
  import FetchError from '$lib/components/FetchError.svelte';
  import MyRequestsList from '$lib/components/radio/MyRequestsList.svelte';
  import PlaylistsPanel from '$lib/components/radio/PlaylistsPanel.svelte';
  import QueuedSongsList from '$lib/components/radio/QueuedSongsList.svelte';
  import RequestHistory from '$lib/components/radio/RequestHistory.svelte';
  import SongRequestForm from '$lib/components/radio/SongRequestForm.svelte';
  import StudioPlayer from '$lib/components/radio/StudioPlayer.svelte';
  import TopLikedList from '$lib/components/radio/TopLikedList.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import { radioPlayer } from '$lib/stores/radioPlayer.svelte';
  import type { ActionData, PageData } from './$types';

  const POLL_INTERVAL_MS = 12_000;

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();

  let polledRadio = $state<RadioStateResponse | null>(null);
  let polledMyRequests = $state<RadioUserRequestsResponse | null>(null);
  let requestQuery = $state('');

  const activeRadio = $derived(polledRadio ?? (data.radio.state === 'ok' ? data.radio.data : null));
  const activeMyRequests = $derived(
    polledMyRequests?.requests ??
      (data.myRequests?.state === 'ok' ? data.myRequests.data.requests : []),
  );
  const activePlaylists = $derived<RadioPlaylistsListResponse>(
    data.playlists?.state === 'ok'
      ? data.playlists.data
      : { online: false, my_playlists: [], community_playlists: [], play_cap: 10 },
  );

  function syncPlayerMetadata(state: RadioStateResponse | null): void {
    if (!state) return;
    radioPlayer.updateMetadata({
      songTitle: state.now_playing?.playing ? (state.now_playing.song_title ?? null) : null,
      requester: state.now_playing?.playing ? (state.now_playing.requester ?? null) : null,
      listeners: state.listeners,
    });
  }

  $effect(() => {
    syncPlayerMetadata(activeRadio);
  });

  async function refreshRadioStatus(): Promise<void> {
    try {
      const [statusRes, myReqRes] = await Promise.all([
        fetch('/radio/status', { headers: { Accept: 'application/json' } }),
        fetch('/radio/my-requests', { headers: { Accept: 'application/json' } }),
      ]);
      if (statusRes.ok) {
        const nextState = (await statusRes.json()) as RadioStateResponse;
        polledRadio = nextState;
        syncPlayerMetadata(nextState);
      }
      if (myReqRes.ok) {
        polledMyRequests = (await myReqRes.json()) as RadioUserRequestsResponse;
      }
    } catch {
      // Ignore transient poll errors; next interval will retry.
    }
  }

  onMount(() => {
    const timer = setInterval(() => {
      void refreshRadioStatus();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  });

  function handlePrefillTrack(title: string): void {
    requestQuery = title;
  }
</script>

<svelte:head><title>AMC Radio · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="AMC Radio"
    description="Live radio player, track requests, your request history, and listener voting."
  />

  {#if data.radio.state !== 'ok' && !activeRadio}
    <FetchError
      state={data.radio.state === 'error' ? 'error' : data.radio.state}
      resource="AMC Radio"
      status={data.radio.state === 'error' ? data.radio.status : undefined}
    />
  {:else if activeRadio}
    <StudioPlayer
      radio={activeRadio}
      isAdmin={data.isAdmin}
      {form}
      onActionComplete={refreshRadioStatus}
    />

    <QueuedSongsList queue={activeRadio.queued_songs ?? []} />

    <SongRequestForm
      bind:query={requestQuery}
      selectedCharacter={data.selectedCharacter}
      {form}
      onRequested={refreshRadioStatus}
    />

    <MyRequestsList
      requests={activeMyRequests}
      selectedCharacter={data.selectedCharacter}
      onRequested={refreshRadioStatus}
    />

    <PlaylistsPanel playlists={activePlaylists} onPlayed={refreshRadioStatus} />

    <div class="grid gap-6 lg:grid-cols-2">
      <RequestHistory requests={activeRadio.recent_requests} />
      <TopLikedList tracks={activeRadio.top_liked} onSelectTrack={handlePrefillTrack} />
    </div>
  {/if}
</section>
