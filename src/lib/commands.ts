import type { DashboardCommand } from './types';

/** Web badges only for read-only commands that have a feature page. */
export function visibleCommands(
  commands: DashboardCommand[],
  category: string,
  includeDeprecated: boolean,
): DashboardCommand[] {
  return commands.filter(
    (command) =>
      (includeDeprecated || !command.deprecated) &&
      (category === 'All' || command.category === category),
  );
}
