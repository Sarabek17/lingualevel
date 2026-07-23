import type { LearningPath, PathNode } from '@/shared/api/types';
import { ProgressBar } from '@/shared/ui';
import { t } from '@/app/i18n';
import { LessonNode } from './LessonNode';
import styles from './path.module.css';

const BANNER_VARIANTS = ['', styles.alt, styles.alt2];

// Zig-zag surish naqshi (Duolingo uslubi)
const OFFSET_PATTERN = [0, 0.6, 1, 0.6, 0, -0.6, -1, -0.6];

export function PathView({ path }: { path: LearningPath }) {
  // Birinchi "unlocked" dars — hozirgi qadam.
  let currentId: string | null = null;
  for (const m of path.modules) {
    const found = m.lessons.find((l: PathNode) => l.state === 'unlocked');
    if (found) {
      currentId = found.lesson_id;
      break;
    }
  }

  const percent =
    path.total_count > 0 ? Math.round((path.completed_count / path.total_count) * 100) : 0;

  let globalIndex = 0;

  return (
    <div className={styles.wrap}>
      <div className={styles.pathHeader}>
        <div>
          <h1>{path.course_title}</h1>
          <p className="muted">
            {path.completed_count} / {path.total_count} {t('path.completed')}
          </p>
        </div>
        <div style={{ minWidth: 140 }}>
          <ProgressBar value={percent} />
          <div className="small muted text-center" style={{ marginTop: 4 }}>
            {percent}%
          </div>
        </div>
      </div>

      {path.modules.map((mod, mIdx) => (
        <section className={styles.moduleBlock} key={mod.module_id}>
          <div className={`${styles.moduleBanner} ${BANNER_VARIANTS[mIdx % 3]}`}>
            <div>
              <div className={styles.moduleMeta}>Modul {mod.order_index + 1}</div>
              <div className={styles.moduleTitle}>{mod.title}</div>
            </div>
            <div className={styles.moduleMeta}>
              {mod.lessons.filter((l) => l.state === 'completed').length} / {mod.lessons.length}
            </div>
          </div>

          <div className={styles.trail}>
            {mod.lessons.map((node) => {
              const offset = OFFSET_PATTERN[globalIndex % OFFSET_PATTERN.length] ?? 0;
              globalIndex += 1;
              return (
                <LessonNode
                  key={node.lesson_id}
                  node={node}
                  isCurrent={node.lesson_id === currentId}
                  offset={offset}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
