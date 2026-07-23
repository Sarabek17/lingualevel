import { useNavigate } from 'react-router-dom';
import type { PathNode } from '@/shared/api/types';
import { StarRating } from '@/shared/ui';
import { SKILL_ICONS } from '@/shared/lib/constants';
import { toast } from '@/shared/ui';
import { t } from '@/app/i18n';
import styles from './path.module.css';

interface LessonNodeProps {
  node: PathNode;
  isCurrent: boolean;
  offset: number; // -1..1 zig-zag
}

export function LessonNode({ node, isCurrent, offset }: LessonNodeProps) {
  const navigate = useNavigate();
  const locked = node.state === 'locked';

  const stateClass =
    node.state === 'completed'
      ? styles.completed
      : node.state === 'unlocked'
        ? styles.unlocked
        : styles.locked;

  const icon =
    node.state === 'locked'
      ? '🔒'
      : node.is_checkpoint
        ? '🏆'
        : node.state === 'completed'
          ? '⭐'
          : '▶';

  const onClick = () => {
    if (locked) {
      toast.info(t('errors.LESSON_LOCKED'));
      return;
    }
    navigate(`/lesson/${node.lesson_id}`);
  };

  return (
    <div
      className={styles.node}
      style={{ transform: `translateX(${offset * 90}px)` }}
    >
      {isCurrent && !locked && <span className={styles.currentTag}>Boshlash</span>}
      <button
        className={[
          styles.circle,
          stateClass,
          node.is_checkpoint ? styles.checkpoint : '',
          isCurrent && !locked ? styles.current : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={onClick}
        aria-label={`${node.title} — ${node.state}`}
        title={node.title}
      >
        {icon}
        {!locked && (
          <span className={styles.skillDot} aria-hidden="true">
            {SKILL_ICONS[node.skill]}
          </span>
        )}
      </button>
      <div className={styles.nodeStars}>
        {node.state === 'completed' && <StarRating value={node.stars} max={3} size={16} />}
      </div>
      <div className={styles.nodeLabel}>{node.title}</div>
    </div>
  );
}
