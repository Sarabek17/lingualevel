import type { CSSProperties } from 'react';
import type { AttemptResult as AttemptResultType, QuestionPublic } from '@/shared/api/types';
import { StarRating } from '@/shared/ui';
import { Confetti } from '@/shared/ui/Confetti';
import { useCountUp } from '@/shared/hooks/useCountUp';
import { t } from '@/app/i18n';

interface AttemptResultProps {
  result: AttemptResultType;
  questions: QuestionPublic[];
  onBackToPath: () => void;
  onRetry: () => void;
}

/** Dizayn 13 — dars tugadi (qorong'i gradient + statistika), 1:1. */
export function AttemptResult({ result, questions, onBackToPath, onRetry }: AttemptResultProps) {
  const prog = result.progression;
  const levelExam = prog?.level_exam ?? null;
  const promptById = new Map(questions.map((q) => [q.id, q.prompt]));
  const correct = result.results.filter((r) => r.is_correct).length;
  const scoreShown = useCountUp(result.score_percent, 900);
  const xpShown = useCountUp(prog?.xp_gained ?? levelExam?.xp_gained ?? 0, 900);

  return (
    <div style={wrap}>
      <Confetti burst={result.passed} count={170} />
      <div className="stagger" style={{ width: 560, maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
        <div className="animate-bounce-in" style={{ ...trophy, background: result.passed ? 'linear-gradient(135deg,#de9a2e,#f4c55e)' : 'linear-gradient(135deg,#0f766e,#5fc3b8)' }}>
          {result.passed ? '🏆' : '💪'}
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#fff' }}>
            {levelExam
              ? result.passed
                ? `${levelExam.level} daraja imtihonidan o‘tdingiz!`
                : 'Imtihon topshirilmadi'
              : result.passed
                ? 'Dars tugatildi!'
                : 'Yana urinib ko‘ring'}
          </div>
          <div style={{ fontSize: 15, color: '#a6ded6', marginTop: 6 }}>
            {correct} / {result.results.length} savol to‘g‘ri
          </div>
        </div>

        {/* Statistika kartalari */}
        <div style={{ display: 'flex', gap: 14, width: '100%' }}>
          <StatCard value={`+${xpShown}`} label="XP olindi" color="#f4c55e" />
          <StatCard value={`${scoreShown}%`} label="Aniqlik" color="#34D399" />
          <StatCard value={`${result.stars}★`} label="Yulduz" color="#fff" />
        </div>

        {/* Yulduzlar + savol tahlili */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#5b6a66' }}>Natija</div>
            <StarRating value={result.stars} max={3} size={26} animate />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14, maxHeight: 200, overflowY: 'auto' }}>
            {result.results.map((r, i) => (
              <div key={r.question_id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13 }}>
                <span>{r.is_correct === null ? '⏳' : r.is_correct ? '✅' : '❌'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: '#23302e' }}>{i + 1}. {promptById.get(r.question_id) ?? ''}</div>
                  <div style={{ color: '#5b6a66' }}>{r.points_awarded} / {r.max_points} ball</div>
                </div>
              </div>
            ))}
          </div>

          {prog?.unlocked_lesson_id && (
            <div style={{ marginTop: 16, background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 12, padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'center', color: '#065F46', fontSize: 13 }}>
              <span>🔓</span><b>{t('exercise.unlockedTitle')}</b> — keyingi dars ochildi!
            </div>
          )}

          {/* Daraja imtihoni yakuni */}
          {levelExam && (
            <div
              data-testid="level-exam-outcome"
              data-passed={levelExam.passed ? 'true' : 'false'}
              style={{
                marginTop: 16,
                background: levelExam.passed ? '#ECFDF5' : '#FEF3C7',
                border: `1px solid ${levelExam.passed ? '#A7F3D0' : '#FDE68A'}`,
                borderRadius: 12,
                padding: '12px 14px',
                color: levelExam.passed ? '#065F46' : '#8a5a12',
                fontSize: 13,
              }}
            >
              {levelExam.passed ? (
                <>
                  <b>🎓 {levelExam.correct_count} / {levelExam.question_count} to‘g‘ri javob</b>
                  {levelExam.unlocked_level ? (
                    <div style={{ marginTop: 4 }}>
                      🔓 <b>{levelExam.unlocked_level}</b> darajasi ochildi — yangi kurslar mavjud!
                    </div>
                  ) : (
                    <div style={{ marginTop: 4 }}>Barcha darajalarni yakunladingiz! 👑</div>
                  )}
                </>
              ) : (
                <>
                  <b>
                    {levelExam.correct_count} / {levelExam.question_count} to‘g‘ri javob
                  </b>
                  <div style={{ marginTop: 4 }}>
                    Keyingi daraja ochilishi uchun kamida {levelExam.correct_needed} ta to‘g‘ri
                    javob kerak. Darslarni takrorlab, qayta urinib ko‘ring.
                  </div>
                </>
              )}
            </div>
          )}

          {prog?.new_badges && prog.new_badges.length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {prog.new_badges.map((b) => (
                <div key={b.code} className="pill pill-gold" style={{ padding: '10px 16px', justifyContent: 'center' }}>
                  {b.icon || '🏅'} {t('gamification.newBadge')} — {b.title}
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 12, width: '100%' }}>
          {!result.passed && (
            <button style={ghostBtn} onClick={onRetry}>↺ {t('exercise.tryAgain')}</button>
          )}
          <button style={primaryBtn} onClick={onBackToPath}>{t('exercise.backToPath')} →</button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <div style={{ flex: 1, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)', borderRadius: 16, padding: 18, textAlign: 'center' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 12, color: '#a6ded6', marginTop: 2 }}>{label}</div>
    </div>
  );
}

const wrap: CSSProperties = {
  background: 'linear-gradient(180deg,#08302e,#0a5450 60%,#12817b)',
  borderRadius: 16,
  minHeight: '72vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 40,
  margin: '-16px -32px',
  position: 'relative',
  overflow: 'hidden',
};
const trophy: CSSProperties = {
  width: 88, height: 88, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 40, boxShadow: '0 0 0 10px rgba(251,191,36,.2),0 0 0 22px rgba(251,191,36,.08)',
};
const ghostBtn: CSSProperties = { flex: 1, padding: 14, borderRadius: 12, border: '1px solid rgba(255,255,255,.35)', background: 'transparent', color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer' };
const primaryBtn: CSSProperties = { flex: 2, padding: 14, borderRadius: 12, border: 'none', background: '#fff', color: '#0a5450', fontWeight: 700, fontSize: 15, cursor: 'pointer', boxShadow: '0 8px 24px rgba(0,0,0,.3)' };
