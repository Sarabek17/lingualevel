/** Xotira kartalari — yopiq kartalarni ochib en↔uz juftlarini toping.
 *  Ball urinishlar samaradorligiga bog'liq (ideal: juftlar soni). */
import { useMemo, useState } from 'react';
import type { WordPair } from '../model/types';
import { shuffle } from '../model/types';
import type { GameChildProps } from './GameShell';
import styles from './games.module.css';

interface Card {
  id: number;
  text: string;
  pairKey: string; // en so'z — juftlik kaliti
}

interface Props extends GameChildProps {
  pairs: WordPair[];
}

export function FlipMemory({ pairs, onFinish }: Props) {
  // Ko'p juftlik bo'lsa 8 tagacha cheklaymiz — grid boshqarilishi oson bo'lsin
  const used = useMemo(() => pairs.slice(0, 8), [pairs]);
  const cards = useMemo<Card[]>(
    () =>
      shuffle(
        used.flatMap((p, i) => [
          { id: i * 2, text: p.en, pairKey: p.en },
          { id: i * 2 + 1, text: p.uz, pairKey: p.en },
        ]),
      ),
    [used],
  );

  const [open, setOpen] = useState<number[]>([]); // hozir ochiq 1-2 karta id
  const [found, setFound] = useState<Set<string>>(new Set()); // topilgan pairKey
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);

  const total = used.length;

  const flip = (card: Card) => {
    if (lock || open.includes(card.id) || found.has(card.pairKey)) return;
    const next = [...open, card.id];
    setOpen(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const a = cards.find((c) => c.id === next[0])!;
      const b = cards.find((c) => c.id === next[1])!;
      if (a.pairKey === b.pairKey) {
        const nf = new Set(found).add(a.pairKey);
        setTimeout(() => {
          setFound(nf);
          setOpen([]);
          if (nf.size === total) {
            // Ideal = total urinish; 2× dan ko'pi past ball
            const efficiency = Math.min(1, total / Math.max(moves + 1, total));
            const score = Math.round(50 + efficiency * 50);
            setTimeout(() => onFinish(score), 600);
          }
        }, 350);
      } else {
        setLock(true);
        setTimeout(() => {
          setOpen([]);
          setLock(false);
        }, 750);
      }
    }
  };

  return (
    <>
      <div className={styles.hud}>
        <span className={styles.hudChip}>🃏 Xotira</span>
        <div className={styles.hudProgress}>
          <span style={{ width: `${(found.size / total) * 100}%` }} />
        </div>
        <span className={styles.hudChip}>
          {found.size}/{total} juft
        </span>
        <span className={styles.hudChip}>🎯 {moves} urinish</span>
      </div>
      <div className={styles.playArea}>
        <div className={styles.memGrid}>
          {cards.map((card) => {
            const isOpen = open.includes(card.id) || found.has(card.pairKey);
            return (
              <div
                key={card.id}
                className={[
                  styles.memCard,
                  isOpen ? styles.memFlipped : '',
                  found.has(card.pairKey) ? styles.memMatched : '',
                ].join(' ')}
                onClick={() => flip(card)}
                role="button"
                aria-label={isOpen ? card.text : 'Yopiq karta'}
              >
                <div className={styles.memInner}>
                  <div className={`${styles.memFace} ${styles.memBack}`}>?</div>
                  <div className={`${styles.memFace} ${styles.memFront}`}>{card.text}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
