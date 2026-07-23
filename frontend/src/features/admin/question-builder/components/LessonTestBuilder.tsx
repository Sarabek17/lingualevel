import { useState } from 'react';
import { Button, Card, toast } from '@/shared/ui';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { Lesson, UUID } from '@/shared/api/types';
import { useCreateTest, useAttachQuestions } from '../api/questionApi';
import { QuestionForm } from './QuestionForm';

const lessonTestKey = (lessonId: string) => `et.lessonTest.${lessonId}`;

/**
 * Dars uchun test + savollarni quradi.
 * Backendda test<->dars bog'lanishini qaytaruvchi endpoint yo'qligi sabab,
 * yaratilgan test ID sini localStorage'ga yozamiz (et.lessonTest.<lessonId>) —
 * shunda kursant dars sahifasida "Mashqni boshlash" avtomatik shu testni ochadi.
 */
export function LessonTestBuilder({ lesson }: { lesson: Lesson }) {
  const existing = localStorage.getItem(lessonTestKey(lesson.id));
  const [testId, setTestId] = useState<UUID | null>(existing);
  const [title, setTitle] = useState(`${lesson.title} — mashq`);
  const [passThreshold, setPassThreshold] = useState(lesson.pass_threshold);
  const [timeLimit, setTimeLimit] = useState<number | ''>('');
  const [addedQuestions, setAddedQuestions] = useState<{ id: UUID; prompt: string }[]>([]);

  const createTest = useCreateTest();
  const attach = useAttachQuestions();

  const doCreateTest = async () => {
    try {
      const test = await createTest.mutateAsync({
        title: title.trim(),
        kind: lesson.is_checkpoint ? 'checkpoint' : 'lesson_exercise',
        lesson_id: lesson.id,
        pass_threshold: passThreshold,
        time_limit_seconds: timeLimit === '' ? null : Number(timeLimit),
        max_attempts: null,
        shuffle_questions: true,
        draw_count: null,
      });
      setTestId(test.id);
      localStorage.setItem(lessonTestKey(lesson.id), test.id);
      toast.success('Test yaratildi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const onQuestionCreated = async (questionId: UUID, prompt: string) => {
    if (!testId) return;
    try {
      await attach.mutateAsync({ testId, questionIds: [questionId] });
      setAddedQuestions((prev) => [...prev, { id: questionId, prompt }]);
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  if (!testId) {
    return (
      <Card>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>🧩 Dars mashqi (test) yaratish</h3>
        <div className="stack-sm">
          <div className="field">
            <label>Test nomi</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="row">
            <div className="field grow">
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
            <div className="field grow">
              <label>Vaqt limiti (soniya, ixtiyoriy)</label>
              <input
                className="input"
                type="number"
                min={0}
                value={timeLimit}
                onChange={(e) => setTimeLimit(e.target.value === '' ? '' : Number(e.target.value))}
              />
            </div>
          </div>
          <Button onClick={doCreateTest} loading={createTest.isPending}>
            Test yaratish
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="stack">
      <Card tight>
        <div className="row-between wrap">
          <div>
            <span className="strong">✅ Test tayyor</span>
            <div className="small muted mono">test id: {testId}</div>
          </div>
          <span className="pill pill-primary">{addedQuestions.length} ta savol</span>
        </div>
        <div className="small muted" style={{ marginTop: 8 }}>
          Kursant dars sahifasida “Mashqni boshlash” tugmasi shu testni ochadi (shu brauzerda).
          Sinov havolasi: <span className="mono">/lesson/{lesson.id}?test={testId}</span>
        </div>
      </Card>

      {addedQuestions.length > 0 && (
        <Card tight>
          <div className="strong small" style={{ marginBottom: 8 }}>
            Qo‘shilgan savollar:
          </div>
          <ol style={{ marginLeft: '1.2em' }}>
            {addedQuestions.map((q) => (
              <li key={q.id} className="small muted">
                {q.prompt}
              </li>
            ))}
          </ol>
        </Card>
      )}

      <QuestionForm onCreated={onQuestionCreated} />
    </div>
  );
}
