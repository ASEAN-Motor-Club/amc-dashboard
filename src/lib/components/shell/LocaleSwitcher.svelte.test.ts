import { page, userEvent } from '@vitest/browser/context';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LocaleSwitcher from './LocaleSwitcher.svelte';

it('renders all supported locales and normalizes backend aliases', async () => {
  render(LocaleSwitcher, { locale: 'zho' });

  const select = page.getByTestId('locale-switcher').element() as HTMLSelectElement;
  expect(select).toBeVisible();
  expect(select.value).toBe('zh-hans');
  expect(select.getAttribute('aria-label')).toBe('语言');

  const options = Array.from(select.options).map((opt) => ({
    value: opt.value,
    label: opt.textContent?.trim(),
  }));
  expect(options).toEqual([
    { value: 'en', label: 'English' },
    { value: 'id', label: 'Bahasa Indonesia' },
    { value: 'zh-hans', label: '简体中文' },
  ]);
});

it('updates selection, writes locale cookie, and invokes onLocaleChange on selection', async () => {
  const onLocaleChange = vi.fn();
  const formSubmitPrevent = (event: SubmitEvent) => event.preventDefault();
  document.addEventListener('submit', formSubmitPrevent);

  try {
    render(LocaleSwitcher, { locale: 'en-gb', onLocaleChange });

    const select = page.getByTestId('locale-switcher');
    await expect.element(select).toHaveValue('en');

    await userEvent.selectOptions(select, 'id');

    await expect.element(select).toHaveValue('id');
    expect(onLocaleChange).toHaveBeenCalledWith('id');
    expect(document.cookie).toContain('amc-locale=id');
    expect(select.element().getAttribute('aria-label')).toBe('Bahasa');
  } finally {
    document.removeEventListener('submit', formSubmitPrevent);
  }
});
