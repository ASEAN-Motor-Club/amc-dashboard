<script lang="ts">
  import type { EventLegality, EventTTClassSummary } from '$lib/api/types/events';
  import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
  import { eventStateBadgeTone, legalityBadgeTone, legalityLabel } from './eventFormat';

  let {
    state = undefined,
    stateLabel = undefined,
    legality = 'legal',
    ttClass = null,
    isParticipating = false,
    isOwner = false,
  }: {
    state?: number;
    stateLabel?: string;
    legality?: EventLegality | string;
    ttClass?: EventTTClassSummary | null;
    isParticipating?: boolean;
    isOwner?: boolean;
  } = $props();
</script>

<div class="flex flex-wrap items-center gap-1.5">
  {#if state !== undefined && stateLabel}
    <StatusBadge tone={eventStateBadgeTone(state)} label={stateLabel} testid="event-state-badge" />
  {/if}
  <StatusBadge
    tone={legalityBadgeTone(legality)}
    label={legalityLabel(legality)}
    testid="event-legality-badge"
  />
  {#if ttClass}
    <StatusBadge
      tone="warn"
      label={`${ttClass.name} · ${ttClass.max_hp} HP`}
      testid="event-ttclass-badge"
    />
  {/if}
  {#if isParticipating}
    <StatusBadge tone="info" label="You are in this event" testid="event-participating-badge" />
  {/if}
  {#if isOwner}
    <StatusBadge tone="neutral" label="Host" testid="event-owner-badge" />
  {/if}
</div>
