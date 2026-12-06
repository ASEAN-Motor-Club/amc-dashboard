import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { STREAK_LOW_PAYLOAD, STREAK_PAYLOAD } from '../../../test/fixtures/dashboard';
import StreakSummary from './StreakSummary.svelte';

it('STREAK-W-01 prints the streak, banked shield and live name tag', async () => {
  await render(StreakSummary, { streak: STREAK_PAYLOAD });

  await expect.element(page.getByTestId('streak-current')).toHaveTextContent('9');
  await expect.element(page.getByTestId('streak-tag')).toHaveTextContent('L9');
  await expect.element(page.getByTestId('streak-shields')).toHaveTextContent('1 available');
  await expect
    .element(page.getByTestId('streak-next-shield'))
    .toHaveTextContent('2 of 7 days (5 left)');
  await expect.element(page.getByTestId('streak-claim')).toHaveTextContent('100,000');
  await expect.element(page.getByTestId('streak-last-claim')).toHaveTextContent('29 Nov 2026');

  // Two of the seven days toward the next shield are already logged.
  await expect
    .element(page.getByTestId('streak-shield-progress'))
    .toHaveAttribute('aria-valuenow', '2');
});

it('STREAK-W-02 shows no tag and a threshold hint below the minimum streak', async () => {
  await render(StreakSummary, { streak: STREAK_LOW_PAYLOAD });

  await expect.element(page.getByTestId('streak-current')).toHaveTextContent('3');
  await expect.element(page.getByTestId('streak-tag')).toHaveTextContent('Unlocks after 4 days');
  await expect.element(page.getByTestId('streak-shields')).toHaveTextContent('0 available');
});

it('STREAK-W-03 tells a player whose reward is already claimed to come back', async () => {
  await render(StreakSummary, {
    streak: { ...STREAK_PAYLOAD, claimed_today: true, next_reward: 100_000 },
  });

  await expect
    .element(page.getByTestId('streak-claim'))
    .toHaveTextContent("Today's reward is claimed");
  await expect.element(page.getByTestId('streak-claim')).toHaveTextContent('100,000');
});
