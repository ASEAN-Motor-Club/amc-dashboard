import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CharacterSelector from './CharacterSelector.svelte';
import { GUID_ALT, GUID_DRIVER } from '../../test/fixtures/dashboard';

const characters = [
  { id: 1001, guid: GUID_DRIVER, name: 'TestDriver', last_online: null },
  { id: 1002, guid: GUID_ALT, name: 'SecondAlt', last_online: null },
];

it('CH-UI-01 renders one option per character keyed by GUID with a short-GUID label', async () => {
  render(CharacterSelector, {
    characters,
    selectedGuid: GUID_ALT,
    next: '/dashboard/bank',
  });

  await expect.element(page.getByTestId('character-selector')).toBeVisible();
  const options = page.getByTestId('character-option').elements() as HTMLOptionElement[];
  expect(options).toHaveLength(2);
  expect(options.map((option) => option.value)).toEqual([GUID_DRIVER, GUID_ALT]);
  expect(options[0]?.textContent).toContain('TestDriver');
  expect(options[0]?.textContent).toContain(GUID_DRIVER.slice(0, 8));
  const select = page.getByTestId('character-select').elements()[0] as HTMLSelectElement;
  expect(select.value).toBe(GUID_ALT);
  const hidden = page
    .getByTestId('character-selector')
    .elements()[0]
    ?.querySelector('input[name="next"]') as HTMLInputElement | null;
  expect(hidden?.value).toBe('/dashboard/bank');
});

it('CH-UI-01 an empty character list renders the notice, not the selector', async () => {
  render(CharacterSelector, { characters: [], selectedGuid: null });

  await expect
    .element(page.getByTestId('character-empty'))
    .toHaveTextContent('No linked character — data unavailable');
  expect(page.getByTestId('character-selector').elements()).toHaveLength(0);
});

it('CH-ID-02 a character with a null GUID is excluded from the selector entirely', async () => {
  render(CharacterSelector, {
    characters: [...characters, { id: 1003, guid: null, name: 'NoGuidGhost', last_online: null }],
    selectedGuid: GUID_DRIVER,
  });

  await expect.element(page.getByTestId('character-selector')).toBeVisible();
  const options = page.getByTestId('character-option').elements() as HTMLOptionElement[];
  expect(options).toHaveLength(2);
  expect(options.map((option) => option.value)).toEqual([GUID_DRIVER, GUID_ALT]);
  const markup = page.getByTestId('character-selector').elements()[0]?.innerHTML ?? '';
  expect(markup).not.toContain('NoGuidGhost');
});
