import { page } from '@vitest/browser/context';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PlaylistsPanel from './PlaylistsPanel.svelte';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('RADIO-P-01 renders user playlists, fetches detail, and queues a playlist', async () => {
  const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.endsWith('/radio/playlists/1') && (!init?.method || init.method === 'GET')) {
      return new Response(
        JSON.stringify({
          playlist: { id: 1, name: 'night drive', song_count: 2 },
          songs: [
            {
              id: 10,
              playlist_id: 1,
              song_query: 'Nightcall',
              song_title: 'Kavinsky - Nightcall',
              position: 1,
            },
            {
              id: 11,
              playlist_id: 1,
              song_query: 'Deja Vu',
              song_title: 'Initial D - Deja Vu',
              position: 2,
            },
          ],
          is_owner: true,
          play_cap: 10,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (url.endsWith('/radio/playlists/2') && (!init?.method || init.method === 'GET')) {
      return new Response(
        JSON.stringify({
          playlist: {
            id: 2,
            discord_id: '999999',
            author_name: 'Keisuke',
            name: 'touge classics',
            song_count: 1,
          },
          songs: [
            {
              id: 20,
              playlist_id: 2,
              song_query: 'Running in the 90s',
              song_title: 'Max Coveri - Running in the 90s',
              position: 1,
            },
          ],
          is_owner: false,
          play_cap: 10,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (url.endsWith('/radio/playlists/1/play') && init?.method === 'POST') {
      return new Response(
        JSON.stringify({ ok: true, playlist: 'night drive', total: 2, queued: 2 }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify({ error: 'unexpected' }), { status: 404 });
  });
  vi.stubGlobal('fetch', fetchSpy);

  await render(PlaylistsPanel, {
    playlists: {
      online: true,
      my_playlists: [{ id: 1, name: 'night drive', song_count: 2 }],
      community_playlists: [
        {
          id: 2,
          discord_id: '999999',
          author_name: 'Keisuke',
          name: 'touge classics',
          song_count: 1,
        },
      ],
      play_cap: 10,
    },
  });

  await expect
    .element(page.getByTestId('playlists-tab-mine'))
    .toHaveTextContent('My Playlists (1)');
  await expect
    .element(page.getByTestId('playlists-tab-community'))
    .toHaveTextContent('Community (1)');
  await expect.element(page.getByTestId('playlist-detail-title')).toHaveTextContent('night drive');
  await expect.element(page.getByText('Kavinsky - Nightcall')).toBeVisible();
  await expect.element(page.getByText('Initial D - Deja Vu')).toBeVisible();

  await page.getByTestId('playlist-play-btn').click();
  await expect
    .element(page.getByTestId('playlists-feedback'))
    .toHaveTextContent('Queueing 2 tracks from "night drive". Tracks download in the background.');

  await page.getByTestId('playlists-tab-community').click();
  await expect.element(page.getByTestId('playlist-item-2').getByText('by Keisuke')).toBeVisible();
  await expect.element(page.getByText('Community playlist by Keisuke')).toBeVisible();
});
