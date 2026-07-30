/** Gap quruvchi — so'z chiplarini to'g'ri tartibda joylashtiring.
 *  Har gap: birinchi urinishda = 1.0, xatodan keyin to'g'rilansa 0.5, o'tkazish 0. */
import { useMemo, useState } from 'react';
import { shuffle } from '../model/types';
import type { GameChildProps } from './GameShell';
import styles from './games.module.css';

interface Props extends GameChildProps {
  sentences: string[];
}

interface Chip {
  id: number;
  word: string;
}

export function SentenceBuilder({ sentences, onFinish }: Props) {
  const list = useMemo(() => shuffle(sentences).slice(0, 8), [sentences]);
  const [idx, setIdx] = useState(0);
  const [points, setPoints] = useState(0);
  const [hadMistake, setHadMistake] = useState(false);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [placed, setPlaced] = useState<Chip[]>([]);

  const words = useMemo(() => (list[idx] ?? '').trim().split(/\s+/), [list, idx]);
  const chips = useMemo<Chip[]>(
    () => shuffle(words.map((word, i) => ({ id: i, word }))),
    [words],
  );
  const placedIds = new Set(placed.map((c) => c.id));

  const advance = (earned: number) => {
    const np = points + earned;
    setPoints(np);
    setPlaced([]);
    setHadMistake(false);
    if (idx + 1 >= list.length) {
      setTimeout(() => onFinish(Math.round((np / list.length) * 100)), earned > 0 ? 600 : 200);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const put = (chip: Chip) => {
    const np = [...placed, chip];
    setPlaced(np);
    if (np.length === words.length) {
      const ok = np.every((c, i) => c.word === words[i]);
      if (ok) {
        advance(hadMistake ? 0.5 : 1);
      } else {
        setHadMistake(true);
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
        <span className={styles.hudChip}>🧱 Gap quruvchi</span>
        <div className={styles.hudProgress}>
          <span style={{ width: `${(idx / list.length) * 100}%` }} />
        </div>
        <span className={styles.hudChip}>
          {idx + 1}/{list.length}
        </span>
      </div>
      <div className={styles.playArea}>
        <p className={styles.hintText}>So'zlarni bosib, gapni to'g'ri tartibda yig'ing:</p>
        <div className={`${styles.sentenceLine} ${wrongFlash ? 'animate-shake' : ''}`}>
          {placed.map((c, i) => (
            <button
              key={c.id}
              className={`${styles.tile} ${styles.tileSelected}`}
              onClick={() => {
                if (i === placed.length - 1) setPlaced(placed.slice(0, -1));
              }}
            >
              {c.word}
            </button>
          ))}
        </div>
        <div className={styles.letterPool}>
          {chips.map((chip) => (
            <button
              key={chip.id}
              className={`${styles.tile} ${placedIds.has(chip.id) ? styles.tileDone : ''}`}
              onClick={() => put(chip)}
            >
              {chip.word}
            </button>
          ))}
        </div>
        <div style={{ textAlign: 'center', marginTop: 'var(--space-5)' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => advance(0)}>
            O'tkazib yuborish →
          </button>
        </div>
      </div>
    </>
  );
}
