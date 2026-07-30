import { useState } from 'react';
import { Button, Modal, toast, CenteredSpinner } from '@/shared/ui';
import { CEFR_LEVELS, SKILL_ICONS, SKILL_LABELS } from '@/shared/lib/constants';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type {
  CEFRLevel,
  Course,
  Module,
  PublishStatus,
  ReorderItem,
  SkillType,
} from '@/shared/api/types';
import {
  useAdminCourses,
  useModules,
  useLessons,
  useLessonDetail,
  useCreateCourse,
  useSetCourseStatus,
  useDeleteCourse,
  useCreateModule,
  useSetModuleStatus,
  useReorderModules,
  useCreateLesson,
  useSetLessonStatus,
  useReorderLessons,
} from '../api/contentApi';
import { SectionEditor } from './SectionEditor';
import { LessonWizard } from './LessonWizard';
import { LessonTestBuilder } from '@/features/admin/question-builder/components/LessonTestBuilder';
import styles from '../../admin.module.css';

const SKILLS: SkillType[] = ['listening', 'reading', 'writing', 'speaking', 'grammar', 'vocabulary', 'mixed'];

function statusPill(status: PublishStatus) {
  return status === 'published' ? (
    <span className="pill pill-primary">{t('admin.published')}</span>
  ) : (
    <span className="pill">{t('admin.draft')}</span>
  );
}

/** Ro'yxatda element pozitsiyasini almashtirib, reorder items yasaydi. */
function swap<T extends { id: string }>(list: T[], index: number, dir: -1 | 1): ReorderItem[] | null {
  const target = index + dir;
  if (target < 0 || target >= list.length) return null;
  const next = [...list];
  const a = next[index]!;
  const b = next[target]!;
  next[index] = b;
  next[target] = a;
  return next.map((item, i) => ({ id: item.id, order_index: i }));
}

export function ContentBuilder() {
  const [courseId, setCourseId] = useState<string | null>(null);
  const [moduleId, setModuleId] = useState<string | null>(null);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [courseModal, setCourseModal] = useState(false);
  const [moduleModal, setModuleModal] = useState(false);
  const [lessonModal, setLessonModal] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  const courses = useAdminCourses();
  const modules = useModules(courseId);
  const lessons = useLessons(moduleId);
  const lessonDetail = useLessonDetail(lessonId);

  const setCourseStatus = useSetCourseStatus();
  const deleteCourse = useDeleteCourse();
  const setModuleStatus = useSetModuleStatus();
  const reorderModules = useReorderModules();
  const setLessonStatus = useSetLessonStatus();
  const reorderLessons = useReorderLessons();

  const selectCourse = (c: Course) => {
    setCourseId(c.id);
    setModuleId(null);
    setLessonId(null);
  };
  const selectModule = (m: Module) => {
    setModuleId(m.id);
    setLessonId(null);
  };

  const doReorderModules = async (items: ReorderItem[] | null) => {
    if (!items || !courseId) return;
    await reorderModules.mutateAsync({ courseId, items }).catch(errToast);
  };
  const doReorderLessons = async (items: ReorderItem[] | null) => {
    if (!items || !moduleId) return;
    await reorderLessons.mutateAsync({ moduleId, items }).catch(errToast);
  };

  const selectedLesson = lessons.data?.find((l) => l.id === lessonId) ?? null;

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1>{t('admin.content')}</h1>
          <p className="muted">Kurs → Modul → Dars → Bo‘lim va mashqlar</p>
        </div>
      </div>

      <div className={styles.tree}>
        {/* Courses */}
        <div className={styles.treeCol}>
          <div className={styles.treeColHead}>
            <span className="strong">{t('admin.course')}</span>
            <Button size="sm" onClick={() => setCourseModal(true)}>
              +
            </Button>
          </div>
          {courses.isLoading ? (
            <CenteredSpinner />
          ) : (
            courses.data?.map((c) => (
              <div
                key={c.id}
                className={`${styles.treeItem} ${courseId === c.id ? styles.treeItemActive : ''}`}
                onClick={() => selectCourse(c)}
              >
                <div>
                  <div className={styles.treeItemTitle}>{c.title}</div>
                  <div className="row" style={{ gap: 6, marginTop: 4 }}>
                    <span className="pill pill-blue">{c.level}</span>
                    {statusPill(c.status)}
                  </div>
                </div>
                <div className={styles.reorderBtns} onClick={(e) => e.stopPropagation()}>
                  <button
                    className={styles.miniBtn}
                    title={c.status === 'published' ? t('admin.unpublish') : t('admin.publish')}
                    onClick={() =>
                      setCourseStatus
                        .mutateAsync({ id: c.id, status: c.status === 'published' ? 'draft' : 'published' })
                        .catch(errToast)
                    }
                  >
                    {c.status === 'published' ? '▼' : '▲'}
                  </button>
                  <button
                    className={styles.miniBtn}
                    onClick={() => {
                      if (window.confirm('Kursni o‘chirasizmi?')) deleteCourse.mutateAsync(c.id).catch(errToast);
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modules */}
        <div className={styles.treeCol}>
          <div className={styles.treeColHead}>
            <span className="strong">{t('admin.module')}</span>
            <Button size="sm" disabled={!courseId} onClick={() => setModuleModal(true)}>
              +
            </Button>
          </div>
          {!courseId ? (
            <p className="muted small">Kursni tanlang</p>
          ) : modules.isLoading ? (
            <CenteredSpinner />
          ) : (
            modules.data?.map((m, i) => (
              <div
                key={m.id}
                className={`${styles.treeItem} ${moduleId === m.id ? styles.treeItemActive : ''}`}
                onClick={() => selectModule(m)}
              >
                <div>
                  <div className={styles.treeItemTitle}>{m.title}</div>
                  <div style={{ marginTop: 4 }}>{statusPill(m.status)}</div>
                </div>
                <div className={styles.reorderBtns} onClick={(e) => e.stopPropagation()}>
                  <button className={styles.miniBtn} disabled={i === 0} onClick={() => doReorderModules(swap(modules.data!, i, -1))}>
                    ↑
                  </button>
                  <button
                    className={styles.miniBtn}
                    disabled={i === (modules.data?.length ?? 0) - 1}
                    onClick={() => doReorderModules(swap(modules.data!, i, 1))}
                  >
                    ↓
                  </button>
                  <button
                    className={styles.miniBtn}
                    onClick={() =>
                      setModuleStatus
                        .mutateAsync({ id: m.id, status: m.status === 'published' ? 'draft' : 'published', courseId: courseId! })
                        .catch(errToast)
                    }
                  >
                    {m.status === 'published' ? '▼' : '◆'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Lessons */}
        <div className={styles.treeCol}>
          <div className={styles.treeColHead}>
            <span className="strong">{t('admin.lesson')}</span>
            <div className="row" style={{ gap: 6 }}>
              <Button size="sm" disabled={!moduleId} onClick={() => setWizardOpen(true)} title="Dars ustaxonasi — shablon bilan yaratish">
                🪄 Ustaxona
              </Button>
              <Button size="sm" variant="secondary" disabled={!moduleId} onClick={() => setLessonModal(true)} title="Oddiy (bo'sh) dars">
                +
              </Button>
            </div>
          </div>
          {!moduleId ? (
            <p className="muted small">Modulni tanlang</p>
          ) : lessons.isLoading ? (
            <CenteredSpinner />
          ) : (
            lessons.data?.map((l, i) => (
              <div
                key={l.id}
                className={`${styles.treeItem} ${lessonId === l.id ? styles.treeItemActive : ''}`}
                onClick={() => setLessonId(l.id)}
              >
                <div>
                  <div className={styles.treeItemTitle}>
                    {SKILL_ICONS[l.skill]} {l.title}
                  </div>
                  <div className="row" style={{ gap: 6, marginTop: 4 }}>
                    {l.is_checkpoint && <span className="pill pill-gold">🏆</span>}
                    {statusPill(l.status)}
                  </div>
                </div>
                <div className={styles.reorderBtns} onClick={(e) => e.stopPropagation()}>
                  <button className={styles.miniBtn} disabled={i === 0} onClick={() => doReorderLessons(swap(lessons.data!, i, -1))}>
                    ↑
                  </button>
                  <button
                    className={styles.miniBtn}
                    disabled={i === (lessons.data?.length ?? 0) - 1}
                    onClick={() => doReorderLessons(swap(lessons.data!, i, 1))}
                  >
                    ↓
                  </button>
                  <button
                    className={styles.miniBtn}
                    onClick={() =>
                      setLessonStatus
                        .mutateAsync({ id: l.id, status: l.status === 'published' ? 'draft' : 'published', moduleId: moduleId! })
                        .catch(errToast)
                    }
                  >
                    {l.status === 'published' ? '▼' : '◆'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Lesson editor panel */}
      {lessonId && (
        <div style={{ marginTop: 'var(--space-6)' }}>
          <hr className="divider" style={{ marginBottom: 'var(--space-5)' }} />
          {selectedLesson && (
            <div className={styles.pageHead}>
              <h2>
                {SKILL_ICONS[selectedLesson.skill]} {selectedLesson.title}
              </h2>
              {statusPill(selectedLesson.status)}
            </div>
          )}
          {lessonDetail.isLoading ? (
            <CenteredSpinner />
          ) : lessonDetail.data ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                gap: 'var(--space-5)',
                alignItems: 'start',
              }}
            >
              <SectionEditor lesson={lessonDetail.data} />
              <LessonTestBuilder lesson={lessonDetail.data} />
            </div>
          ) : null}
        </div>
      )}

      {/* Modals */}
      <CourseModal open={courseModal} onClose={() => setCourseModal(false)} />
      {courseId && (
        <ModuleModal open={moduleModal} onClose={() => setModuleModal(false)} courseId={courseId} nextIndex={modules.data?.length ?? 0} />
      )}
      {moduleId && (
        <LessonModal open={lessonModal} onClose={() => setLessonModal(false)} moduleId={moduleId} nextIndex={lessons.data?.length ?? 0} />
      )}
      {moduleId && wizardOpen && (
        <LessonWizard
          moduleId={moduleId}
          existingCount={lessons.data?.length ?? 0}
          onClose={() => setWizardOpen(false)}
          onCreated={(id) => setLessonId(id)}
        />
      )}
    </div>
  );
}

function errToast(e: unknown) {
  toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
}

// ── Modals ──
function CourseModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateCourse();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<CEFRLevel>('A1');

  const submit = async () => {
    try {
      await create.mutateAsync({ title: title.trim(), description: description.trim(), level, order_index: 0 });
      toast.success('Kurs yaratildi');
      setTitle('');
      setDescription('');
      onClose();
    } catch (e) {
      errToast(e);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${t('common.create')} — ${t('admin.course')}`}
      footer={
        <Button onClick={submit} loading={create.isPending} disabled={!title.trim()}>
          {t('common.save')}
        </Button>
      }
    >
      <div className={styles.formGrid}>
        <div className="field">
          <label>Nomi</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>Tavsif</label>
          <textarea className="textarea" style={{ minHeight: 60 }} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field">
          <label>{t('admin.level')}</label>
          <select className="select" value={level} onChange={(e) => setLevel(e.target.value as CEFRLevel)}>
            {CEFR_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>
    </Modal>
  );
}

function ModuleModal({
  open,
  onClose,
  courseId,
  nextIndex,
}: {
  open: boolean;
  onClose: () => void;
  courseId: string;
  nextIndex: number;
}) {
  const create = useCreateModule();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const submit = async () => {
    try {
      await create.mutateAsync({ courseId, payload: { title: title.trim(), description: description.trim(), order_index: nextIndex } });
      toast.success('Modul yaratildi');
      setTitle('');
      setDescription('');
      onClose();
    } catch (e) {
      errToast(e);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${t('common.create')} — ${t('admin.module')}`}
      footer={
        <Button onClick={submit} loading={create.isPending} disabled={!title.trim()}>
          {t('common.save')}
        </Button>
      }
    >
      <div className={styles.formGrid}>
        <div className="field">
          <label>Nomi</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>Tavsif</label>
          <textarea className="textarea" style={{ minHeight: 60 }} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}

function LessonModal({
  open,
  onClose,
  moduleId,
  nextIndex,
}: {
  open: boolean;
  onClose: () => void;
  moduleId: string;
  nextIndex: number;
}) {
  const create = useCreateLesson();
  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState<SkillType>('mixed');
  const [checkpoint, setCheckpoint] = useState(false);
  const [passThreshold, setPassThreshold] = useState(80);
  const [xp, setXp] = useState(10);

  const submit = async () => {
    try {
      await create.mutateAsync({
        moduleId,
        payload: {
          title: title.trim(),
          skill,
          order_index: nextIndex,
          is_checkpoint: checkpoint,
          pass_threshold: passThreshold,
          xp_reward: xp,
        },
      });
      toast.success('Dars yaratildi');
      setTitle('');
      onClose();
    } catch (e) {
      errToast(e);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${t('common.create')} — ${t('admin.lesson')}`}
      footer={
        <Button onClick={submit} loading={create.isPending} disabled={!title.trim()}>
          {t('common.save')}
        </Button>
      }
    >
      <div className={styles.formGrid}>
        <div className="field">
          <label>Nomi</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className={styles.formRow2}>
          <div className="field">
            <label>Ko‘nikma (dars turi)</label>
            <select className="select" value={skill} onChange={(e) => setSkill(e.target.value as SkillType)}>
              {SKILLS.map((s) => (
                <option key={s} value={s}>
                  {SKILL_ICONS[s]} {SKILL_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>XP</label>
            <input className="input" type="number" min={0} value={xp} onChange={(e) => setXp(Number(e.target.value))} />
          </div>
        </div>
        <div className={styles.formRow2}>
          <div className="field">
            <label>O‘tish bali (%)</label>
            <input
              className="input"
              type="number"
              min={0}
              max={100}
              value={passThreshold}
              onChange={(e) => setPassThreshold(Number(e.target.value))}
            />
          </div>
          <label className="row" style={{ alignItems: 'center', gap: 8, marginTop: 24 }}>
            <input type="checkbox" checked={checkpoint} onChange={(e) => setCheckpoint(e.target.checked)} />
            Checkpoint (nazorat)
          </label>
        </div>
      </div>
    </Modal>
  );
}
