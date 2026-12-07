import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import QueuedSongsList from './QueuedSongsList.svelte';

it('RADIO-Q-01 renders queued songs in order with requester attribution', async () => {
  await render(QueuedSongsList, {
    queue: [
      {
        position: 1,
        song_title: 'Gas Gas Gas',
        song_url: 'https://youtu.be/gas',
        requester_name: 'Bravo',
      },
      {
        position: 2,
        song_title: 'Night of Fire',
        song_url: null,
        requester_name: null,
      },
    ],
  });

  await expect.element(page.getByTestId('queued-songs-count')).toHaveTextContent('2 tracks');
  await expect.element(page.getByText('#1')).toBeVisible();
  await expect.element(page.getByText('Gas Gas Gas')).toBeVisible();
  await expect.element(page.getByText('Requested by Bravo')).toBeVisible();
  await expect.element(page.getByText('#2')).toBeVisible();
  await expect.element(page.getByText('Night of Fire')).toBeVisible();
  await expect.element(page.getByText('Requested by Listener')).toBeVisible();
});

it('RADIO-Q-02 renders empty state when queue has no tracks', async () => {
  await render(QueuedSongsList, { queue: [] });

  await expect.element(page.getByTestId('queued-songs-count')).toHaveTextContent('0 tracks');
  await expect.element(page.getByTestId('queued-songs-empty')).toBeVisible();
});
