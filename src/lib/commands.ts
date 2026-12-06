import type { DashboardCommand } from './types';

/** Web badges only for read-only commands that have a feature page. */
export function visibleCommands(
  commands: DashboardCommand[],
  category: string,
  includeDeprecated: boolean,
  search = '',
): DashboardCommand[] {
  const query = search.trim().toLowerCase();
  return commands.filter((command) => {
    if (!includeDeprecated && command.deprecated) return false;
    if (category !== 'All' && command.category !== category) return false;
    if (!query) return true;
    return (
      command.command.toLowerCase().includes(query) ||
      command.description.toLowerCase().includes(query) ||
      command.aliases.some((alias) => alias.toLowerCase().includes(query))
    );
  });
}
