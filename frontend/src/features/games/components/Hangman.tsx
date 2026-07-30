/** So'zni top (hangman uslubi) — harflarni tanlab yashirin so'zni oching.
 *  Tarjima maslahat sifatida ko'rsatiladi; har so'zga 6 jon. */
import { useMemo, useState } from 'react';
import type { WordPair } from '../model/types';
import { shuffle } from '../model/types';
import type { GameChildProps } from './GameShell';
import styles from './games.module.css';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
const MAX_LIVES = 6;

interface Props extends GameChildProps {
  pairs: WordPair[];
}

export function Hangman({ pairs, onFinish }: Props) {
  const words = useMemo(
    () =>
      shuffle(pairs.filter((p) => /^[a-zA-Z ]{2,}$/.test(p.en))).slice(0, 6),
    [pairs],
  );
  const [idx, setIdx] = useState(0);
  const [solved, setSolved] = useState(0);
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [lives, setLives] = useState(MAX_LIVES);
  const [phaseMsg, setPhaseMsg] = useState<'won' | 'lost' | null>(null);

  // Himoya: mos so'z topilmasa crash bo'lmasin
  const current = words[idx] ?? { en: 'hello', uz: 'salom' };
  const letters = current.en.toLowerCase().split('');
  const uniqueLetters = new Set(letters.filter((c) => c !== ' '));

  const advance = (didSolve: boolean) => {
    const ns = didSolve ? solved + 1 : solved;
    setSolved(ns);
    setGuessed(new Set());
    setLives(MAX_LIVES);
    setPhaseMsg(null);
    if (idx + 1 >= words.length) {
      setTimeout(() => onFinish(Math.round((ns / words.length) * 100)), 300);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const guess = (ch: string) => {
    if (phaseMsg || guessed.has(ch)) return;
    const ng = new Set(guessed).add(ch);
    setGuessed(ng);
    if (uniqueLetters.has(ch)) {
      const allFound = [...uniqueLetters].every((l) => ng.has(l));
      if (allFound) {
        setPhaseMsg('won');
        setTimeout(() => advance(true), 1100);
      }
    } else {
      const nl = lives - 1;
      setLives(nl);
      if (nl <= 0) {
        setPhaseMsg('lost');
        setTimeout(() => advance(false), 1600);
      }
    }
  };

  return (
    <>
      <div className={styles.hud}>
        <span className={styles.hudChip}>🎯 So'zni top</span>
        <div className={styles.hudProgress}>
          <span style={{ width: `${(idx / words.length) * 100}%` }} />
        </div>
        <span className={styles.hudChip}>
          {idx + 1}/{words.length}
        </span>
        <span className={styles.hudChip}>✅ {solved}</span>
      </div>
      <div className={styles.playArea}>
        <div className={styles.hangLives} aria-label={`${lives} jon qoldi`}>
          {Array.from({ length: MAX_LIVES }, (_, i) => (
            <span key={i} className={i >= lives ? styles.lifeDead : ''}>
              ❤️
            </span>
          ))}
        </div>
        <p className={styles.hintText}>
          Maslahat: <b>{current.uz}</b>
        </p>
        <div className={styles.hangWord}>
          {letters.map((ch, i) =>
            ch === ' ' ? (
              <span key={i} style={{ width: 20 }} />
            ) : (
              <span
                key={i}
                className={`${styles.hangLetter} ${
                  guessed.has(ch) || phaseMsg === 'lost' ? styles.hangRevealed : ''
                }`}
                style={phaseMsg === 'lost' && !guessed.has(ch) ? { color: 'var(--c-red)' } : undefined}
              >
                {guessed.has(ch) || phaseMsg === 'lost' ? ch : ''}
              </span>
            ),
          )}
        </div>
        <div className={styles.keyboard}>
          {ALPHABET.map((ch) => {
            let cls = styles.key;
            if (guessed.has(ch)) {
              cls += uniqueLetters.has(ch) ? ` ${styles.keyHit}` : ` ${styles.keyMiss}`;
            }
            return (
              <button key={ch} className={cls} onClick={() => guess(ch)}>
                {ch}
              </button>
            );
          })}
        </div>
        {phaseMsg === 'won' && (
          <div className={`${styles.feedback} ${styles.feedbackOk}`}>🎉 Topdingiz!</div>
        )}
        {phaseMsg === 'lost' && (
          <div className={`${styles.feedback} ${styles.feedbackNo}`}>
            To'g'ri javob: <b>{current.en}</b>
          </div>
        )}
      </div>
    </>
  );
}
