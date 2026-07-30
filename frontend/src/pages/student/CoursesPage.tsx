import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCourses } from '@/features/learning-path/api/pathApi';
import { CenteredSpinner, EmptyState } from '@/shared/ui';
import { FloatingWords } from '@/shared/ui/FloatingWords';
import type { CEFRLevel, Course } from '@/shared/api/types';
import { CEFR_LEVELS } from '@/shared/lib/constants';
import { t } from '@/app/i18n';
import styles from './courses.module.css';

const LAST_COURSE_KEY = 'et.lastCourse';

// CEFR darajalari uchun o'zbekcha tavsif (bo'lim sarlavhasida ko'rsatiladi).
const LEVEL_NAMES: Record<CEFRLevel, string> = {
  A1: 'Boshlang‘ich',
  A2: 'Elementar',
  B1: 'O‘rta',
  B2: 'O‘rta-yuqori',
  C1: 'Ilg‘or',
  C2: 'Malakali',
};

// Har daraja o'z "bosqich" xarakteriga ega: emoji + rang (sovuqdan iliqqa progressiya)
const LEVEL_STYLE: Record<CEFRLevel, { emoji: string; soft: string; strong: string; grad: string }> = {
  A1: { emoji: '🌱', soft: '#e3eff3', strong: '#2c6b82', grad: 'linear-gradient(135deg, #4a9cc4, #2c6b82)' },
  A2: { emoji: '🌿', soft: '#d9ede8', strong: '#197a70', grad: 'linear-gradient(135deg, #2aa79a, #197a70)' },
  B1: { emoji: '🌳', soft: '#deebd9', strong: '#467c4e', grad: 'linear-gradient(135deg, #6da875, #467c4e)' },
  B2: { emoji: '⛰️', soft: '#f3ead5', strong: '#93671c', grad: 'linear-gradient(135deg, #d9a848, #93671c)' },
  C1: { emoji: '🚀', soft: '#f1e3d9', strong: '#9a583a', grad: 'linear-gradient(135deg, #c98a64, #9a583a)' },
  C2: { emoji: '👑', soft: '#f1dddf', strong: '#9c4650', grad: 'linear-gradient(135deg, #c97781, #9c4650)' },
};

export function CoursesPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useCourses();

  const open = (course: Course) => {
    localStorage.setItem(LAST_COURSE_KEY, course.id);
    navigate(`/learn/${course.id}`);
  };

  if (isLoading) return <CenteredSpinner label={t('common.loading')} />;

  if (isError || !data || data.length === 0) {
    const lastId = localStorage.getItem(LAST_COURSE_KEY);
    return (
      <EmptyState
        icon="📚"
        title={t('path.noCourses')}
        description="Kurslar admin tomonidan e'lon qilingandan so'ng shu yerda paydo bo'ladi."
        action={
          lastId ? (
            <button className="btn" onClick={() => navigate(`/learn/${lastId}`)}>
              {t('common.continue')}
            </button>
          ) : undefined
        }
      />
    );
  }

  // Kurslarni CEFR darajasi bo'yicha guruhlaymiz (A1 -> C2 tartibida).
  const byLevel = new Map<CEFRLevel, Course[]>();
  for (const c of data) {
    const list = byLevel.get(c.level) ?? [];
    list.push(c);
    byLevel.set(c.level, list);
  }
  const orderedLevels = CEFR_LEVELS.filter((lvl) => (byLevel.get(lvl)?.length ?? 0) > 0);

  return (
    <div className="stack">
      {/* Hero — jonli gradient + suzuvchi so'zlar */}
      <div className={`${styles.hero} grad-animated animate-rise`}>
        <FloatingWords />
        <div style={{ position: 'relative' }}>
          <div className={styles.heroTitle}>{t('path.courses')} 🗺️</div>
          <p className={styles.heroSub}>
            Har bir daraja — yangi cho'qqi. O'zingizga mosini tanlang va sayohatni boshlang!
          </p>
          <div className={styles.heroStats}>
            <span className={styles.heroStat}>📚 {data.length} ta kurs</span>
            <span className={styles.heroStat}>🎯 {orderedLevels.length} ta daraja</span>
            <span className={styles.heroStat}>🎮 O'yinli mashqlar bilan</span>
          </div>
        </div>
      </div>

      {/* Daraja bosqichlari — vertikal sayohat */}
      {orderedLevels.map((lvl, li) => {
        const ls = LEVEL_STYLE[lvl];
        const stageVars = {
          '--level-soft': ls.soft,
          '--level-strong': ls.strong,
          '--level-grad': ls.grad,
        } as CSSProperties;
        return (
          <section key={lvl} className={styles.stage} style={stageVars}>
            <div className={styles.rail}>
              <div className={`${styles.railDot} animate-bounce-in`} style={{ animationDelay: `${li * 0.08}s` }}>
                {ls.emoji}
              </div>
              {li < orderedLevels.length - 1 && <div className={styles.railLine} />}
            </div>
            <div>
              <div className={styles.stageHead}>
                <span className={`lvl lvl-${lvl}`} style={{ fontSize: '0.9rem' }}>
                  {lvl}
                </span>
                <span className={styles.stageTitle}>{LEVEL_NAMES[lvl]}</span>
                <span className={styles.stageCount}>{byLevel.get(lvl)!.length} ta kurs</span>
              </div>
              <div className={`${styles.grid} stagger`}>
                {byLevel.get(lvl)!.map((course) => (
                  <article key={course.id} className={styles.card} onClick={() => open(course)}>
                    <div className={styles.cover}>
                      <span className={styles.coverLvl}>{lvl}</span>
                      <span className={styles.coverEmoji}>{ls.emoji}</span>
                    </div>
                    <div className={styles.body}>
                      <div className={styles.title}>{course.title}</div>
                      <p className={styles.desc}>{course.description || 'Yangi bilimlar sari!'}</p>
                      <div className={styles.footer}>
                        {course.status === 'draft' ? (
                          <span className="pill pill-red">{t('admin.draft')}</span>
                        ) : (
                          <span />
                        )}
                        <span className={styles.cta}>
                          {t('path.startLesson')} <span>→</span>
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
