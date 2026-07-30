/** Tezkor viktorina — vaqt bosimi ostida tarjimani tanlang, kombo yig'ing.
 *  Savollar juftliklardan avtomatik quriladi (3 chalg'ituvchi + 1 to'g'ri). */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WordPair } from '../model/types';
import { shuffle } from '../model/types';
import type { GameChildProps } from './GameShell';
import styles from './games.module.css';

interface Props extends GameChildProps {
  pairs: WordPair[];
  secondsPerQuestion?: number;
}

interface Question {
  prompt: string;
  options: string[];
  answer: string;
}

const TICK_MS = 100;

export function QuizRush({ pairs, secondsPerQuestion = 10, onFinish }: Props) {
  const questions = useMemo<Question[]>(() => {
    const qs = shuffle(pairs).slice(0, 12);
    return qs.map((p) => {
      const wrong = shuffle(pairs.filter((x) => x.uz !== p.uz))
        .slice(0, 3)
        .map((x) => x.uz);
      return { prompt: p.en, options: shuffle([p.uz, ...wrong]), answer: p.uz };
    });
  }, [pairs]);

  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [msLeft, setMsLeft] = useState(secondsPerQuestion * 1000);
  const [picked, setPicked] = useState<string | null>(null); // javob ko'rsatish fazasi
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const q = questions[idx]!;
  const total = questions.length;

  // Har savol uchun taymer
  useEffect(() => {
    setMsLeft(secondsPerQuestion * 1000);
    setPicked(null);
    timerRef.current = setInterval(() => {
      setMsLeft((ms) => {
        if (ms <= TICK_MS) {
          // Vaqt tugadi — noto'g'ri hisoblanadi
          clearInterval(timerRef.current!);
          setPicked('__timeout__');
          setCombo(0);
          setTimeout(() => next(false), 900);
          return 0;
        }
        return ms - TICK_MS;
      });
    }, TICK_MS);
    return () => clearInterval(timerRef.current!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const next = (wasCorrect: boolean) => {
    const nc = wasCorrect ? correct + 1 : correct;
    if (idx + 1 >= total) {
      onFinish(Math.round((nc / total) * 100));
    } else {
      setIdx((i) => i + 1);
    }
  };

  const pick = (option: string) => {
    if (picked) return;
    clearInterval(timerRef.current!);
    setPicked(option);
    const ok = option === q.answer;
    if (ok) {
      setCorrect((c) => c + 1);
      setCombo((c) => {
        const n = c + 1;
        setBestCombo((b) => Math.max(b, n));
        return n;
      });
    } else {
      setCombo(0);
    }
    setTimeout(() => next(ok), ok ? 550 : 950);
  };

  const frac = msLeft / (secondsPerQuestion * 1000);

  return (
    <>
      <div className={styles.hud}>
        <span className={styles.hudChip}>⚡ Viktorina</span>
        <div className={styles.hudProgress}>
          <span style={{ width: `${(idx / total) * 100}%` }} />
        </div>
        <span className={styles.hudChip}>
          {idx + 1}/{total}
        </span>
        {combo >= 2 && (
          <span className={`${styles.hudChip} ${styles.hudCombo}`} key={combo}>
            🔥 x{combo} kombo
          </span>
        )}
      </div>
      <div className={styles.playArea}>
        <div className={`${styles.rushTimer} ${frac < 0.3 ? styles.rushTimerLow : ''}`}>
          <span style={{ width: `${frac * 100}%` }} />
        </div>
        <div className={styles.rushPrompt}>{q.prompt}</div>
        <div className={styles.rushOptions}>
          {q.options.map((option) => {
            let cls = styles.tile;
            if (picked) {
              if (option === q.answer) cls += ` ${styles.tileCorrect}`;
              else if (option === picked) cls += ` ${styles.tileWrong}`;
              else cls += ` ${styles.tileDone}`;
            }
            return (
              <button key={option} className={cls} onClick={() => pick(option)}>
                {option}
              </button>
            );
          })}
        </div>
        {picked === '__timeout__' && (
          <div className={`${styles.feedback} ${styles.feedbackNo}`}>⏰ Vaqt tugadi!</div>
        )}
        {bestCombo >= 3 && idx + 1 >= total && picked && (
          <div className={`${styles.feedback} ${styles.feedbackOk}`}>
            Eng uzun kombo: x{bestCombo} 🎉
          </div>
        )}
      </div>
    </>
  );
}
