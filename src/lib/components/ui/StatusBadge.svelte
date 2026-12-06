<script lang="ts">
  import type { Snippet } from 'svelte';

  export type StatusTone = 'neutral' | 'ok' | 'warn' | 'danger' | 'info';

  const TONE_CLASSES: Record<StatusTone, string> = {
    neutral: 'border-slate-700 bg-slate-800/80 text-slate-200',
    ok: 'border-emerald-800 bg-emerald-950/70 text-emerald-200',
    warn: 'border-amber-800 bg-amber-950/70 text-amber-200',
    danger: 'border-rose-800 bg-rose-950/70 text-rose-200',
    info: 'border-sky-800 bg-sky-950/70 text-sky-200',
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
  class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium {TONE_CLASSES[
    tone
  ]} {className}"
>
  {#if children}
    {@render children()}
  {:else if label}
    {label}
  {/if}
</span>
