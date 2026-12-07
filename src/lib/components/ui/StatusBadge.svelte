<script lang="ts">
  import type { Snippet } from 'svelte';

  export type StatusTone = 'neutral' | 'ok' | 'warn' | 'danger' | 'info';

  const TONE_CLASSES: Record<StatusTone, string> = {
    neutral: 'border-l-rule-strong bg-panel text-fg-secondary',
    ok: 'border-l-ok bg-ok-soft text-ok',
    warn: 'border-l-warn bg-warn-soft text-warn',
    danger: 'border-l-danger bg-danger-soft text-danger',
    info: 'border-l-info bg-info-soft text-info',
  };

  let {
    tone = 'neutral',
    label = undefined,
    testid = undefined,
    className = '',
    children = undefined,
  }: {
    tone?: StatusTone;
    label?: string;
    testid?: string;
    className?: string;
    children?: Snippet;
  } = $props();
</script>

<span
  data-testid={testid}
  class="inline-flex items-center gap-1.5 rounded-[2px] border-l-2 px-2 py-0.5 text-xs font-medium {TONE_CLASSES[
    tone
  ]} {className}"
>
  {#if children}
    {@render children()}
  {:else if label}
    {label}
  {/if}
</span>
