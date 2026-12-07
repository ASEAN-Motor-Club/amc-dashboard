import { describe, expect, it } from 'vitest';
import {
  CONCRETE_THEME_IDS,
  THEMES,
  getThemeDefinition,
  normalizeTheme,
  themeColorFor,
} from './themes';

describe('theme definitions and normalization', () => {
  it('exposes system plus 6 curated concrete themes including Frutiger Aero', () => {
    expect(CONCRETE_THEME_IDS).toEqual(['ledger', 'tarmac', 'vista', 'win98', 'wangan', 'teak']);
    expect(THEMES.map((t) => t.id)).toEqual(['system', ...CONCRETE_THEME_IDS]);
    for (const theme of THEMES) {
      expect(theme.swatches).toHaveLength(3);
      expect(theme.fontLabel.length).toBeGreaterThan(0);
    }
    expect(getThemeDefinition('vista').name).toBe('Frutiger Aero');
  });

  it('normalizes valid and unknown theme values safely', () => {
    expect(normalizeTheme('vista')).toBe('vista');
    expect(normalizeTheme('  WIN98 ')).toBe('win98');
    expect(normalizeTheme('unknown-theme')).toBe('system');
    expect(normalizeTheme(null)).toBe('system');
    expect(normalizeTheme(123)).toBe('system');
  });

  it('returns distinct theme-color metadata per theme', () => {
    expect(themeColorFor('ledger')).toBe('#F6F4EF');
    expect(themeColorFor('tarmac')).toBe('#141413');
    expect(themeColorFor('vista')).toBe('#D6ECFC');
    expect(themeColorFor('win98')).toBe('#D4D0C8');
  });
});
