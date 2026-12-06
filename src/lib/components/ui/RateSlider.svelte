<script lang="ts">
  const DEFAULT_PRESETS = [0, 25, 50, 75, 100] as const;

  let {
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    label,
    id = 'rate-slider',
    presets = [...DEFAULT_PRESETS],
    disabled = false,
    onChange,
  }: {
    value: number;
    min?: number;
    max?: number;
    step?: number;
    label: string;
    id?: string;
    presets?: number[];
    disabled?: boolean;
    onChange?: (value: number) => void;
  } = $props();

  function commit(raw: number): void {
    if (!Number.isFinite(raw)) return;
    const clamped = Math.min(max, Math.max(min, Math.round(raw / step) * step));
    value = clamped;
    onChange?.(clamped);
  }

  function handleRangeInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    commit(Number(input.value));
  }

  function handleNumberInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    if (input.value === '') return;
    commit(Number(input.value));
  }
</script>

<div class="space-y-2.5">
  <div class="flex items-center justify-between gap-3">
    <label for={`${id}-range`} class="text-sm font-medium text-slate-200">{label}</label>
    <div class="flex items-center gap-1.5">
      <input
        id={`${id}-number`}
        type="number"
        {min}
        {max}
        {step}
        {disabled}
        {value}
        aria-label={`${label} percentage`}
        oninput={handleNumberInput}
        class="w-20 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-right text-sm text-slate-100"
      />
      <span class="text-sm text-slate-400">%</span>
    </div>
  </div>

  <input
    id={`${id}-range`}
    type="range"
    {min}
    {max}
    {step}
    {disabled}
    {value}
    aria-label={label}
    oninput={handleRangeInput}
    class="h-2 w-full cursor-pointer accent-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
  />

  {#if presets.length > 0}
    <div class="flex flex-wrap gap-1.5">
      {#each presets as preset (preset)}
        <button
          type="button"
          {disabled}
          onclick={() => commit(preset)}
          aria-pressed={value === preset}
          class="rounded-md border px-2 py-0.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 {value ===
          preset
            ? 'border-sky-500 bg-sky-500/20 text-sky-200'
            : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'}"
        >
          {preset}%
        </button>
      {/each}
    </div>
  {/if}
</div>
