import { useState } from 'react';
import { Card, CenteredSpinner, Modal } from '@/shared/ui';
import { AudioPlayer } from '@/shared/media';
import { formatDate } from '@/shared/lib/format';
import type { AttemptAnswerDetail, CEFRLevel, UUID } from '@/shared/api/types';
import {
  useExamAttemptDetail,
  useExamAttempts,
  useExamResults,
} from '@/features/level-exam/api/examApi';
import styles from './exams.module.css';
import admin from '../../admin.module.css';

/** Kursant natijalari: kesimlar + urinishlar jurnali + savol-javob tafsiloti. */
export function ExamResults({ level }: { level: CEFRLevel }) {
  const results = useExamResults(level);
  const attempts = useExamAttempts(level, 1, 50);
  const [openAttempt, setOpenAttempt] = useState<UUID | null>(null);

  if (results.isLoading || attempts.isLoading) return <CenteredSpinner />;

  const rows = results.data ?? [];
  const log = attempts.data?.items ?? [];

  if (rows.length === 0) {
    return (
      <Card>
        <div className="text-center muted">
          Hali hech kim bu imtihonni topshirmagan. Kursant darajaning barcha darslarini
          tugatgach imtihon unga ochiladi.
        </div>
      </Card>
    );
  }

  const passed = rows.filter((r) => r.passed).length;

  return (
    <div className="stack">
      <div className={admin.statGrid}>
        <Card tight>
          <div className="small muted">Topshirgan kursantlar</div>
          <div className="stat-value">{rows.length}</div>
        </Card>
        <Card tight>
          <div className="small muted">O‘tganlar</div>
          <div className="stat-value" style={{ color: '#2e9e6b' }}>
            {passed}
          </div>
        </Card>
        <Card tight>
          <div className="small muted">O‘tmaganlar</div>
          <div className="stat-value" style={{ color: '#c2410c' }}>
            {rows.length - passed}
          </div>
        </Card>
        <Card tight>
          <div className="small muted">Jami urinishlar</div>
          <div className="stat-value">{attempts.data?.total ?? 0}</div>
        </Card>
      </div>

      <div className={admin.tableWrap}>
        <table className={admin.table} data-testid="exam-results-table">
          <thead>
            <tr>
              <th>Kursant</th>
              <th>Login</th>
              <th>Urinish</th>
              <th>Eng yaxshi natija</th>
              <th>Holat</th>
              <th>Oxirgi topshirish</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.user_id}>
                <td className="strong">{r.full_name}</td>
                <td className="mono small">{r.username}</td>
                <td>{r.attempts}</td>
                <td>
                  <b>{r.correct_best}</b> ta to‘g‘ri · {r.best_score}%
                </td>
                <td>
                  {r.passed ? (
                    <span className="pill pill-green">o‘tdi</span>
                  ) : (
                    <span className="pill pill-red">o‘tmadi</span>
                  )}
                </td>
                <td className="small muted">{formatDate(r.last_attempt_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Card tight>
        <div className="strong" style={{ marginBottom: 10 }}>
          Urinishlar jurnali
        </div>
        <div className={admin.tableWrap}>
          <table className={admin.table}>
            <thead>
              <tr>
                <th>Sana</th>
                <th>Kursant</th>
                <th>Natija</th>
                <th>Holat</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {log.map((a) => (
                <tr key={a.attempt_id}>
                  <td className="small muted">{formatDate(a.created_at)}</td>
                  <td>{a.full_name}</td>
                  <td>
                    {a.correct_count} / {a.question_count} · {a.score_percent}%
                  </td>
                  <td>
                    {a.passed ? (
                      <span className="pill pill-green">o‘tdi</span>
                    ) : (
                      <span className="pill pill-red">o‘tmadi</span>
                    )}
                  </td>
                  <td className={admin.rowActions}>
                    <button
                      className="btn btn-sm btn-ghost"
                      onClick={() => setOpenAttempt(a.attempt_id)}
                      data-testid="open-attempt"
                    >
                      Tafsilot
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {openAttempt && <AttemptDetailModal attemptId={openAttempt} onClose={() => setOpenAttempt(null)} />}
    </div>
  );
}

function AttemptDetailModal({ attemptId, onClose }: { attemptId: UUID; onClose: () => void }) {
  const detail = useExamAttemptDetail(attemptId);
  const [onlyWrong, setOnlyWrong] = useState(false);

  const answers = detail.data?.answers ?? [];
  const shown = onlyWrong ? answers.filter((a) => a.is_correct === false) : answers;

  return (
    <Modal
      open
      title={detail.data ? `${detail.data.full_name} — ${detail.data.title}` : 'Urinish'}
      onClose={onClose}
      maxWidth={860}
    >
      {detail.isLoading || !detail.data ? (
        <CenteredSpinner />
      ) : (
        <div className="stack-sm">
          <div className="row wrap" style={{ gap: 10 }}>
            <span className="pill pill-primary">
              {detail.data.correct_count} / {detail.data.question_count} to‘g‘ri
            </span>
            <span className="pill">{detail.data.score_percent}%</span>
            <span className={detail.data.passed ? 'pill pill-green' : 'pill pill-red'}>
              {detail.data.passed ? 'o‘tdi' : 'o‘tmadi'} (o‘tish bali {detail.data.pass_threshold}%)
            </span>
            <span className="small muted">{formatDate(detail.data.created_at)}</span>
          </div>

          <label className="row" style={{ gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
            <span className="small">Faqat xato javoblar</span>
          </label>

          <div style={{ maxHeight: '58vh', overflowY: 'auto' }}>
            {shown.map((a, i) => (
              <AnswerRow key={a.question_id} answer={a} index={i + 1} />
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

function AnswerRow({ answer, index }: { answer: AttemptAnswerDetail; index: number }) {
  return (
    <div className={styles.answerRow}>
      <div className={styles.answerMark}>
        {answer.is_correct === null ? '⏳' : answer.is_correct ? '✅' : '❌'}
      </div>
      <div className={styles.answerBody}>
        <div>
          <b>{index}.</b> {answer.prompt}
        </div>
        {answer.media_id && (
          <div style={{ margin: '6px 0' }}>
            <AudioPlayer mediaId={answer.media_id} />
          </div>
        )}
        <div className={styles.answerMeta}>
          Javobi: <code>{describe(answer.response)}</code>
        </div>
        {answer.is_correct === false && (
          <div className={styles.answerMeta}>
            To‘g‘ri javob: <code>{describe(answer.correct_payload)}</code>
          </div>
        )}
      </div>
      <div className="small muted" style={{ whiteSpace: 'nowrap' }}>
        {answer.points_awarded} / {answer.max_points}
      </div>
    </div>
  );
}

/** Javob/payload obyektini o'qishga qulay qatorga aylantiradi. */
function describe(value: Record<string, unknown>): string {
  if (!value || Object.keys(value).length === 0) return 'javob berilmagan';

  if ('answer' in value) return value.answer === true ? 'To‘g‘ri' : 'Noto‘g‘ri';

  if (Array.isArray(value.correct_option_ids) && Array.isArray(value.options)) {
    const options = value.options as { id: string; text: string }[];
    const ids = value.correct_option_ids as string[];
    return options
      .filter((o) => ids.includes(o.id))
      .map((o) => o.text)
      .join(', ');
  }
  if (Array.isArray(value.selected_option_ids)) {
    return (value.selected_option_ids as string[]).join(', ') || 'javob berilmagan';
  }
  if (value.answers && typeof value.answers === 'object') {
    return Object.values(value.answers as Record<string, string>).join(' | ');
  }
  if (value.matches && typeof value.matches === 'object') {
    return Object.entries(value.matches as Record<string, string>)
      .map(([k, v]) => `${k}→${v}`)
      .join(', ');
  }
  if (Array.isArray(value.order)) return (value.order as string[]).join(' → ');

  return JSON.stringify(value);
}
