<script lang="ts">
  import { onMount } from 'svelte';
  import type { RadioStateResponse } from '$lib/api/types/radio';
  import FetchError from '$lib/components/FetchError.svelte';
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
  let requestQuery = $state('');

  const activeRadio = $derived(polledRadio ?? (data.radio.state === 'ok' ? data.radio.data : null));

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
      const response = await fetch('/radio/status', {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return;
      const nextState = (await response.json()) as RadioStateResponse;
      polledRadio = nextState;
      syncPlayerMetadata(nextState);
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
    description="Live radio player, track requests, and listener voting."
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

    <SongRequestForm
      bind:query={requestQuery}
      selectedCharacter={data.selectedCharacter}
      {form}
      onRequested={refreshRadioStatus}
    />

    <div class="grid gap-6 lg:grid-cols-2">
      <RequestHistory requests={activeRadio.recent_requests} />
      <TopLikedList tracks={activeRadio.top_liked} onSelectTrack={handlePrefillTrack} />
    </div>
  {/if}
</section>
