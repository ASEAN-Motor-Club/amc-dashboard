import { page, userEvent } from '@vitest/browser/context';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ConfirmModal from './ConfirmModal.svelte';

it('renders dialog, closes on Escape, and fires onCancel', async () => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  await render(ConfirmModal, {
    open: true,
    title: 'Burn funds?',
    description: 'This action cannot be undone.',
    onConfirm,
    onCancel,
  });

  const dialog = page.getByRole('dialog');
  await expect.element(dialog).toBeVisible();
  await expect.element(page.getByText('Burn funds?')).toBeVisible();

  await userEvent.keyboard('{Escape}');
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();
  await expect.element(dialog).not.toBeInTheDocument();
});

it('requires typed phrase match before enabling confirm', async () => {
  const onConfirm = vi.fn();

  await render(ConfirmModal, {
    open: true,
    title: 'Delete record',
    confirmLabel: 'Delete',
    confirmPhrase: 'DELETE',
    onConfirm,
  });

  const confirmBtn = page.getByRole('button', { name: 'Delete' });
  await expect.element(confirmBtn).toBeDisabled();

  const input = page.getByRole('textbox');
  await input.fill('DEL');
  await expect.element(confirmBtn).toBeDisabled();

  await input.fill('DELETE');
  await expect.element(confirmBtn).toBeEnabled();

  await confirmBtn.click();
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
