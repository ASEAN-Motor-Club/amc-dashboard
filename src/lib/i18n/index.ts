import type { RouteGroup } from '$lib/routes';
import { en } from './en';
import { id } from './id';
import { zhHans } from './zh-hans';

export type Locale = 'en' | 'id' | 'zh-hans';

export const DEFAULT_LOCALE: Locale = 'en';

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'id', 'zh-hans'] as const;

export const LOCALE_COOKIE = 'amc-locale';

export type MessageKey = keyof typeof en;
export type MessageCatalog = Record<MessageKey, string>;

export interface LocaleOption {
  code: Locale;
  label: string;
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: 'en', label: 'English' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'zh-hans', label: '简体中文' },
] as const;

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  id: 'Bahasa Indonesia',
  'zh-hans': '简体中文',
};

export const CATALOGS: Record<Locale, MessageCatalog> = {
  en,
  id,
  'zh-hans': zhHans,
};

const GROUP_LABEL_KEYS: Record<RouteGroup, MessageKey> = {
  Overview: 'nav.group.overview',
  Finance: 'nav.group.finance',
  Government: 'nav.group.government',
  Work: 'nav.group.work',
  Garage: 'nav.group.garage',
  Events: 'nav.group.events',
  Assistance: 'nav.group.assistance',
  Community: 'nav.group.community',
  Account: 'nav.group.account',
  Ops: 'nav.group.ops',
};

/**
 * Normalize backend `Player.language` / ISO 639-1 / ISO 639-2 / regional codes
 * into a canonical dashboard locale (`en`, `id`, `zh-hans`).
 */
export function normalizeLocale(raw?: string | null): Locale {
  const value = (raw ?? '').trim().toLowerCase().replaceAll('_', '-');
  if (!value) return DEFAULT_LOCALE;

  if (
    value === 'id' ||
    value === 'ind' ||
    value.startsWith('id-') ||
    value === 'indonesia' ||
    value === 'indonesian' ||
    value === 'bahasa indonesia'
  ) {
    return 'id';
  }

  if (
    value === 'zh-hans' ||
    value === 'zh' ||
    value === 'zho' ||
    value === 'chi' ||
    value === 'cn' ||
    value === 'zh-cn' ||
    value === 'zh-sg' ||
    value === 'chinese' ||
    value === 'simplified chinese' ||
    value === '简体中文' ||
    value.startsWith('zh-hans-')
  ) {
    return 'zh-hans';
  }

  if (value === 'en' || value === 'eng' || value.startsWith('en-') || value === 'english') {
    return 'en';
  }

  return DEFAULT_LOCALE;
}

export function groupLabelKey(group: RouteGroup): MessageKey {
  return GROUP_LABEL_KEYS[group];
}

/**
 * Translate a catalog key in the given locale, falling back to English and then
 * to `fallback` (or the key itself) so missing keys never render empty strings.
 */
export function t(locale: string | null | undefined, key: string, fallback?: string): string {
  const normalized = normalizeLocale(locale);
  const catalog = CATALOGS[normalized] as Record<string, string>;
  if (key in catalog) return catalog[key];
  const english = en as Record<string, string>;
  if (key in english) return english[key];
  return fallback ?? key;
}

export { en, id, zhHans };
