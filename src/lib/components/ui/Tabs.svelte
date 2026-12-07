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

<div role="tablist" aria-label={label} class="border-rule flex flex-wrap gap-1 border-b">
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
      class="relative px-3.5 py-2 text-sm transition {selected
        ? 'border-accent text-fg border-b-2 font-semibold'
        : 'text-fg-muted hover:bg-hover hover:text-fg border-b-2 border-transparent font-medium'} {tab.disabled
        ? 'cursor-not-allowed opacity-50'
        : ''}"
    >
      {tab.label}
    </button>
  {/each}
</div>
