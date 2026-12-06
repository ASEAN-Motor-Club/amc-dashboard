import { page } from 'vitest/browser';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LiveStatusPill from './LiveStatusPill.svelte';

it('renders Live state with active rescue, event, and unread badges', async () => {
  await render(LiveStatusPill, {
    status: 'connected',
    activeRescueCount: 2,
    activeEventCount: 1,
    unreadCount: 3,
  });

  await expect.element(page.getByTestId('live-status-label')).toHaveTextContent('Live');
  await expect.element(page.getByTestId('live-rescue-badge')).toHaveTextContent('2 rescues');
  await expect.element(page.getByTestId('live-event-badge')).toHaveTextContent('1 event');
  await expect.element(page.getByTestId('live-unread-badge')).toHaveTextContent('+3');
});

it('renders Reconnecting and Offline states and triggers reconnect on click', async () => {
  const onReconnect = vi.fn();
  const { rerender } = await render(LiveStatusPill, {
    status: 'degraded',
    activeRescueCount: 0,
    activeEventCount: 0,
    unreadCount: 0,
    onReconnect,
  });

  await expect.element(page.getByTestId('live-status-label')).toHaveTextContent('Reconnecting');
  await page.getByTestId('live-status-btn').click();
  expect(onReconnect).toHaveBeenCalledTimes(1);

  await rerender({ status: 'closed', onReconnect });
  await expect.element(page.getByTestId('live-status-label')).toHaveTextContent('Offline');
});
