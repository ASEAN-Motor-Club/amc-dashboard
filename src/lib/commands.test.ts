import { expect, it } from 'vitest';
import { COMMANDS_PAYLOAD } from '../test/fixtures/dashboard';
import { visibleCommands } from './commands';

it('CMD-U-02 filters deprecated and category rows', () => {
  const all = visibleCommands(COMMANDS_PAYLOAD.commands, 'All', false);
  expect(all).toHaveLength(3);
  expect(visibleCommands(COMMANDS_PAYLOAD.commands, 'Money', false)).toHaveLength(1);
  expect(visibleCommands(COMMANDS_PAYLOAD.commands, 'All', true)).toHaveLength(4);
});
