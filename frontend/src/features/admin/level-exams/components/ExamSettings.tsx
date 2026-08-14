import { useState } from 'react';
import { Button, Card, toast } from '@/shared/ui';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { CEFRLevel, ExamConfig } from '@/shared/api/types';
import { useDeleteExam, useSaveExamConfig } from '@/features/level-exam/api/examApi';

/** Imtihon sozlamalari: nechta savol tushadi, o'tish bali, vaqt, urinishlar. */
export function ExamSettings({ level, exam }: { level: CEFRLevel; exam: ExamConfig }) {
  const save = useSaveExamConfig();
  const del = useDeleteExam();
  const [title, setTitle] = useState(exam.title);
  const [drawCount, setDrawCount] = useState(exam.draw_count);
  const [passThreshold, setPassThreshold] = useState(exam.pass_threshold);
  const [minutes, setMinutes] = useState<number | ''>(
    exam.time_limit_seconds ? Math.round(exam.time_limit_seconds / 60) : '',
  );
  const [maxAttempts, setMaxAttempts] = useState<number | ''>(exam.max_attempts ?? '');
  const [shuffle, setShuffle] = useState(exam.shuffle_questions);

  const needed = Math.ceil((drawCount * passThreshold) / 100);

  const removeExam = async () => {
    const ok = window.confirm(
      `${level} daraja imtihoni va uning sozlamalari o‘chirilsinmi?\n` +
        `Savollar banki ham olib tashlanadi. Bu darajadan keyingi bosqich bloklanmay qoladi.`,
    );
    if (!ok) return;
    try {
      await del.mutateAsync(level);
      toast.success('Imtihon o‘chirildi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const submit = async () => {
    try {
      await save.mutateAsync({
        level,
        config: {
          title: title.trim() || null,
          draw_count: drawCount,
          pass_threshold: passThreshold,
          time_limit_seconds: minutes === '' ? null : Number(minutes) * 60,
          max_attempts: maxAttempts === '' ? null : Number(maxAttempts),
          shuffle_questions: shuffle,
        },
      });
      toast.success('Sozlamalar saqlandi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  return (
    <Card>
      <div className="stack-sm" style={{ maxWidth: 620 }}>
        <div className="field">
          <label>Imtihon nomi</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="row wrap">
          <div className="field grow">
            <label>Nechta savol tushsin</label>
            <input
              className="input"
              type="number"
              min={1}
              max={500}
              value={drawCount}
              data-testid="exam-draw-count"
              onChange={(e) => setDrawCount(Number(e.target.value))}
            />
          </div>
          <div className="field grow">
            <label>O‘tish bali (%)</label>
            <input
              className="input"
              type="number"
              min={1}
              max={100}
              value={passThreshold}
              data-testid="exam-pass-threshold"
              onChange={(e) => setPassThreshold(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="pill pill-primary" style={{ alignSelf: 'flex-start' }}>
          Kursant {drawCount} tadan kamida <b>&nbsp;{needed} tasiga&nbsp;</b> to‘g‘ri javob berishi
          kerak
        </div>

        <div className="row wrap">
          <div className="field grow">
            <label>Vaqt chegarasi (daqiqa, bo‘sh = cheksiz)</label>
            <input
              className="input"
              type="number"
              min={1}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value === '' ? '' : Number(e.target.value))}
            />
          </div>
          <div className="field grow">
            <label>Urinishlar soni (bo‘sh = cheksiz)</label>
            <input
              className="input"
              type="number"
              min={1}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(e.target.value === '' ? '' : Number(e.target.value))}
            />
          </div>
        </div>

        <label className="row" style={{ gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} />
          <span>Savollar tartibini aralashtirish</span>
        </label>

        <div className="small muted">
          Bankda hozir <b>{exam.bank_size}</b> ta savol bor.
          {exam.bank_size < drawCount
            ? ` Imtihon ishlashi uchun yana ${drawCount - exam.bank_size} ta savol kerak.`
            : ' Imtihon tayyor.'}
        </div>

        <div className="row wrap" style={{ gap: 12 }}>
          <Button onClick={submit} loading={save.isPending} data-testid="save-exam-settings">
            Saqlash
          </Button>
          <Button
            variant="danger"
            onClick={() => void removeExam()}
            loading={del.isPending}
            data-testid="delete-exam"
          >
            Imtihonni o‘chirish
          </Button>
        </div>
        <div className="small muted">
          O‘chirilsa bu daraja keyingi bosqichni bloklamaydi; topshirilgan urinishlar tarixi
          bazada saqlanib qoladi.
        </div>
      </div>
    </Card>
  );
}
