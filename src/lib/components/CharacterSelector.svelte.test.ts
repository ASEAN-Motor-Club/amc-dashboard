import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CharacterSelector from './CharacterSelector.svelte';

const characters = [
  { id: 1001, name: 'TestDriver', last_online: null },
  { id: 1002, name: 'SecondAlt', last_online: null },
];

it('CH-UI-01 renders one option per character and selects the active id', async () => {
  render(CharacterSelector, {
    characters,
    selectedId: 1002,
    next: '/dashboard/bank',
  });

  await expect.element(page.getByTestId('character-selector')).toBeVisible();
  expect(page.getByTestId('character-option').elements()).toHaveLength(2);
  const select = page.getByTestId('character-select').elements()[0] as HTMLSelectElement;
  expect(select.value).toBe('1002');
  const hidden = page
    .getByTestId('character-selector')
    .elements()[0]
    ?.querySelector('input[name="next"]') as HTMLInputElement | null;
  expect(hidden?.value).toBe('/dashboard/bank');
});

it('CH-UI-01 an empty character list renders the notice, not the selector', async () => {
  render(CharacterSelector, { characters: [], selectedId: null });

  await expect
    .element(page.getByTestId('character-empty'))
    .toHaveTextContent('No linked character — data unavailable');
  expect(page.getByTestId('character-selector').elements()).toHaveLength(0);
});
