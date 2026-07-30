/** Krossvord — javob inglizcha so'z, izoh tarjima. Katakni bosib klaviaturada
 *  yozasiz; so'z to'g'ri to'lsa yashil qulflanadi. 3 ta harf-yordam bor. */
import { useMemo, useRef, useState } from 'react';
import type { WordPair } from '../model/types';
import { cellKey, generateCrossword, wordCells, type CwWord } from '../model/crossword';
import type { GameChildProps } from './GameShell';
import styles from './games.module.css';

interface Props extends GameChildProps {
  pairs: WordPair[];
}

interface CellInfo {
  letter: string;
  wordIds: number[];
  number?: number;
}

export function Crossword({ pairs, onFinish }: Props) {
  const layout = useMemo(() => generateCrossword(pairs), [pairs]);

  const [entries, setEntries] = useState<Record<string, string>>({});
  const [solved, setSolved] = useState<Set<number>>(new Set());
  const [activeId, setActiveId] = useState<number>(layout?.words[0]?.id ?? 0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [wrongId, setWrongId] = useState<number | null>(null);
  const [hints, setHints] = useState(3);
  const inputRef = useRef<HTMLInputElement>(null);

  // Katak xaritasi: kalit -> harf/so'zlar/raqam
  const cells = useMemo(() => {
    const map = new Map<string, CellInfo>();
    if (!layout) return map;
    for (const w of layout.words) {
      wordCells(w).forEach((k, i) => {
        const info = map.get(k) ?? { letter: w.answer[i] as string, wordIds: [] };
        info.wordIds.push(w.id);
        map.set(k, info);
      });
      const startKey = cellKey(w.row, w.col);
      const start = map.get(startKey)!;
      if (start.number === undefined || w.number < start.number) start.number = w.number;
    }
    return map;
  }, [layout]);

  if (!layout) {
    return (
      <div className={styles.playArea}>
        <p className="muted text-center">
          Krossvord uchun mos so'zlar yetarli emas (kamida 3 ta faqat-harfli inglizcha so'z kerak).
        </p>
      </div>
    );
  }

  const wordById = new Map(layout.words.map((w) => [w.id, w]));
  const activeWord = wordById.get(activeId) ?? layout.words[0]!;
  const activeCells = wordCells(activeWord);
  const effCursor = cursor && activeCells.includes(cursor) ? cursor : activeCells[0]!;
  const total = layout.words.length;

  const focusKeyboard = () => inputRef.current?.focus();

  const selectWord = (w: CwWord, atCell?: string) => {
    setActiveId(w.id);
    const wc = wordCells(w);
    const firstEmpty = wc.find((k) => !entries[k]);
    setCursor(atCell && wc.includes(atCell) ? atCell : firstEmpty ?? wc[0]!);
    focusKeyboard();
  };

  const clickCell = (k: string) => {
    const info = cells.get(k);
    if (!info) return;
    if (info.wordIds.includes(activeId) && info.wordIds.length > 1 && k === effCursor) {
      // Kesishgan katakni qayta bossangiz — ikkinchi so'zga o'tadi
      const other = info.wordIds.find((id) => id !== activeId)!;
      selectWord(wordById.get(other)!, k);
      return;
    }
    const id = info.wordIds.includes(activeId) ? activeId : info.wordIds[0]!;
    setActiveId(id);
    setCursor(k);
    focusKeyboard();
  };

  /** Faol so'z to'liq va to'g'ri bo'lsa qulflaydi; keyingisiga o'tadi. */
  const checkWord = (nextEntries: Record<string, string>, w: CwWord) => {
    const wc = wordCells(w);
    const filled = wc.every((k) => nextEntries[k]);
    if (!filled) return;
    const correct = wc.every((k, i) => nextEntries[k] === w.answer[i]);
    if (correct) {
      const ns = new Set(solved).add(w.id);
      setSolved(ns);
      if (ns.size === total) {
        setTimeout(() => onFinish(100), 900);
        return;
      }
      const next = layout.words.find((x) => !ns.has(x.id));
      if (next) setTimeout(() => selectWord(next), 350);
    } else {
      setWrongId(w.id);
      setTimeout(() => setWrongId(null), 550);
    }
  };

  const typeLetter = (ch: string) => {
    if (solved.has(activeId)) return;
    const next = { ...entries, [effCursor]: ch.toUpperCase() };
    setEntries(next);
    // Keyingi bo'sh katakka o'tish (faol so'z ichida)
    const idx = activeCells.indexOf(effCursor);
    const after = activeCells.slice(idx + 1).find((k) => !next[k]) ?? activeCells[idx + 1];
    if (after) setCursor(after);
    checkWord(next, activeWord);
  };

  const backspace = () => {
    if (solved.has(activeId)) return;
    const next = { ...entries };
    if (next[effCursor]) {
      delete next[effCursor];
      setEntries(next);
      return;
    }
    const idx = activeCells.indexOf(effCursor);
    if (idx > 0) {
      const prev = activeCells[idx - 1]!;
      delete next[prev];
      setEntries(next);
      setCursor(prev);
    }
  };

  const useHint = () => {
    if (hints <= 0 || solved.has(activeId)) return;
    const idx = activeCells.indexOf(effCursor);
    const next = { ...entries, [effCursor]: activeWord.answer[idx] as string };
    setHints((h) => h - 1);
    setEntries(next);
    const after = activeCells.slice(idx + 1).find((k) => !next[k]);
    if (after) setCursor(after);
    checkWord(next, activeWord);
  };

  const finishEarly = () => onFinish(Math.round((solved.size / total) * 100));

  const across = layout.words.filter((w) => w.dir === 'across');
  const down = layout.words.filter((w) => w.dir === 'down');

  return (
    <>
      <div className={styles.hud}>
        <span className={styles.hudChip}>🧩 Krossvord</span>
        <div className={styles.hudProgress}>
          <span style={{ width: `${(solved.size / total) * 100}%` }} />
        </div>
        <span className={styles.hudChip}>
          {solved.size}/{total}
        </span>
        <button className={styles.hudChip} onClick={useHint} disabled={hints <= 0} style={{ border: 'none', cursor: hints > 0 ? 'pointer' : 'not-allowed' }}>
          💡 {hints}
        </button>
      </div>
      <div className={styles.playArea}>
        {/* Klaviatura ushlagichi (ko'rinmas) */}
        <input
          ref={inputRef}
          className={styles.cwHiddenInput}
          value=""
          onChange={() => undefined}
          onKeyDown={(e) => {
            if (/^[a-zA-Z]$/.test(e.key)) {
              e.preventDefault();
              typeLetter(e.key);
            } else if (e.key === 'Backspace') {
              e.preventDefault();
              backspace();
            }
          }}
          aria-label="Krossvord kiritish"
        />
        <div className={styles.cwWrap}>
          <div
            className={styles.cwGrid}
            style={{ gridTemplateColumns: `repeat(${layout.cols}, var(--cw-cell))` }}
            onClick={focusKeyboard}
          >
            {Array.from({ length: layout.rows }, (_, r) =>
              Array.from({ length: layout.cols }, (_, c) => {
                const k = cellKey(r, c);
                const info = cells.get(k);
                if (!info) return <div key={k} className={styles.cwBlank} />;
                const inActive = activeCells.includes(k);
                const locked = info.wordIds.some((id) => solved.has(id));
                const isWrong = wrongId !== null && info.wordIds.includes(wrongId);
                return (
                  <div
                    key={k}
                    className={[
                      styles.cwCell,
                      inActive ? styles.cwCellActive : '',
                      k === effCursor && inActive ? styles.cwCellCursor : '',
                      locked ? styles.cwCellSolved : '',
                      isWrong && !locked ? 'animate-shake' : '',
                    ].join(' ')}
                    onClick={() => clickCell(k)}
                  >
                    {info.number !== undefined && <span className={styles.cwNum}>{info.number}</span>}
                    {locked ? info.letter : entries[k] ?? ''}
                  </div>
                );
              }),
            )}
          </div>

          <div className={styles.cwClues}>
            {[{ title: '→ Ko\'ndalang', list: across }, { title: '↓ Bo\'ylama', list: down }].map(
              (group) =>
                group.list.length > 0 && (
                  <div key={group.title}>
                    <div className={styles.cwClueHead}>{group.title}</div>
                    {group.list.map((w) => (
                      <button
                        type="button"
                        key={w.id}
                        className={[
                          styles.cwClue,
                          w.id === activeId ? styles.cwClueActive : '',
                          solved.has(w.id) ? styles.cwClueSolved : '',
                        ].join(' ')}
                        onClick={() => selectWord(w)}
                      >
                        <b>{w.number}.</b> {w.clue}
                        <span className="faint"> ({w.answer.length})</span>
                      </button>
                    ))}
                  </div>
                ),
            )}
            <button className="btn btn-ghost btn-sm" onClick={finishEarly} style={{ marginTop: 8 }}>
              Yakunlash
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
