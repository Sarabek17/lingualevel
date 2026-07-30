/** Harflar chalkashligi — aralash harflardan so'z yig'ing (tarjima = maslahat).
 *  Har so'z: to'g'ri = 1 ball, o'chirish/xato bepul, "o'tkazish" = 0. */
import { useMemo, useState } from 'react';
import type { WordPair } from '../model/types';
import { shuffle } from '../model/types';
import type { GameChildProps } from './GameShell';
import styles from './games.module.css';

interface Props extends GameChildProps {
  pairs: WordPair[];
}

interface PoolLetter {
  id: number;
  ch: string;
}

export function WordScramble({ pairs, onFinish }: Props) {
  const words = useMemo(
    () => shuffle(pairs.filter((p) => p.en.replace(/\s/g, '').length >= 2)).slice(0, 10),
    [pairs],
  );
  const [idx, setIdx] = useState(0);
  const [solved, setSolved] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [placed, setPlaced] = useState<PoolLetter[]>([]);

  // Himoya: juda qisqa so'zlar filtrlanib bo'sh qolsa ham crash bo'lmasin
  const current = words[idx] ?? { en: 'hello', uz: 'salom' };
  const target = current.en.toLowerCase().replace(/\s+/g, '');
  const pool = useMemo<PoolLetter[]>(
    () => shuffle(target.split('').map((ch, i) => ({ id: i, ch }))),
    [target],
  );

  const placedIds = new Set(placed.map((p) => p.id));

  const next = (didSolve: boolean) => {
    const ns = didSolve ? solved + 1 : solved;
    setSolved(ns);
    setPlaced([]);
    if (idx + 1 >= words.length) {
      setTimeout(() => onFinish(Math.round((ns / words.length) * 100)), didSolve ? 600 : 200);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const put = (letter: PoolLetter) => {
    const np = [...placed, letter];
    setPlaced(np);
    if (np.length === target.length) {
      const guess = np.map((l) => l.ch).join('');
      if (guess === target) {
        next(true);
      } else {
        setWrongFlash(true);
        setTimeout(() => {
          setWrongFlash(false);
          setPlaced([]);
        }, 550);
      }
    }
  };

  return (
    <>
      <div className={styles.hud}>
        <span className={styles.hudChip}>🔤 Harflar</span>
        <div className={styles.hudProgress}>
          <span style={{ width: `${(idx / words.length) * 100}%` }} />
        </div>
        <span className={styles.hudChip}>
          {idx + 1}/{words.length}
        </span>
        <span className={styles.hudChip}>✅ {solved}</span>
      </div>
      <div className={styles.playArea}>
        <p className={styles.hintText}>
          Maslahat: <b>{current.uz}</b>
        </p>
        <div className={`${styles.scrambleWord} ${wrongFlash ? 'animate-shake' : ''}`}>
          {target.split('').map((_, i) => (
            <span
              key={i}
              className={`${styles.letterSlot} ${placed[i] ? styles.letterSlotFilled : ''}`}
              onClick={() => {
                // Oxirgi qo'yilgan harfni qaytarish
                if (i === placed.length - 1) setPlaced(placed.slice(0, -1));
              }}
            >
              {placed[i]?.ch ?? ''}
            </span>
          ))}
        </div>
        <div className={styles.letterPool}>
          {pool.map((letter) => (
            <button
              key={letter.id}
              className={`${styles.letterTile} ${placedIds.has(letter.id) ? styles.letterUsed : ''}`}
              onClick={() => put(letter)}
            >
              {letter.ch}
            </button>
          ))}
        </div>
        <div style={{ textAlign: 'center', marginTop: 'var(--space-5)' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => next(false)}>
            O'tkazib yuborish →
          </button>
        </div>
      </div>
    </>
  );
}
