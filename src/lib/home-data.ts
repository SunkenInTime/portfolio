/** Build-time helpers for the home page. Only imported from .astro front matter. */
import fs from 'node:fs';
import path from 'node:path';

/**
 * The small copy of a cover that `node dev/thumbs.mjs` makes, or the original when there is none.
 * 'tile' is 1280 px wide, 'row' is 640 px.
 */
export function cover(image: string | undefined, size: 'tile' | 'row'): string | undefined {
  if (!image) return undefined;
  const name = path.basename(image).replace(/\.[^.]+$/, '');
  const small = `/images/home/${name}${size === 'row' ? '-s' : ''}.webp`;
  return fs.existsSync(path.join(process.cwd(), 'public', small)) ? small : image;
}

/** "Sep 2026" */
export function monthYear(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/**
 * Marks an object as the same thing on two pages, so the browser carries it across when you go from one to the
 * other (see "page to page" in swiss.css): an article's cover, a project's tile. A name must be unique on its page.
 */
export const carry = (kind: 'cover' | 'tile', id: string) => `view-transition-name: ${kind}-${id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

/** 260 stays "260"; 4401 becomes "4.4k"; 1250000 becomes "1.3m". */
export function compact(n: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n).toLowerCase();
}

/** The colours articles take turns through when they do not name one (see articleColor). */
export const ROW_COLORS = ['red', 'indigo', 'orange', 'teal', 'yellow', 'green', 'purple', 'pink', 'blue'] as const;

type Dated = { id: string; data: { date: Date; color?: (typeof ROW_COLORS)[number] } };
/** An article's accent: the one it names, or its turn through the colours counting from the oldest, so it never changes when a newer one is published. */
export function articleColor(entry: Dated, all: Dated[]): (typeof ROW_COLORS)[number] {
  if (entry.data.color) return entry.data.color;
  const oldestFirst = [...all].sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf());
  return ROW_COLORS[Math.max(0, oldestFirst.findIndex((e) => e.id === entry.id)) % ROW_COLORS.length];
}
