import type { LeaderboardEntry } from '@/shared/api/types';
import { useAuthStore } from '@/features/auth/model/authStore';
import styles from './gamification.module.css';

const rankClass = (rank: number, base: string): string => {
  if (rank === 1) return `${base} ${styles.lbTop1}`;
  if (rank === 2) return `${base} ${styles.lbTop2}`;
  if (rank === 3) return `${base} ${styles.lbTop3}`;
  return base;
};

export function Leaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  const me = useAuthStore((s) => s.user);
  return (
    <div className="stack-sm">
      {entries.map((e) => {
        const isMe = me?.id === e.user_id;
        return (
          <div key={e.user_id} className={`${styles.lbRow} ${isMe ? styles.lbMe : ''}`}>
            <span className={rankClass(e.rank, styles.lbRank!)}>
              {e.rank <= 3 ? ['🥇', '🥈', '🥉'][e.rank - 1] : e.rank}
            </span>
            <span className={styles.lbName}>
              {e.full_name} {isMe && <span className="pill pill-primary">Siz</span>}
            </span>
            <span className={`${styles.stat} ${styles.streak}`} title="Streak">
              🔥 {e.streak_days}
            </span>
            <span className={`${styles.stat} ${styles.xp}`}>⚡ {e.xp_total.toLocaleString('uz-UZ')}</span>
          </div>
        );
      })}
    </div>
  );
}
