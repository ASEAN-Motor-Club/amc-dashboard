export const THEME_COOKIE = 'amc-theme';

export const CONCRETE_THEME_IDS = ['ledger', 'tarmac', 'vista', 'win98', 'wangan', 'teak'] as const;

export type ConcreteThemeId = (typeof CONCRETE_THEME_IDS)[number];
export type ThemeId = 'system' | ConcreteThemeId;

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  polarity: 'auto' | 'light' | 'dark';
  fontLabel: string;
  themeColor: string;
  swatches: readonly [string, string, string];
}

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: 'system',
    name: 'Match Device',
    subtitle: 'Daylight Ledger in light mode, Tarmac in dark mode',
    polarity: 'auto',
    fontLabel: 'Adapts automatically',
    themeColor: '#F6F4EF',
    swatches: ['#F6F4EF', '#141413', '#C83E2B'],
  },
  {
    id: 'ledger',
    name: 'Daylight Ledger',
    subtitle: 'Warm paper broadsheet with racing vermilion rules',
    polarity: 'light',
    fontLabel: 'Newsreader + IBM Plex Sans & Mono',
    themeColor: '#F6F4EF',
    swatches: ['#F6F4EF', '#ECE8DF', '#C83E2B'],
  },
  {
    id: 'tarmac',
    name: 'Tarmac',
    subtitle: 'Matte night asphalt with sodium amber accents',
    polarity: 'dark',
    fontLabel: 'Space Grotesk + DM Sans + JetBrains Mono',
    themeColor: '#141413',
    swatches: ['#141413', '#1C1B19', '#E59A2B'],
  },
  {
    id: 'vista',
    name: 'Frutiger Aero',
    subtitle: '2007 glass sheen, sky wash & cerulean highlights',
    polarity: 'light',
    fontLabel: 'Segoe UI / Plus Jakarta Sans + JetBrains Mono',
    themeColor: '#D6ECFC',
    swatches: ['#DCEEFB', '#FFFFFF', '#0078D4'],
  },
  {
    id: 'win98',
    name: 'Classic 98',
    subtitle: 'Precision silver workshop OS with 3D bevels',
    polarity: 'light',
    fontLabel: 'IBM Plex Sans / Tahoma + IBM Plex Mono',
    themeColor: '#D4D0C8',
    swatches: ['#D4D0C8', '#FFFFFF', '#000080'],
  },
  {
    id: 'wangan',
    name: 'Midnight Express',
    subtitle: '90s JDM instrument cluster in dark ink & crimson',
    polarity: 'dark',
    fontLabel: 'Chakra Petch + IBM Plex Sans + JetBrains Mono',
    themeColor: '#0C0E13',
    swatches: ['#0C0E13', '#141820', '#E5484D'],
  },
  {
    id: 'teak',
    name: 'Archipelago',
    subtitle: 'Deep tropical forest ink with antique brass',
    polarity: 'dark',
    fontLabel: 'Fraunces + DM Sans + IBM Plex Mono',
    themeColor: '#101714',
    swatches: ['#101714', '#18231E', '#D4A24C'],
  },
] as const;

const THEME_MAP: Record<ThemeId, ThemeDefinition> = Object.fromEntries(
  THEMES.map((theme) => [theme.id, theme]),
) as Record<ThemeId, ThemeDefinition>;

export function normalizeTheme(raw: unknown): ThemeId {
  if (typeof raw !== 'string') return 'system';
  const candidate = raw.trim().toLowerCase() as ThemeId;
  return candidate in THEME_MAP ? candidate : 'system';
}

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEME_MAP[id] ?? THEME_MAP.system;
}

export function themeColorFor(id: ThemeId): string {
  return getThemeDefinition(id).themeColor;
}

export function persistAndApplyTheme(id: ThemeId): void {
  if (typeof document === 'undefined') return;
  const normalized = normalizeTheme(id);
  document.cookie = `${THEME_COOKIE}=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
  document.documentElement.dataset.theme = normalized;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    let color = themeColorFor(normalized);
    if (
      normalized === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      color = themeColorFor('tarmac');
    }
    meta.setAttribute('content', color);
  }
}
