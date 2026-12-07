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

  /** Backend command names already carry a leading slash (e.g. "/bank"). */
  function formatCommandName(name: string): string {
    return name.startsWith('/') ? name : `/${name}`;
  }

  function extraAliases(command: DashboardCommand): string[] {
    const primary = formatCommandName(command.command).toLowerCase();
    return command.aliases
      .map(formatCommandName)
      .filter((alias) => alias.toLowerCase() !== primary);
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
      {#each commands as command, index (`${command.command}:${index}`)}
        {@const aliases = extraAliases(command)}
        <tr data-testid="command-row">
          <td class="text-fg font-mono font-medium">
            {formatCommandName(command.command)}
            {#if aliases.length > 0}
              <span class="text-fg-muted block text-xs font-normal">
                Aliases: {aliases.join(', ')}
              </span>
            {/if}
          </td>
          <td class="text-fg-muted">{command.category}</td>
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
