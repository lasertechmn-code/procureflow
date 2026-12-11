import React, { useMemo, useState } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';

type Range = [number, number];

const tokenize = (query: string) => query.toLowerCase().trim().split(/\s+/).filter(Boolean);

// Optimal string alignment distance: Levenshtein plus adjacent transpositions.
function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => {
    const row = new Array<number>(b.length + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

const maxTypos = (len: number) => (len >= 8 ? 2 : len >= 4 ? 1 : 0);

// Indices of `token` chars inside `word`, in order and anchored at the first char.
function abbreviationHits(word: string, token: string): number[] | null {
  if (word[0] !== token[0]) return null;
  const hits: number[] = [];
  let w = 0;
  for (const ch of token) {
    while (w < word.length && word[w] !== ch) w++;
    if (w === word.length) return null;
    hits.push(w++);
  }
  return hits[hits.length - 1] - hits[0] < token.length * 3 ? hits : null;
}

function tokenRanges(lower: string, token: string): Range[] {
  const ranges: Range[] = [];
  for (let i = lower.indexOf(token); i !== -1; i = lower.indexOf(token, i + token.length)) {
    ranges.push([i, i + token.length]);
  }
  if (ranges.length || token.length < 3) return ranges;

  const typos = maxTypos(token.length);
  const wordRe = /[a-z0-9]+/g;
  for (let m = wordRe.exec(lower); m; m = wordRe.exec(lower)) {
    const word = m[0];
    const start = m.index;

    if (typos) {
      let best: Range | null = null;
      for (const len of [token.length, token.length - 1, token.length + 1]) {
        if (len < 1 || len > word.length) continue;
        if (editDistance(token, word.slice(0, len)) <= typos) { best = [start, start + len]; break; }
      }
      if (best) { ranges.push(best); continue; }
    }

    const hits = abbreviationHits(word, token);
    if (hits) hits.forEach(h => ranges.push([start + h, start + h + 1]));
  }
  return ranges;
}

function mergeRanges(ranges: Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([r[0], r[1]]);
  }
  return out;
}

/** True when every query token matches the text exactly, with a small typo, or as an abbreviation. */
export function fuzzyMatch(text: string, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const lower = text.toLowerCase();
  return tokens.every(t => tokenRanges(lower, t).length > 0);
}

export const Highlight: React.FC<{ text: string; term?: string; className?: string }> = ({ text, term, className }) => {
  const tokens = term ? tokenize(term) : [];
  if (!text || tokens.length === 0) return <>{text}</>;

  const ranges = mergeRanges(tokens.flatMap(t => tokenRanges(text.toLowerCase(), t)));
  if (ranges.length === 0) return <>{text}</>;

  const parts: React.ReactNode[] = [];
  let pos = 0;
  ranges.forEach(([s, e], i) => {
    if (s > pos) parts.push(<React.Fragment key={`t${i}`}>{text.slice(pos, s)}</React.Fragment>);
    parts.push(
      <mark key={`m${i}`} className={className || 'bg-yellow-400/30 text-inherit rounded-sm'}>
        {text.slice(s, e)}
      </mark>
    );
    pos = e;
  });
  if (pos < text.length) parts.push(<React.Fragment key="tail">{text.slice(pos)}</React.Fragment>);
  return <>{parts}</>;
};

export type SortDir = 'asc' | 'desc';
export interface SortState<K extends string> { key: K; dir: SortDir }

/** Click cycles a column: ascending, descending, then back to the original order. */
export function useSortable<T, K extends string>(rows: T[], accessors: Record<K, (row: T) => string | number>) {
  const [sort, setSort] = useState<SortState<K> | null>(null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const get = accessors[sort.key];
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      const cmp = typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' });
      return cmp * factor;
    });
  }, [rows, sort, accessors]);

  const toggleSort = (key: K) =>
    setSort(prev => (!prev || prev.key !== key ? { key, dir: 'asc' } : prev.dir === 'asc' ? { key, dir: 'desc' } : null));

  return { sorted, sort, toggleSort };
}

interface SortableThProps<K extends string> {
  label: React.ReactNode;
  sortKey: K;
  sort: SortState<K> | null;
  onSort: (key: K) => void;
  className?: string;
  align?: 'left' | 'right';
}

export function SortableTh<K extends string>({ label, sortKey, sort, onSort, className = '', align = 'left' }: SortableThProps<K>) {
  const active = sort?.key === sortKey;
  const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ChevronUp : ChevronDown;
  return (
    <th className={className} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 [text-transform:inherit] hover:text-white transition-colors ${active ? 'text-white' : ''} ${align === 'right' ? 'flex-row-reverse' : ''}`}
      >
        {label}
        <Icon size={12} className={active ? '' : 'opacity-40'} />
      </button>
    </th>
  );
}
