<script lang="ts">
  export interface TabItem {
    id: string;
    label: string;
    disabled?: boolean;
  }

  let {
    tabs,
    activeTab = $bindable(''),
    label = 'Sections',
    onChange,
  }: {
    tabs: readonly TabItem[];
    activeTab?: string;
    label?: string;
    onChange?: (id: string) => void;
  } = $props();

  let tabButtons: Record<string, HTMLButtonElement | undefined> = {};

  function selectTab(id: string): void {
    activeTab = id;
    onChange?.(id);
  }

  function handleKeydown(event: KeyboardEvent, index: number): void {
    const enabledIndices = tabs
      .map((tab, idx) => (tab.disabled ? -1 : idx))
      .filter((idx) => idx !== -1);
    if (enabledIndices.length === 0) return;

    let targetIndex: number | undefined;
    const currentPos = enabledIndices.indexOf(index);

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        targetIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        targetIndex =
          enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
        break;
      case 'Home':
        targetIndex = enabledIndices[0];
        break;
      case 'End':
        targetIndex = enabledIndices[enabledIndices.length - 1];
        break;
      default:
        return;
    }

    if (targetIndex === undefined) return;
    const nextTab = tabs[targetIndex];
    if (!nextTab) return;

    event.preventDefault();
    selectTab(nextTab.id);
    tabButtons[nextTab.id]?.focus();
  }
</script>

<div role="tablist" aria-label={label} class="flex flex-wrap gap-1 border-b border-slate-800 pb-1">
  {#each tabs as tab, index (tab.id)}
    {@const selected = activeTab === tab.id}
    <button
      bind:this={tabButtons[tab.id]}
      type="button"
      role="tab"
      id={`tab-${tab.id}`}
      aria-selected={selected}
      aria-disabled={tab.disabled ? 'true' : undefined}
      disabled={tab.disabled}
      tabindex={selected ? 0 : -1}
      onclick={() => !tab.disabled && selectTab(tab.id)}
      onkeydown={(event) => handleKeydown(event, index)}
      class="relative rounded-md px-3 py-1.5 text-sm font-medium transition {selected
        ? 'bg-sky-500/15 text-sky-300'
        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'} {tab.disabled
        ? 'cursor-not-allowed opacity-50'
        : ''}"
    >
      {tab.label}
      {#if selected}
        <span
          aria-hidden="true"
          class="absolute inset-x-2 -bottom-1.5 h-0.5 rounded-full bg-sky-400"
        ></span>
      {/if}
    </button>
  {/each}
</div>
