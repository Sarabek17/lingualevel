import { useState } from 'react';
import { Button, Card, CenteredSpinner, EmptyState, toast } from '@/shared/ui';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import { CEFR_LEVELS } from '@/shared/lib/constants';
import type { AdminLevelRow, CEFRLevel } from '@/shared/api/types';
import { useAdminLevels, useSaveExamConfig } from '@/features/level-exam/api/examApi';
import { ExamSettings } from './ExamSettings';
import { ExamBank } from './ExamBank';
import { ExamResults } from './ExamResults';
import styles from './exams.module.css';
import admin from '../../admin.module.css';

type Tab = 'settings' | 'bank' | 'results';

/**
 * Daraja imtihonlari paneli — o'qituvchi har daraja uchun 100 savolli yakuniy
 * imtihonni sozlaydi, savol bankini to'ldiradi va kursant natijalarini ko'radi.
 */
export function ExamsManager() {
  const levels = useAdminLevels();
  const save = useSaveExamConfig();
  const [selected, setSelected] = useState<CEFRLevel | null>(null);
  const [tab, setTab] = useState<Tab>('bank');

  if (levels.isLoading) return <CenteredSpinner label={t('common.loading')} />;
  if (levels.isError || !levels.data) {
    return <EmptyState icon="😕" title={t('common.error')} description="Darajalarni yuklab bo‘lmadi" />;
  }

  const rows = levels.data;
  const current = selected ? rows.find((r) => r.level === selected) : null;

  const createExam = async (level: CEFRLevel) => {
    try {
      await save.mutateAsync({
        level,
        config: {
          pass_threshold: 60,
          draw_count: 100,
          time_limit_seconds: null,
          max_attempts: null,
          shuffle_questions: true,
        },
      });
      toast.success(`${level} daraja imtihoni yaratildi`);
      setSelected(level);
      setTab('bank');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  // ── Daraja tanlangan: sozlamalar / bank / natijalar ──
  if (current?.exam) {
    return (
      <div className="stack">
        <div className={admin.pageHead}>
          <div>
            <h2>
              <span className={`lvl lvl-${current.level}`}>{current.level}</span> daraja imtihoni
            </h2>
            <div className="small muted">
              {current.exam.bank_size} ta savol bankda · imtihonda {current.exam.draw_count} ta
              tushadi · o‘tish uchun {current.exam.correct_needed} ta to‘g‘ri javob
            </div>
          </div>
          <Button variant="ghost" onClick={() => setSelected(null)}>
            ← Barcha darajalar
          </Button>
        </div>

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${tab === 'bank' ? styles.tabActive : ''}`}
            onClick={() => setTab('bank')}
            data-testid="tab-bank"
          >
            📚 Savollar banki
          </button>
          <button
            className={`${styles.tab} ${tab === 'settings' ? styles.tabActive : ''}`}
            onClick={() => setTab('settings')}
            data-testid="tab-settings"
          >
            ⚙️ Sozlamalar
          </button>
          <button
            className={`${styles.tab} ${tab === 'results' ? styles.tabActive : ''}`}
            onClick={() => setTab('results')}
            data-testid="tab-results"
          >
            📊 Kursant natijalari
          </button>
        </div>

        {tab === 'bank' && <ExamBank level={current.level} exam={current.exam} />}
        {tab === 'settings' && <ExamSettings level={current.level} exam={current.exam} />}
        {tab === 'results' && <ExamResults level={current.level} />}
      </div>
    );
  }

  // ── Darajalar ro'yxati ──
  return (
    <div className="stack">
      <div className={admin.pageHead}>
        <div>
          <h2>🎓 Daraja imtihonlari</h2>
          <div className="small muted">
            Har daraja oxirida yakuniy imtihon. Kursant o‘tmaguncha keyingi daraja ochilmaydi.
          </div>
        </div>
      </div>

      <Card tight>
        <div className="small muted">
          Imtihon savollari <b>bank</b>ga yig‘iladi — istalgancha savol qo‘shishingiz mumkin.
          Har bir kursantga bankdan <b>tasodifiy {100} ta</b> savol tushadi, o‘tish uchun kamida
          <b> 60 tasiga</b> to‘g‘ri javob berishi kerak (sozlamalardan o‘zgartirsa bo‘ladi).
          Bank to‘lmaguncha imtihon ishga tushmaydi va keyingi daraja bloklanmaydi.
        </div>
      </Card>

      <div className={styles.levelGrid}>
        {CEFR_LEVELS.map((level) => {
          const row = rows.find((r) => r.level === level);
          return (
            <LevelCard
              key={level}
              level={level}
              row={row}
              onOpen={() => {
                setSelected(level);
                setTab('bank');
              }}
              onCreate={() => void createExam(level)}
              creating={save.isPending}
            />
          );
        })}
      </div>
    </div>
  );
}

function LevelCard({
  level,
  row,
  onOpen,
  onCreate,
  creating,
}: {
  level: CEFRLevel;
  row: AdminLevelRow | undefined;
  onOpen: () => void;
  onCreate: () => void;
  creating: boolean;
}) {
  const exam = row?.exam ?? null;
  const bankPercent = exam ? Math.min(100, Math.round((exam.bank_size / exam.draw_count) * 100)) : 0;

  return (
    <div className={styles.levelCard} data-testid={`exam-level-${level}`}>
      <div className={styles.levelHead}>
        <span className={`lvl lvl-${level}`}>{level}</span>
        <span className="small muted">
          {row ? `${row.course_count} kurs · ${row.lesson_count} dars` : 'kontent yo‘q'}
        </span>
      </div>

      {exam ? (
        <>
          <div className={styles.bankBar}>
            <div
              className={styles.bankFill}
              style={{ width: `${bankPercent}%`, background: exam.bank_ready ? '#2e9e6b' : undefined }}
            />
          </div>
          <div className={styles.bankText}>
            <b>{exam.bank_size}</b> / {exam.draw_count} savol
            {exam.bank_ready ? (
              <span className="pill pill-green" style={{ marginLeft: 8 }}>
                tayyor
              </span>
            ) : (
              <span className="pill pill-red" style={{ marginLeft: 8 }}>
                to‘lmagan
              </span>
            )}
          </div>
          <div className="small muted">
            {exam.audio_questions > 0 && <>🎧 {exam.audio_questions} ta audio savol · </>}
            {row?.students_attempted ?? 0} kursant topshirgan · {row?.students_passed ?? 0} ta o‘tgan
          </div>
          <Button size="sm" onClick={onOpen} data-testid={`open-exam-${level}`}>
            Boshqarish →
          </Button>
        </>
      ) : (
        <>
          <div className="small muted" style={{ flex: 1 }}>
            Imtihon yaratilmagan. Yaratilmaguncha bu darajadan keyingi bosqich bloklanmaydi.
          </div>
          <Button size="sm" variant="secondary" onClick={onCreate} loading={creating} data-testid={`create-exam-${level}`}>
            + Imtihon yaratish
          </Button>
        </>
      )}
    </div>
  );
}
