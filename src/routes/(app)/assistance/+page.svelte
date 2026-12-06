<script lang="ts">
  import ReadinessStrip from '$lib/components/assistance/ReadinessStrip.svelte';
  import RefuelPanel from '$lib/components/assistance/RefuelPanel.svelte';
  import RepairPanel from '$lib/components/assistance/RepairPanel.svelte';
  import RescuePanel from '$lib/components/assistance/RescuePanel.svelte';
  import CharacterScope from '$lib/components/CharacterScope.svelte';
  import FetchError from '$lib/components/FetchError.svelte';
  import PageHeader from '$lib/components/ui/PageHeader.svelte';
  import type { ActionData, PageData } from './$types';

  let { data, form = null }: { data: PageData; form?: ActionData | null } = $props();
</script>

<svelte:head><title>Road Assistance · AMC Player Dashboard</title></svelte:head>

<section class="mx-auto max-w-5xl space-y-6">
  <PageHeader
    title="Road Assistance Hub"
    description="Emergency rescue dispatch, on-call refuel truck, event field repair, and RP mode."
  />

  {#if data.assistanceStatus.state === 'ok'}
    {@const status = data.assistanceStatus.data}
    <CharacterScope
      characterGuid={status.character_guid}
      characterName={status.character_name ?? null}
    />

    <ReadinessStrip {status} {form} />

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="lg:col-span-2">
        <RescuePanel
          online={status.online}
          openRescues={data.rescueBoard.state === 'ok' ? data.rescueBoard.data.open_rescues : []}
          cooldownSeconds={data.rescueBoard.state === 'ok'
            ? data.rescueBoard.data.cooldown_remaining_seconds
            : status.rescue_cooldown_remaining_seconds}
          {form}
        />
      </div>

      <RefuelPanel
        online={status.online}
        refuel={status.refuel}
        attemptId={data.refuelAttemptId}
        {form}
      />

      <RepairPanel online={status.online} repair={status.repair} {form} />
    </div>

    {#if data.rescueBoard.state !== 'ok'}
      <FetchError
        state={data.rescueBoard.state === 'error' ? 'error' : data.rescueBoard.state}
        resource="rescue board"
        status={data.rescueBoard.state === 'error' ? data.rescueBoard.status : undefined}
      />
    {/if}
  {:else}
    <FetchError
      state={data.assistanceStatus.state === 'error' ? 'error' : data.assistanceStatus.state}
      resource="assistance status"
      status={data.assistanceStatus.state === 'error' ? data.assistanceStatus.status : undefined}
    />
  {/if}
</section>
