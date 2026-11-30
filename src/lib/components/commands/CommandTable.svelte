<script lang="ts">
  import type { DashboardCommand } from '$lib/types';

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
  <p data-testid="commands-empty" class="text-sm text-slate-400">No commands match this filter.</p>
{:else}
  <div class="overflow-x-auto rounded-xl border border-slate-800">
    <table class="w-full text-left text-sm">
      <tbody>
        {#each commands as command (command.command)}
          <tr data-testid="command-row" class="border-t border-slate-800">
            <td class="p-3 font-medium">/{command.command}</td>
            <td class="p-3 text-slate-400">{command.category}</td>
            <td class="p-3">{command.description}</td>
            <td class="p-3">
              {#if command.webPanel}
                <a
                  data-testid="web-badge"
                  href={webPanelHref(command.webPanel)}
                  class="rounded bg-slate-700 px-2 py-1 text-xs">Web</a
                >
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
