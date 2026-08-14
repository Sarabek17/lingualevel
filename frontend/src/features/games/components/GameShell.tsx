/** O'yin qobig'i: intro → o'yin → natija. Natija avtomatik backendga yuboriladi
 *  (progress/XP/streak), konfetti va mukofotlar ko'rsatiladi. */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Confetti } from '@/shared/ui/Confetti';
import { useCountUp } from '@/shared/hooks/useCountUp';
import type { Progression, UUID } from '@/shared/api/types';
import { useSubmitGameResult } from '../api/gamesApi';
import type { GameMeta } from '../model/types';
import styles from './games.module.css';

export interface GameChildProps {
  onFinish: (scorePercent: number) => void;
}

interface Props {
  sectionId: UUID;
  meta: GameMeta;
  itemCount: number;
  /** phase='play' bo'lganda o'yin komponentini render qiladi */
  children: (props: GameChildProps) => ReactNode;
}

type Phase = 'intro' | 'play' | 'done';

export function GameShell({ sectionId, meta, itemCount, children }: Props) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0); // replay uchun o'yinni qayta mount qilish
  const submit = useSubmitGameResult();

  const handleFinish = useCallback((scorePercent: number) => {
    setScore(scorePercent);
    setPhase('done');
  }, []);

  // Natija fazasiga o'tganda ballni yuboramiz (bir marta)
  useEffect(() => {
    if (phase === 'done') {
      submit.mutate({ sectionId, scorePercent: score });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase === 'intro') {
    return (
      <div className={styles.shell}>
        <div className={styles.intro}>
          <span className={`${styles.introIcon} animate-float`}>{meta.icon}</span>
          <div className={styles.introTitle}>{meta.title}</div>
          <p className={styles.introTag}>{meta.tagline}</p>
          <div className={styles.introMeta}>
            <span className="pill pill-primary">🎮 O'yinli mashq</span>
            <span className="pill">{itemCount} ta element</span>
          </div>
          <button className="btn btn-gradient btn-lg animate-glow" onClick={() => setPhase('play')}>
            O'yinni boshlash
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'play') {
    return (
      <div className={styles.shell} key={round}>
        {children({ onFinish: handleFinish })}
      </div>
    );
  }

  return (
    <GameResult
      score={score}
      progression={submit.data ?? null}
      submitting={submit.isPending}
      onReplay={() => {
        submit.reset();
        setRound((r) => r + 1);
        setPhase('play');
      }}
    />
  );
}

function GameResult({
  score,
  progression,
  submitting,
  onReplay,
}: {
  score: number;
  progression: Progression | null;
  submitting: boolean;
  onReplay: () => void;
}) {
  const shown = useCountUp(score, 800);
  const good = score >= 60;
  const stars = progression?.stars ?? (score >= 100 ? 3 : score >= 90 ? 2 : score >= 60 ? 1 : 0);

  return (
    <div className={styles.shell}>
      <div className={styles.result}>
        <Confetti burst={good} />
        <div className="animate-bounce-in" style={{ fontSize: 52, lineHeight: 1 }}>
          {score >= 90 ? '🏆' : good ? '🎉' : '💪'}
        </div>
        <div className={styles.resultScore}>{shown}%</div>
        <div className={styles.resultStars} aria-label={`${stars} yulduz`}>
          {[1, 2, 3].map((s) => (
            <span key={s} style={{ opacity: s <= stars ? 1 : 0.25 }}>
              ⭐
            </span>
          ))}
        </div>

        <div className={styles.rewardRow}>
          {submitting && <span className="pill">Saqlanmoqda...</span>}
          {progression && (progression.xp_gained ?? 0) > 0 && (
            <span className={`${styles.rewardChip} animate-pop`}>⚡ +{progression.xp_gained} XP</span>
          )}
          {progression?.lesson_completed && (
            <span className={`${styles.rewardChip} animate-pop`}>✅ Dars tugatildi!</span>
          )}
          {progression?.new_badges?.map((b) => (
            <span key={b.code} className={`${styles.rewardChip} animate-pop`}>
              {b.icon} {b.title}
            </span>
          ))}
        </div>

        {progression?.unlocked_lesson_id && (
          <p style={{ marginBottom: 'var(--space-4)' }}>
            🔓 Keyingi dars ochildi!{' '}
            <Link to={`/lesson/${progression.unlocked_lesson_id}`} className="strong">
              O'tish →
            </Link>
          </p>
        )}
        {!good && (
          <p className="muted" style={{ marginBottom: 'var(--space-4)' }}>
            Yana bir urinib ko'ring — mashq mukammallikka yetaklaydi!
          </p>
        )}

        <button className="btn btn-secondary" onClick={onReplay}>
          🔄 Qayta o'ynash
        </button>
      </div>
    </div>
  );
}
