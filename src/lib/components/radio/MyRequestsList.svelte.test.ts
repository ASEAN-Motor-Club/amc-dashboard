import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { RadioUserRequest } from '$lib/api/types/radio';

vi.mock('$app/forms', () => ({
  deserialize: (raw: string) => {
    const parsed = JSON.parse(raw) as { type: string; status?: number; data?: string };
    if (typeof parsed.data === 'string') {
      return { ...parsed, data: JSON.parse(parsed.data) };
    }
    return parsed;
  },
}));

import MyRequestsList from './MyRequestsList.svelte';

const SAMPLE_REQUESTS: RadioUserRequest[] = [
  {
    id: 1,
    song_title: 'Deja Vu',
    song_url: 'https://youtu.be/dejavu',
    requester_name: 'Takumi',
    requested_at: '2026-12-07T08:00:00Z',
    can_rerequest: false,
    blocked_reason: 'recently_queued',
  },
  {
    id: 2,
    song_title: 'Night of Fire',
    song_url: 'https://youtu.be/fire',
    requester_name: 'Takumi',
    requested_at: '2026-12-01T08:00:00Z',
    can_rerequest: true,
    blocked_reason: null,
  },
];

describe('MyRequestsList', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders empty state when user has no prior requests', async () => {
    await render(MyRequestsList, {
      requests: [],
      selectedCharacter: { guid: 'GUID-1', name: 'Takumi' },
    });
    await expect.element(page.getByTestId('my-requests-empty')).toBeVisible();
  });

  it('shows blocked badge for recent songs and submits Re-request for eligible ones', async () => {
    const requestsSeen: { url: string; body: string }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        requestsSeen.push({ url, body: String(init?.body ?? '') });
        return new Response(
          JSON.stringify({
            type: 'success',
            status: 200,
            data: JSON.stringify({
              action: 'request',
              ok: true,
              status: 'queued',
              title: 'Night of Fire',
            }),
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const onRequested = vi.fn();
    await render(MyRequestsList, {
      requests: SAMPLE_REQUESTS,
      selectedCharacter: { guid: 'GUID-1', name: 'Takumi' },
      onRequested,
    });

    await expect.element(page.getByTestId('my-request-time-0')).toBeVisible();
    await expect
      .element(page.getByTestId('rerequest-blocked-0'))
      .toHaveTextContent('Queued recently');

    const btn = page.getByTestId('rerequest-btn-1');
    await expect.element(btn).toBeEnabled();
    await btn.click();

    await expect
      .element(page.getByTestId('rerequest-feedback-1'))
      .toHaveTextContent('Night of Fire');
    expect(requestsSeen).toHaveLength(1);
    expect(requestsSeen[0]?.url).toContain('?/request');
    expect(new URLSearchParams(requestsSeen[0]?.body).get('query')).toBe('https://youtu.be/fire');
    expect(onRequested).toHaveBeenCalledTimes(1);
  });
});
