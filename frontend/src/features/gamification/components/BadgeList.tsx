import type { Badge } from '@/shared/api/types';
import { EmptyState } from '@/shared/ui';
import { t } from '@/app/i18n';
import styles from './gamification.module.css';

export function BadgeList({ badges }: { badges: Badge[] }) {
  if (badges.length === 0) {
    return <EmptyState icon="🏅" title={t('gamification.noBadges')} />;
  }
  return (
    <div className={styles.badgeGrid}>
      {badges.map((b) => (
        <div key={b.code} className={`${styles.badge} animate-pop`} title={b.description}>
          <span className={styles.badgeIcon}>{b.icon || '🏅'}</span>
          <span className={styles.badgeTitle}>{b.title}</span>
          <span className="small muted">{b.description}</span>
        </div>
      ))}
    </div>
  );
}
