import { describe, expect, it } from 'vitest';
import { ROUTE_GROUP_ORDER, ROUTES } from '$lib/routes';
import {
  CATALOGS,
  SUPPORTED_LOCALES,
  en,
  groupLabelKey,
  id,
  normalizeLocale,
  t,
  zhHans,
} from './index';

describe('i18n catalogs', () => {
  it('maintains 100% key parity across en, id, and zh-hans with non-empty translations', () => {
    const enKeys = Object.keys(en).sort();
    const idKeys = Object.keys(id).sort();
    const zhKeys = Object.keys(zhHans).sort();

    expect(idKeys).toEqual(enKeys);
    expect(zhKeys).toEqual(enKeys);

    for (const locale of SUPPORTED_LOCALES) {
      const catalog = CATALOGS[locale] as Record<string, string>;
      for (const key of enKeys) {
        expect(typeof catalog[key], `${locale}.${key}`).toBe('string');
        expect(catalog[key]?.trim().length, `${locale}.${key} non-empty`).toBeGreaterThan(0);
      }
    }
  });

  it('covers every labelKey and group in ROUTES across all supported locales', () => {
    const enRecord = en as Record<string, string>;
    const idRecord = id as Record<string, string>;
    const zhRecord = zhHans as Record<string, string>;

    for (const route of ROUTES) {
      expect(enRecord[route.labelKey], `en missing ${route.labelKey}`).toBeTruthy();
      expect(idRecord[route.labelKey], `id missing ${route.labelKey}`).toBeTruthy();
      expect(zhRecord[route.labelKey], `zh-hans missing ${route.labelKey}`).toBeTruthy();

      const groupKey = groupLabelKey(route.group);
      expect(enRecord[groupKey], `en missing ${groupKey}`).toBeTruthy();
      expect(idRecord[groupKey], `id missing ${groupKey}`).toBeTruthy();
      expect(zhRecord[groupKey], `zh-hans missing ${groupKey}`).toBeTruthy();
    }

    for (const group of ROUTE_GROUP_ORDER) {
      const groupKey = groupLabelKey(group);
      expect(enRecord[groupKey]).toBe(group);
      expect(idRecord[groupKey]).toBeTruthy();
      expect(zhRecord[groupKey]).toBeTruthy();
    }
  });
});

describe('normalizeLocale', () => {
  it('maps backend Player.language codes and aliases cleanly', () => {
    expect(normalizeLocale('en')).toBe('en');
    expect(normalizeLocale('eng')).toBe('en');
    expect(normalizeLocale('en-gb')).toBe('en');
    expect(normalizeLocale('EN_US')).toBe('en');

    expect(normalizeLocale('id')).toBe('id');
    expect(normalizeLocale('ind')).toBe('id');
    expect(normalizeLocale('id-ID')).toBe('id');
    expect(normalizeLocale('Indonesia')).toBe('id');

    expect(normalizeLocale('zh-hans')).toBe('zh-hans');
    expect(normalizeLocale('zh')).toBe('zh-hans');
    expect(normalizeLocale('zho')).toBe('zh-hans');
    expect(normalizeLocale('zh-CN')).toBe('zh-hans');
    expect(normalizeLocale('zh_CN')).toBe('zh-hans');
  });

  it('falls back to en for missing or unrecognized values', () => {
    expect(normalizeLocale(null)).toBe('en');
    expect(normalizeLocale(undefined)).toBe('en');
    expect(normalizeLocale('')).toBe('en');
    expect(normalizeLocale('fr')).toBe('en');
  });
});

describe('t', () => {
  it('translates keys across supported locales and normalizes backend aliases', () => {
    expect(t('en', 'nav.bank')).toBe('Bank');
    expect(t('id', 'nav.deliveries')).toBe('Pengiriman');
    expect(t('ind', 'nav.deliveries')).toBe('Pengiriman');
    expect(t('zh-hans', 'nav.bank')).toBe('银行');
    expect(t('zho', 'nav.group.garage')).toBe('车库');
    expect(t('eng', 'shell.skipToContent')).toBe('Skip to content');
  });

  it('falls back to fallback parameter or key for unknown keys', () => {
    expect(t('id', 'nonexistent.key', 'Fallback label')).toBe('Fallback label');
    expect(t('zh-hans', 'nonexistent.key')).toBe('nonexistent.key');
  });
});
