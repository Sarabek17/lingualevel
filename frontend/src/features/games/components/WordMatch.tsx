/** Juftini top — chapda inglizcha, o'ngda tarjima; to'g'ri juftni bosib bog'lang.
 *  Ball = to'g'ri tanlovlar / jami tanlovlar. */
import { useMemo, useState } from 'react';
import type { WordPair } from '../model/types';
import { shuffle } from '../model/types';
import type { GameChildProps } from './GameShell';
import styles from './games.module.css';

interface Props extends GameChildProps {
  pairs: WordPair[];
}

export function WordMatch({ pairs, onFinish }: Props) {
  const left = useMemo(() => shuffle(pairs.map((p) => p.en)), [pairs]);
  const right = useMemo(() => shuffle(pairs.map((p) => p.uz)), [pairs]);
  const answerMap = useMemo(() => new Map(pairs.map((p) => [p.en, p.uz])), [pairs]);

  const [selectedEn, setSelectedEn] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set()); // en so'zlar
  const [wrongPick, setWrongPick] = useState<string | null>(null); // uz — shake
  const [attempts, setAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);

  const total = pairs.length;

  const pickRight = (uz: string) => {
    if (!selectedEn) return;
    setAttempts((a) => a + 1);
    if (answerMap.get(selectedEn) === uz) {
      const next = new Set(matched).add(selectedEn);
      setMatched(next);
      setCorrect((c) => c + 1);
      setSelectedEn(null);
      if (next.size === total) {
        const score = Math.round(((correct + 1) / (attempts + 1)) * 100);
        setTimeout(() => onFinish(score), 650);
      }
    } else {
      setWrongPick(uz);
      setTimeout(() => setWrongPick(null), 450);
    }
  };

  const matchedUz = new Set([...matched].map((en) => answerMap.get(en)));

  return (
    <>
      <div className={styles.hud}>
        <span className={styles.hudChip}>🔗 Juftini top</span>
        <div className={styles.hudProgress}>
          <span style={{ width: `${(matched.size / total) * 100}%` }} />
        </div>
        <span className={styles.hudChip}>
          {matched.size}/{total}
        </span>
      </div>
      <div className={styles.playArea}>
        <div className={styles.matchCols}>
          <div className={styles.matchCol}>
            {left.map((en) => (
              <button
                key={en}
                className={[
                  styles.tile,
                  selectedEn === en ? styles.tileSelected : '',
                  matched.has(en) ? styles.tileCorrect : '',
                ].join(' ')}
                onClick={() => setSelectedEn(en)}
              >
                {en}
              </button>
            ))}
          </div>
          <div className={styles.matchCol}>
            {right.map((uz) => (
              <button
                key={uz}
                className={[
                  styles.tile,
                  matchedUz.has(uz) ? styles.tileCorrect : '',
                  wrongPick === uz ? styles.tileWrong : '',
                ].join(' ')}
                onClick={() => pickRight(uz)}
              >
                {uz}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
