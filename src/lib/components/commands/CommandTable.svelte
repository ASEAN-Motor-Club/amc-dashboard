<script lang="ts">
  import type { DashboardCommand } from '$lib/types';
  import Table from '$lib/components/ui/Table.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';

  let { commands }: { commands: DashboardCommand[] } = $props();

  /** Backend webPanel values still carry the old /dashboard prefix. */
  function webPanelHref(webPanel: string): string {
    const path = webPanel.startsWith('/dashboard/')
      ? webPanel.slice('/dashboard'.length)
      : webPanel;
    return path.startsWith('/') ? path : `/${path}`;
  }
</script>

{#if commands.length === 0}
  <EmptyState testid="commands-empty" message="No commands match this filter." />
{:else}
  <Table caption="Dashboard command catalogue">
    <thead>
      <tr>
        <th scope="col">Command</th>
        <th scope="col">Category</th>
        <th scope="col">Description</th>
        <th scope="col">Web panel</th>
      </tr>
    </thead>
    <tbody>
      {#each commands as command (command.command)}
        <tr data-testid="command-row">
          <td class="font-medium">/{command.command}</td>
          <td class="text-slate-400">{command.category}</td>
          <td>{command.description}</td>
          <td>
            {#if command.webPanel}
              <a data-testid="web-badge" href={webPanelHref(command.webPanel)} class="badge">Web</a>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </Table>
{/if}
