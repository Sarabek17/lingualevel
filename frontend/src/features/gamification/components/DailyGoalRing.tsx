import { clamp } from '@/shared/lib/format';
import styles from './gamification.module.css';

interface DailyGoalRingProps {
  xpToday: number;
  goal: number;
  size?: number;
}

export function DailyGoalRing({ xpToday, goal, size = 64 }: DailyGoalRingProps) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const ratio = goal > 0 ? clamp(xpToday / goal, 0, 1) : 0;
  const offset = circ * (1 - ratio);
  const reached = xpToday >= goal && goal > 0;

  return (
    <div className={styles.ring}>
      <svg width={size} height={size} className={styles.ringSvg} aria-hidden="true">
        <circle
          className={styles.ringTrack}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className={styles.ringFill}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <div>
        <div className={styles.ringLabel}>
          {reached ? '🎉' : `${xpToday} / ${goal}`}
        </div>
        <div className="small muted">XP bugun</div>
      </div>
    </div>
  );
}
