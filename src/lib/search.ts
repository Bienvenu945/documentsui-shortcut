import { getExtension } from './fileGateway';
import type { FileCategory, FileNode, FilterCategory, SortDirection, SortField } from '../types/folda';

export type SizeFilter = 'any' | 'small' | 'medium' | 'large' | 'huge';
export type DateFilter = 'any' | 'today' | 'week' | 'month' | 'year';
export type SearchScope = 'current' | 'recursive';

export interface IndexedNode {
  node: FileNode;
  normName: string;
  normPath: string;
  ext: string;
}

export interface SearchFilters {
  query: string;
  category: FilterCategory;
  size: SizeFilter;
  date: DateFilter;
  extensions: string[];
  scope: SearchScope;
  sortField: SortField;
  sortDirection: SortDirection;
}

export interface FacetCounts {
  categories: Record<FilterCategory, number>;
  extensions: Array<{ ext: string; count: number }>;
  totalBytes: number;
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

const RECENT_SEARCHES_KEY = 'folda.recent-searches.v1';

const MB = 1024 * 1024;
const KB = 1024;
const GB = 1024 * MB;

/** Strip diacritics and lowercase so "resume" matches "résumé" instantly. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Build a lightweight search index once whenever a folder loads. */
export function buildSearchIndex(nodes: FileNode[]): IndexedNode[] {
  return nodes.map((node) => ({
    node,
    normName: normalizeText(node.name),
    normPath: normalizeText(node.path),
    ext: node.kind === 'file' ? getExtension(node.name) : '',
  }));
}

interface ParsedQuery {
  tokens: string[];
  exts: string[];
  types: FileCategory[];
  inPaths: string[];
  minBytes: number | null;
  maxBytes: number | null;
}

function parseByteLiteral(raw: string): number | null {
  const match = raw.trim().toLowerCase().match(/^(\d+(?:[.,]\d+)?)\s*(b|o|kb|ko|mb|mo|gb|go)?$/);
  if (!match) return null;
  const num = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(num)) return null;
  const unit = match[2] ?? 'b';
  if (unit === 'gb' || unit === 'go') return num * GB;
  if (unit === 'mb' || unit === 'mo') return num * MB;
  if (unit === 'kb' || unit === 'ko') return num * KB;
  return num;
}

const TYPE_ALIASES: Record<string, FileCategory> = {
  image: 'image',
  images: 'image',
  img: 'image',
  photo: 'image',
  photos: 'image',
  doc: 'document',
  docs: 'document',
  document: 'document',
  documents: 'document',
  pdf: 'document',
  media: 'media',
  audio: 'media',
  video: 'media',
  music: 'media',
  code: 'code',
  dev: 'code',
  archive: 'archive',
  archives: 'archive',
  zip: 'archive',
  other: 'other',
  autre: 'other',
  autres: 'other',
};

function parseQuery(rawQuery: string): ParsedQuery {
  const result: ParsedQuery = {
    tokens: [],
    exts: [],
    types: [],
    inPaths: [],
    minBytes: null,
    maxBytes: null,
  };

  const parts = rawQuery.trim().split(/\s+/).filter(Boolean);
  for (const part of parts) {
    const lower = normalizeText(part);

    if (lower.startsWith('ext:')) {
      const val = lower.slice(4).replace(/^\./, '');
      if (val) result.exts.push(val);
      continue;
    }
    if (lower.startsWith('type:')) {
      const mapped = TYPE_ALIASES[lower.slice(5)];
      if (mapped) result.types.push(mapped);
      continue;
    }
    if (lower.startsWith('in:')) {
      const val = lower.slice(3);
      if (val) result.inPaths.push(val);
      continue;
    }
    if (lower.startsWith('>')) {
      const bytes = parseByteLiteral(lower.slice(1));
      if (bytes !== null) {
        result.minBytes = bytes;
        continue;
      }
    }
    if (lower.startsWith('<')) {
      const bytes = parseByteLiteral(lower.slice(1));
      if (bytes !== null) {
        result.maxBytes = bytes;
        continue;
      }
    }

    result.tokens.push(lower);
  }

  return result;
}

function matchesSize(node: FileNode, size: SizeFilter): boolean {
  if (size === 'any') return true;
  if (node.kind === 'directory') return false;
  switch (size) {
    case 'small':
      return node.size < MB;
    case 'medium':
      return node.size >= MB && node.size < 10 * MB;
    case 'large':
      return node.size >= 10 * MB && node.size < 100 * MB;
    case 'huge':
      return node.size >= 100 * MB;
  }
}

function getDateCutoff(filter: DateFilter): number | null {
  if (filter === 'any') return null;
  const now = new Date();
  switch (filter) {
    case 'today':
      return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    case 'week':
      return Date.now() - 7 * 24 * 60 * 60 * 1000;
    case 'month':
      return Date.now() - 30 * 24 * 60 * 60 * 1000;
    case 'year':
      return new Date(now.getFullYear(), 0, 1).getTime();
  }
}

function scoreMatch(item: IndexedNode, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  let score = 0;
  for (const token of tokens) {
    const nameIdx = item.normName.indexOf(token);
    if (nameIdx === 0) score += 100;
    else if (nameIdx > 0) score += 60;
    else if (item.normPath.includes(token)) score += 25;
    else return -1;
  }
  return score;
}

function matchesBaseCriteria(
  item: IndexedNode,
  parsed: ParsedQuery,
  size: SizeFilter,
  dateCutoff: number | null,
  extensions: string[],
  ignoreCategory: boolean,
  category: FilterCategory
): { ok: boolean; score: number } {
  const { node } = item;

  if (!ignoreCategory && category !== 'all') {
    if (node.kind === 'directory' || node.category !== category) return { ok: false, score: -1 };
  }

  if (parsed.types.length > 0) {
    if (node.kind === 'directory' || !parsed.types.includes(node.category)) {
      return { ok: false, score: -1 };
    }
  }

  if (parsed.exts.length > 0) {
    if (node.kind === 'directory' || !parsed.exts.includes(item.ext)) {
      return { ok: false, score: -1 };
    }
  }

  if (extensions.length > 0) {
    if (node.kind === 'directory' || !extensions.includes(item.ext)) {
      return { ok: false, score: -1 };
    }
  }

  if (parsed.inPaths.length > 0) {
    if (!parsed.inPaths.every((p) => item.normPath.includes(p))) {
      return { ok: false, score: -1 };
    }
  }

  if (parsed.minBytes !== null && (node.kind === 'directory' || node.size < parsed.minBytes)) {
    return { ok: false, score: -1 };
  }
  if (parsed.maxBytes !== null && (node.kind === 'directory' || node.size > parsed.maxBytes)) {
    return { ok: false, score: -1 };
  }

  if (!matchesSize(node, size)) return { ok: false, score: -1 };

  if (dateCutoff !== null) {
    if (node.kind === 'directory' || node.lastModified < dateCutoff) {
      return { ok: false, score: -1 };
    }
  }

  const score = scoreMatch(item, parsed.tokens);
  if (score < 0) return { ok: false, score: -1 };

  return { ok: true, score };
}

export function runIndexedSearch(
  index: IndexedNode[],
  currentPath: string,
  filters: SearchFilters,
  locale: string
): { results: FileNode[]; facets: FacetCounts } {
  const parsed = parseQuery(filters.query);
  const dateCutoff = getDateCutoff(filters.date);
  const hasQuery = filters.query.trim().length > 0;
  const hasExtraFilter =
    filters.category !== 'all' ||
    filters.size !== 'any' ||
    filters.date !== 'any' ||
    filters.extensions.length > 0;

  const useRecursive = filters.scope === 'recursive' || hasQuery || hasExtraFilter;
  const prefix = currentPath ? `${currentPath}/` : '';

  const categories: Record<FilterCategory, number> = {
    all: 0,
    image: 0,
    document: 0,
    media: 0,
    code: 0,
    archive: 0,
    other: 0,
  };
  const extCounts = new Map<string, number>();
  const matched: Array<{ node: FileNode; score: number }> = [];
  let totalBytes = 0;

  for (const item of index) {
    if (useRecursive) {
      if (prefix && !item.node.path.startsWith(prefix)) continue;
    } else if (item.node.parentPath !== currentPath) {
      continue;
    }

    // Compute category facets ignoring only the active category filter
    const facetCheck = matchesBaseCriteria(
      item,
      parsed,
      filters.size,
      dateCutoff,
      filters.extensions,
      true,
      filters.category
    );
    if (facetCheck.ok) {
      if (item.node.kind === 'file') {
        categories.all += 1;
        categories[item.node.category] += 1;
      }
    }

    // Full match including category filter
    const fullCheck =
      filters.category === 'all'
        ? facetCheck
        : matchesBaseCriteria(
            item,
            parsed,
            filters.size,
            dateCutoff,
            filters.extensions,
            false,
            filters.category
          );

    if (!fullCheck.ok) continue;

    matched.push({ node: item.node, score: fullCheck.score });
    if (item.node.kind === 'file') {
      totalBytes += item.node.size;
      if (item.ext) {
        extCounts.set(item.ext, (extCounts.get(item.ext) ?? 0) + 1);
      }
    }
  }

  const mult = filters.sortDirection === 'asc' ? 1 : -1;
  matched.sort((a, b) => {
    // When actively searching with text tokens, rank best filename matches first
    if (parsed.tokens.length > 0 && a.score !== b.score) {
      return b.score - a.score;
    }
    if (a.node.kind !== b.node.kind) {
      return a.node.kind === 'directory' ? -1 : 1;
    }
    switch (filters.sortField) {
      case 'size':
        return (a.node.size - b.node.size) * mult;
      case 'date':
        return (a.node.lastModified - b.node.lastModified) * mult;
      case 'type':
        return (
          a.node.category.localeCompare(b.node.category) * mult ||
          a.node.name.localeCompare(b.node.name, locale, { numeric: true, sensitivity: 'base' })
        );
      default:
        return (
          a.node.name.localeCompare(b.node.name, locale, { numeric: true, sensitivity: 'base' }) *
          mult
        );
    }
  });

  const extensions = Array.from(extCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([ext, count]) => ({ ext, count }));

  return {
    results: matched.map((m) => m.node),
    facets: { categories, extensions, totalBytes },
  };
}

/** Split a filename into plain & highlighted spans matching plain search tokens. */
export function getHighlightParts(text: string, rawQuery: string): HighlightPart[] {
  const { tokens } = parseQuery(rawQuery);
  if (tokens.length === 0) return [{ text, match: false }];

  const lower = normalizeText(text);
  const ranges: Array<[number, number]> = [];

  for (const token of tokens) {
    if (!token) continue;
    let start = 0;
    while (start < lower.length) {
      const idx = lower.indexOf(token, start);
      if (idx === -1) break;
      ranges.push([idx, idx + token.length]);
      start = idx + token.length;
    }
  }

  if (ranges.length === 0) return [{ text, match: false }];

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }

  // Handle safe slice mapping (lengths match when NFC/single codepoint accents align)
  const parts: HighlightPart[] = [];
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > text.length) break;
    const end = Math.min(e, text.length);
    if (s > cursor) parts.push({ text: text.slice(cursor, s), match: false });
    if (end > s) parts.push({ text: text.slice(s, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
  return parts;
}

export function loadRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(query: string): string[] {
  const trimmed = query.trim();
  const prev = loadRecentSearches();
  if (!trimmed) return prev;
  const next = [trimmed, ...prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function clearRecentSearches(): void {
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore errors
  }
}
