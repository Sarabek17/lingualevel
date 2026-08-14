import { useState } from 'react';
import { Button, Card, CenteredSpinner, Modal, toast } from '@/shared/ui';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { CEFRLevel, ExamConfig, QuestionCreate, UUID } from '@/shared/api/types';
import { QuestionForm } from '@/features/admin/question-builder/components/QuestionForm';
import {
  useAddBankQuestion,
  useBulkAddQuestions,
  useDeleteBankQuestion,
  useExamBank,
} from '@/features/level-exam/api/examApi';
import { AIKEN_SAMPLE, parseQuestions } from '@/features/level-exam/model/parseQuestions';
import styles from './exams.module.css';

const PAGE_SIZE = 20;

const TYPE_LABELS: Record<string, string> = {
  mcq_single: 'Bitta javobli',
  mcq_multi: 'Ko‘p javobli',
  true_false: 'To‘g‘ri/Noto‘g‘ri',
  gap_fill: 'Bo‘sh joy',
  matching: 'Moslashtirish',
  ordering: 'Tartiblash',
};

/** Savollar banki — ro'yxat, bitta savol qo'shish, ommaviy yuklash, o'chirish. */
export function ExamBank({ level, exam }: { level: CEFRLevel; exam: ExamConfig }) {
  const [page, setPage] = useState(1);
  const bank = useExamBank(level, page, PAGE_SIZE);
  const addOne = useAddBankQuestion();
  const remove = useDeleteBankQuestion();
  const [showImport, setShowImport] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const pages = bank.data ? Math.max(1, Math.ceil(bank.data.total / PAGE_SIZE)) : 1;
  const missing = Math.max(0, exam.draw_count - exam.bank_size);

  const deleteQuestion = async (questionId: UUID) => {
    try {
      await remove.mutateAsync({ level, questionId });
      toast.success('Savol bankdan olib tashlandi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  return (
    <div className="stack">
      <Card tight>
        <div className={styles.bankHead}>
          <div>
            <div className="strong">
              Bankda {exam.bank_size} ta savol
              {exam.bank_ready ? (
                <span className="pill pill-green" style={{ marginLeft: 8 }}>
                  imtihon tayyor
                </span>
              ) : (
                <span className="pill pill-red" style={{ marginLeft: 8 }}>
                  yana {missing} ta kerak
                </span>
              )}
            </div>
            <div className="small muted">
              Imtihonda {exam.draw_count} tasi tasodifiy tushadi
              {exam.audio_questions > 0 && ` · 🎧 ${exam.audio_questions} ta audioli savol`}
            </div>
          </div>
          <div className="row">
            <Button variant="secondary" onClick={() => setShowImport(true)} data-testid="open-bulk-import">
              ⬆ Ommaviy yuklash
            </Button>
            <Button onClick={() => setShowForm((v) => !v)} data-testid="toggle-question-form">
              {showForm ? 'Formani yopish' : '+ Savol qo‘shish'}
            </Button>
          </div>
        </div>
      </Card>

      {showForm && (
        <QuestionForm
          submitLabel="+ Bankka qo‘shish"
          createQuestion={async (body: QuestionCreate) =>
            (await addOne.mutateAsync({ level, question: body })) as { id: UUID }
          }
          onCreated={() => setPage(1)}
        />
      )}

      {bank.isLoading ? (
        <CenteredSpinner />
      ) : !bank.data || bank.data.items.length === 0 ? (
        <Card>
          <div className="text-center muted">
            Bank hali bo‘sh. «Ommaviy yuklash» orqali bir vaqtda yuzlab savol qo‘shishingiz mumkin.
          </div>
        </Card>
      ) : (
        <>
          <div className={styles.qList} data-testid="bank-list">
            {bank.data.items.map((q, i) => (
              <div key={q.id} className={styles.qRow}>
                <div className={styles.qIndex}>{(page - 1) * PAGE_SIZE + i + 1}.</div>
                <div className={styles.qBody}>
                  <div className={styles.qPrompt}>{q.prompt}</div>
                  <div className={styles.qMeta}>
                    <span className="pill">{TYPE_LABELS[q.type] ?? q.type}</span>
                    {q.media_id && <span className="pill pill-primary">🎧 audio</span>}
                    {q.topic_tag && <span>#{q.topic_tag}</span>}
                    <span>{q.points} ball</span>
                  </div>
                </div>
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => void deleteQuestion(q.id)}
                  title="Bankdan olib tashlash"
                >
                  🗑
                </button>
              </div>
            ))}
          </div>

          {pages > 1 && (
            <div className={styles.pager}>
              <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                ← Oldingi
              </Button>
              <span className="small muted">
                {page} / {pages}
              </span>
              <Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                Keyingi →
              </Button>
            </div>
          )}
        </>
      )}

      {showImport && (
        <BulkImportModal level={level} onClose={() => setShowImport(false)} onDone={() => setPage(1)} />
      )}
    </div>
  );
}

/** Ommaviy yuklash oynasi — Aiken matni yoki JSON. */
function BulkImportModal({
  level,
  onClose,
  onDone,
}: {
  level: CEFRLevel;
  onClose: () => void;
  onDone: () => void;
}) {
  const [text, setText] = useState('');
  const bulk = useBulkAddQuestions();
  const parsed = parseQuestions(text);

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setText(await file.text());
  };

  const upload = async () => {
    if (parsed.questions.length === 0) {
      toast.error('Yuklash uchun savol topilmadi');
      return;
    }
    try {
      const result = await bulk.mutateAsync({ level, questions: parsed.questions });
      toast.success(`${result.created} ta savol qo‘shildi (bankda ${result.bank_size} ta)`);
      if (result.skipped.length > 0) {
        toast.error(`${result.skipped.length} ta savol qabul qilinmadi`);
      }
      onDone();
      onClose();
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  return (
    <Modal open title={`${level} — savollarni ommaviy yuklash`} onClose={onClose} maxWidth={900}>
      <div className={styles.importGrid}>
        <div className="stack-sm">
          <div className="field">
            <label>Savollar matni (Aiken formati) yoki JSON</label>
            <textarea
              className={`textarea ${styles.importArea}`}
              value={text}
              placeholder={AIKEN_SAMPLE}
              data-testid="bulk-text"
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="row wrap">
            <input
              type="file"
              accept=".txt,.json,text/plain,application/json"
              data-testid="bulk-file"
              onChange={(e) => void readFile(e.target.files?.[0])}
            />
            <Button size="sm" variant="ghost" onClick={() => setText(AIKEN_SAMPLE)}>
              Namunani qo‘yish
            </Button>
          </div>
          <div className="small muted">
            <b>Aiken formati:</b> savol matni, keyin <code>A. variant</code> qatorlari, oxirida{' '}
            <code>ANSWER: B</code>. Savollar bo‘sh qator bilan ajratiladi. Bir nechta to‘g‘ri javob:{' '}
            <code>ANSWER: A, C</code>. To‘g‘ri/Noto‘g‘ri savoli uchun variantlarsiz{' '}
            <code>ANSWER: TRUE</code>. Audio qo‘shish uchun savolni yuklagach «+ Savol qo‘shish»
            formasidan foydalaning.
          </div>
        </div>

        <div className="stack-sm">
          <div className="strong">
            Tayyor: {parsed.questions.length} ta savol
            {parsed.errors.length > 0 && (
              <span className="pill pill-red" style={{ marginLeft: 8 }}>
                {parsed.errors.length} ta ogohlantirish
              </span>
            )}
          </div>
          <div className={styles.preview} data-testid="bulk-preview">
            {parsed.questions.length === 0 && parsed.errors.length === 0 && (
              <span className="muted">Matn kiriting — bu yerda tahlil ko‘rinadi.</span>
            )}
            {parsed.questions.map((q, i) => (
              <div key={i} className={styles.previewItem}>
                <b>{i + 1}.</b> {q.prompt}{' '}
                <span className="small muted">({TYPE_LABELS[q.type] ?? q.type})</span>
              </div>
            ))}
            {parsed.errors.map((err, i) => (
              <div key={`e${i}`} className={styles.previewItem} style={{ color: 'var(--c-danger, #b91c1c)' }}>
                ⚠ {err}
              </div>
            ))}
          </div>
          <Button
            onClick={upload}
            loading={bulk.isPending}
            disabled={parsed.questions.length === 0}
            data-testid="bulk-upload"
          >
            {parsed.questions.length} ta savolni bankka yuklash
          </Button>
        </div>
      </div>
    </Modal>
  );
}
