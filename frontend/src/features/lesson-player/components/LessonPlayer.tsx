import type { LessonDetail } from '@/shared/api/types';
import { SKILL_ICONS } from '@/shared/lib/constants';
import { t } from '@/app/i18n';
import { EmptyState } from '@/shared/ui';
import { SectionRenderer } from './SectionRenderer';

export function LessonPlayer({ lesson }: { lesson: LessonDetail }) {
  const sections = [...lesson.sections].sort((a, b) => a.order_index - b.order_index);

  return (
    <div className="stack">
      <div className="row wrap" style={{ gap: 'var(--space-2)' }}>
        <span className="pill pill-blue">
          {SKILL_ICONS[lesson.skill]} {t(`dashboard.skill.${lesson.skill}`)}
        </span>
        {lesson.is_checkpoint && <span className="pill pill-gold">🏆 {t('path.checkpoint')}</span>}
        <span className="pill">⚡ {lesson.xp_reward} XP</span>
      </div>

      <h1>{lesson.title}</h1>

      {sections.length === 0 ? (
        <EmptyState icon="📄" title={t('lesson.noSections')} />
      ) : (
        <div>
          {sections.map((s) => (
            <SectionRenderer key={s.id} section={s} lessonId={lesson.id} />
          ))}
        </div>
      )}
    </div>
  );
}
