import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = join(import.meta.dirname, '..');

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === 'node_modules' || entry === '.svelte-kit') continue;
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

const SVELTE_FILES = walkFiles(SRC_ROOT, ['.svelte']);
const CSS_FILES = walkFiles(SRC_ROOT, ['.css']);

const HARDCODED_PALETTE_RE =
  /\b(?:bg|text|border|ring|from|to|accent)-(?:slate|sky|indigo|emerald|amber|rose|cyan|violet)-[0-9]+/;
const ROUNDED_CARD_RE = /\brounded-(?:lg|xl|2xl)\b/;
const UPPERCASE_TAILWIND_RE = /\buppercase\b/;
const CSS_UPPERCASE_RE = /text-transform\s*:\s*uppercase/i;

describe('anti-AI design system invariants', () => {
  it('uses zero uppercase classes or CSS text-transform: uppercase', () => {
    const violations: string[] = [];
    for (const file of SVELTE_FILES) {
      const content = readFileSync(file, 'utf8');
      if (UPPERCASE_TAILWIND_RE.test(content) || CSS_UPPERCASE_RE.test(content)) {
        violations.push(relative(SRC_ROOT, file));
      }
    }
    for (const file of CSS_FILES) {
      const stripped = stripCssComments(readFileSync(file, 'utf8'));
      if (CSS_UPPERCASE_RE.test(stripped)) {
        violations.push(relative(SRC_ROOT, file));
      }
    }
    expect(violations).toEqual([]);
  });

  it('uses zero rounded-lg/xl/2xl container cards in Svelte components', () => {
    const violations: string[] = [];
    for (const file of SVELTE_FILES) {
      const content = readFileSync(file, 'utf8');
      if (ROUNDED_CARD_RE.test(content)) {
        violations.push(relative(SRC_ROOT, file));
      }
    }
    expect(violations).toEqual([]);
  });

  it('uses semantic theme tokens instead of hardcoded Tailwind palette classes', () => {
    const violations: string[] = [];
    for (const file of SVELTE_FILES) {
      const content = readFileSync(file, 'utf8');
      if (HARDCODED_PALETTE_RE.test(content)) {
        violations.push(relative(SRC_ROOT, file));
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps .card unrounded without 4-sided borders in app.css', () => {
    const css = stripCssComments(readFileSync(join(SRC_ROOT, 'app.css'), 'utf8'));
    const cardMatch = css.match(/\.card\s*\{([^}]*)\}/);
    expect(cardMatch?.[1]).toContain('border-radius: 0');
  });
});
