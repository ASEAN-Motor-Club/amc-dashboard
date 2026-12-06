import { page } from '@vitest/browser/context';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { SessionsResponse } from '$lib/api/types/settings';
import SessionsPanel from './SessionsPanel.svelte';

it('renders active and closed play sessions with duration', async () => {
  const sessions: SessionsResponse = {
    character_guid: 'GUID001',
    character_name: 'Alpha',
    days: 30,
    count: 2,
    total_seconds: 5400,
    sessions: [
      {
        id: 2,
        login_at: '2026-12-01T11:00:00Z',
        logout_at: null,
        duration_seconds: null,
        active: true,
        host: 'main',
        plausible: true,
      },
      {
        id: 1,
        login_at: '2026-12-01T08:00:00Z',
        logout_at: '2026-12-01T09:30:00Z',
        duration_seconds: 5400,
        active: false,
        host: 'main',
        plausible: true,
      },
    ],
  };

  await render(SessionsPanel, { sessions });

  expect(page.getByTestId('sessions-count').element().textContent).toContain('2');
  expect(page.getByTestId('sessions-total-time').element().textContent).toContain('1h 30m');
  expect(page.getByTestId('session-active-badge').element().textContent).toContain(
    'Session Active',
  );
  expect(page.getByTestId('session-row').elements()).toHaveLength(2);
});
