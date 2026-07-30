/** Krossvord joylashuv generatori — sof funksiya.
 *  Manba: so'z juftlari (en = javob, uz = izoh). So'zlar kesishish nuqtalari
 *  orqali klassik qoidalar bilan joylashtiriladi:
 *  - yangi so'z kamida 1 mavjud harf bilan kesishadi;
 *  - parallel so'zlar yonma-yon "yopishmaydi";
 *  - so'z boshi/oxiridan keyingi katak bo'sh bo'ladi. */
import type { WordPair } from './types';

export type CwDir = 'across' | 'down';

export interface CwWord {
  id: number;
  answer: string; // katta harflarda
  clue: string;
  row: number;
  col: number;
  dir: CwDir;
  number: number;
}

export interface CwLayout {
  rows: number;
  cols: number;
  words: CwWord[];
}

const MAX_WORDS = 10;
const MAX_SPAN = 20; // chegaralovchi qutti (kataklarda)

const key = (r: number, c: number) => `${r},${c}`;

interface Candidate {
  row: number;
  col: number;
  dir: CwDir;
  crossings: number;
}

export function generateCrossword(pairs: WordPair[]): CwLayout | null {
  // Faqat harfli, 3-12 belgi, takrorsiz so'zlar
  const seen = new Set<string>();
  const source = pairs
    .map((p) => ({ answer: p.en.trim().toUpperCase(), clue: p.uz.trim() }))
    .filter((w) => /^[A-Z]{3,12}$/.test(w.answer) && w.clue.length > 0)
    .filter((w) => (seen.has(w.answer) ? false : (seen.add(w.answer), true)))
    .slice(0, MAX_WORDS)
    .sort((a, b) => b.answer.length - a.answer.length);

  if (source.length < 3) return null;

  const grid = new Map<string, string>(); // "r,c" -> harf
  const placed: Array<Omit<CwWord, 'number'>> = [];

  const writeWord = (w: Omit<CwWord, 'number'>) => {
    for (let i = 0; i < w.answer.length; i++) {
      const r = w.dir === 'down' ? w.row + i : w.row;
      const c = w.dir === 'across' ? w.col + i : w.col;
      grid.set(key(r, c), w.answer[i] as string);
    }
    placed.push(w);
  };

  const bounds = () => {
    let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
    for (const k of grid.keys()) {
      const [r, c] = k.split(',').map(Number) as [number, number];
      minR = Math.min(minR, r); maxR = Math.max(maxR, r);
      minC = Math.min(minC, c); maxC = Math.max(maxC, c);
    }
    return { minR, maxR, minC, maxC };
  };

  /** Joylashuv qonuniymi? Kesishishlar sonini qaytaradi (yaroqsiz = -1). */
  const tryPlace = (answer: string, row: number, col: number, dir: CwDir): number => {
    let crossings = 0;
    const dr = dir === 'down' ? 1 : 0;
    const dc = dir === 'across' ? 1 : 0;

    // So'z boshidan oldingi va oxiridan keyingi katak bo'sh
    if (grid.has(key(row - dr, col - dc))) return -1;
    if (grid.has(key(row + dr * answer.length, col + dc * answer.length))) return -1;

    for (let i = 0; i < answer.length; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = grid.get(key(r, c));
      if (existing !== undefined) {
        if (existing !== answer[i]) return -1;
        crossings++;
      } else {
        // Bo'sh katak: perpendikulyar qo'shnilar bo'sh bo'lishi shart
        if (dir === 'across' && (grid.has(key(r - 1, c)) || grid.has(key(r + 1, c)))) return -1;
        if (dir === 'down' && (grid.has(key(r, c - 1)) || grid.has(key(r, c + 1)))) return -1;
      }
    }
    if (crossings === 0) return -1;

    // Chegaralovchi qutti nazorati
    const b = bounds();
    const endR = row + dr * (answer.length - 1);
    const endC = col + dc * (answer.length - 1);
    const minR = Math.min(b.minR, row), maxR = Math.max(b.maxR, endR);
    const minC = Math.min(b.minC, col), maxC = Math.max(b.maxC, endC);
    if (maxR - minR + 1 > MAX_SPAN || maxC - minC + 1 > MAX_SPAN) return -1;

    return crossings;
  };

  // Birinchi (eng uzun) so'z markazda ko'ndalang
  const first = source[0]!;
  writeWord({ id: 0, answer: first.answer, clue: first.clue, row: 0, col: 0, dir: 'across' });

  // Qolganlari — 2 o'tishda (birinchi o'tishda sig'maganlari keyin yana uriniladi)
  let queue = source.slice(1).map((w, i) => ({ ...w, id: i + 1 }));
  for (let pass = 0; pass < 2 && queue.length > 0; pass++) {
    const failed: typeof queue = [];
    for (const w of queue) {
      let best: Candidate | null = null;
      for (let i = 0; i < w.answer.length; i++) {
        for (const [k, letter] of grid) {
          if (letter !== w.answer[i]) continue;
          const [r, c] = k.split(',').map(Number) as [number, number];
          for (const dir of ['down', 'across'] as CwDir[]) {
            const row = dir === 'down' ? r - i : r;
            const col = dir === 'across' ? c - i : c;
            const crossings = tryPlace(w.answer, row, col, dir);
            if (crossings > (best?.crossings ?? 0)) best = { row, col, dir, crossings };
          }
        }
      }
      if (best) {
        writeWord({ id: w.id, answer: w.answer, clue: w.clue, row: best.row, col: best.col, dir: best.dir });
      } else {
        failed.push(w);
      }
    }
    queue = failed;
  }

  if (placed.length < 3) return null;

  // Normalizatsiya: (0,0) ga surish
  const b = bounds();
  const norm = placed.map((w) => ({ ...w, row: w.row - b.minR, col: w.col - b.minC }));

  // Raqamlash: boshlanish katagi bo'yicha (bir katakdan boshlangan ikki so'z bitta raqam)
  const startNum = new Map<string, number>();
  let n = 0;
  const sorted = [...norm].sort((a, b2) => a.row - b2.row || a.col - b2.col);
  for (const w of sorted) {
    const k = key(w.row, w.col);
    if (!startNum.has(k)) startNum.set(k, ++n);
  }

  return {
    rows: b.maxR - b.minR + 1,
    cols: b.maxC - b.minC + 1,
    words: norm
      .map((w) => ({ ...w, number: startNum.get(key(w.row, w.col))! }))
      .sort((a, b2) => a.number - b2.number),
  };
}

/** So'zning barcha katak kalitlari. */
export function wordCells(w: CwWord): string[] {
  const cells: string[] = [];
  for (let i = 0; i < w.answer.length; i++) {
    cells.push(key(w.dir === 'down' ? w.row + i : w.row, w.dir === 'across' ? w.col + i : w.col));
  }
  return cells;
}

export const cellKey = key;
