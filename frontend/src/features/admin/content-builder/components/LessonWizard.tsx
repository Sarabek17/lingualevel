/** Dars ustaxonasi (wizard) — o'qituvchi 3 qadamda to'liq dars yaratadi:
 *  1) nom + ko'nikma turi  2) tur bo'yicha kontent shabloni (+ ixtiyoriy o'yin)
 *  3) test (lug'atdan avto-viktorina yoki keyin qo'lda) → e'lon qilish.
 *  Natijada roadmap (o'quv yo'li) ketma-ketligi avtomatik hosil bo'ladi. */
import { useMemo, useState } from 'react';
import { Button, Modal, toast } from '@/shared/ui';
import { SKILL_ICONS, SKILL_LABELS } from '@/shared/lib/constants';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { QuestionCreate, SectionIn, SkillType, UUID } from '@/shared/api/types';
import { shuffle } from '@/features/games/model/types';
import { useCreateQuestion, useCreateTest, useAttachQuestions } from '@/features/admin/question-builder/api/questionApi';
import { useAddSection, useCreateLesson, useSetLessonStatus } from '../api/contentApi';
import { buildGamePayload, EMPTY_GAME_SOURCE, GameEditor, parsePairs, type GameSource } from './GameEditor';

const SKILLS: SkillType[] = ['listening', 'reading', 'writing', 'speaking', 'grammar', 'vocabulary', 'mixed'];

const SKILL_HINTS: Record<SkillType, string> = {
  listening: 'Audio + transkript — kursant tinglab tushunadi',
  reading: "Matn beriladi — o'qib tushunish",
  writing: "Insho topshirig'i — AI + o'qituvchi baholaydi",
  speaking: "Og'zaki topshiriq — mikrofon orqali",
  grammar: "Qoida tushuntiriladi, mashq bilan mustahkamlanadi",
  vocabulary: "So'z ro'yxati — jadval + o'yin + viktorina avtomatik",
  mixed: "Aralash — istalgan bo'limlarni birlashtiring",
};

interface Props {
  moduleId: UUID;
  existingCount: number;
  onClose: () => void;
  onCreated: (lessonId: UUID) => void;
}

type Step = 1 | 2 | 3;

export function LessonWizard({ moduleId, existingCount, onClose, onCreated }: Props) {
  const [step, setStep] = useState<Step>(1);

  // 1-qadam
  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState<SkillType>('vocabulary');
  const [isCheckpoint, setIsCheckpoint] = useState(false);
  const [xp, setXp] = useState(15);
  const [threshold, setThreshold] = useState(60);

  // 2-qadam — kontent
  const [intro, setIntro] = useState('');
  const [mainText, setMainText] = useState(''); // reading/grammar matni
  const [mediaId, setMediaId] = useState('');
  const [transcript, setTranscript] = useState('');
  const [prompt, setPrompt] = useState('');
  const [reference, setReference] = useState('');
  const [vocabSource, setVocabSource] = useState('');
  const [withGame, setWithGame] = useState(false);
  const [game, setGame] = useState<GameSource>(EMPTY_GAME_SOURCE);

  // 3-qadam — test
  const [autoQuiz, setAutoQuiz] = useState(true);
  const [quizCount, setQuizCount] = useState(5);
  const [publish, setPublish] = useState(true);
  const [creating, setCreating] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');

  const createLesson = useCreateLesson();
  const addSection = useAddSection();
  const setStatus = useSetLessonStatus();
  const createQuestion = useCreateQuestion();
  const createTest = useCreateTest();
  const attachQuestions = useAttachQuestions();

  // Lug'at manbasi — avto-viktorina va o'yin uchun juftliklar
  const vocabPairs = useMemo(() => parsePairs(vocabSource), [vocabSource]);
  const gamePairs = useMemo(
    () => (withGame ? parsePairs(game.source) : []),
    [withGame, game.source],
  );
  const quizPairs = vocabPairs.length >= 4 ? vocabPairs : gamePairs;
  const canAutoQuiz = quizPairs.length >= 4;

  // Lug'at kiritilsa o'yin manbasini avtomatik to'ldirish
  const enableGame = (on: boolean) => {
    setWithGame(on);
    if (on && !game.source.trim() && vocabSource.trim()) {
      setGame({ ...game, source: vocabSource });
    }
  };

  const validateStep2 = (): string | null => {
    if (skill === 'listening' && !mediaId.trim()) return 'Audio media ID kiriting';
    if (skill === 'reading' && !mainText.trim()) return "O'qish matnini kiriting";
    if (skill === 'grammar' && !mainText.trim()) return 'Qoida matnini kiriting';
    if (skill === 'writing' && !prompt.trim()) return "Insho topshirig'ini kiriting";
    if (skill === 'speaking' && !prompt.trim()) return "Og'zaki topshiriqni kiriting";
    if (skill === 'vocabulary' && vocabPairs.length < 3)
      return "Kamida 3 ta so'z jufti kiriting (en = uz)";
    if (withGame && !buildGamePayload(game)) return "O'yin manbasi yetarli emas";
    return null;
  };

  /** Bo'limlar ro'yxatini tur bo'yicha yig'adi (shablon). */
  const buildSections = (): SectionIn[] => {
    const sections: SectionIn[] = [];
    let order = 1;
    if (intro.trim()) {
      sections.push({ type: 'text', order_index: order++, body: intro.trim() });
    }
    if (skill === 'listening') {
      sections.push({
        type: 'audio',
        order_index: order++,
        body: '',
        media_id: mediaId.trim() as UUID,
        transcript: transcript.trim() || null,
      });
    }
    if (skill === 'reading' || skill === 'grammar') {
      sections.push({ type: 'text', order_index: order++, body: mainText.trim() });
    }
    if (skill === 'writing') {
      sections.push({ type: 'writing', order_index: order++, body: prompt.trim() });
    }
    if (skill === 'speaking') {
      sections.push({
        type: 'speaking',
        order_index: order++,
        body: prompt.trim(),
        transcript: reference.trim() || null,
      });
    }
    if (skill === 'vocabulary' && vocabPairs.length > 0) {
      // So'z ro'yxati — chiroyli markdown jadval
      const rows = vocabPairs.map((p) => `| **${p.en}** | ${p.uz} |`).join('\n');
      sections.push({
        type: 'text',
        order_index: order++,
        body: `## 📚 Yangi so'zlar\n\n| Inglizcha | Tarjima |\n| --- | --- |\n${rows}`,
      });
      // Lug'at darsi doim o'yin bilan — manba bo'lsa
      if (!withGame && vocabPairs.length >= 3) {
        sections.push({
          type: 'game',
          order_index: order++,
          body: '',
          payload: buildGamePayload({
            gameType: 'word_match',
            source: vocabSource,
            secondsPerQuestion: 10,
          }) as unknown as Record<string, unknown>,
        });
      }
    }
    if (withGame) {
      sections.push({
        type: 'game',
        order_index: order++,
        body: '',
        payload: buildGamePayload(game) as unknown as Record<string, unknown>,
      });
    }
    return sections;
  };

  /** Juftliklardan mcq_single savollar yasaydi (4 variant). */
  const buildQuizQuestions = (): QuestionCreate[] => {
    const source = shuffle(quizPairs).slice(0, quizCount);
    return source.map((pair) => {
      const wrong = shuffle(quizPairs.filter((p) => p.uz !== pair.uz))
        .slice(0, 3)
        .map((p) => p.uz);
      const options = shuffle([pair.uz, ...wrong]).map((text, i) => ({
        id: String.fromCharCode(97 + i),
        text,
      }));
      const correct = options.find((o) => o.text === pair.uz)!;
      return {
        type: 'mcq_single' as const,
        prompt: `"${pair.en}" so'zining tarjimasi qaysi?`,
        payload: { options, correct_option_ids: [correct.id] },
        points: 1,
        topic_tag: 'vocabulary',
        explanation: `${pair.en} = ${pair.uz}`,
      };
    });
  };

  const finish = async () => {
    const err = validateStep2();
    if (err) {
      toast.error(err);
      setStep(2);
      return;
    }
    if (!title.trim()) {
      toast.error('Dars nomini kiriting');
      setStep(1);
      return;
    }
    setCreating(true);
    try {
      setProgressMsg('Dars yaratilmoqda...');
      const lesson = await createLesson.mutateAsync({
        moduleId,
        payload: {
          title: title.trim(),
          skill,
          order_index: existingCount + 1,
          is_checkpoint: isCheckpoint,
          pass_threshold: threshold,
          xp_reward: xp,
        },
      });

      const sections = buildSections();
      for (const [i, s] of sections.entries()) {
        setProgressMsg(`Bo'limlar qo'shilmoqda... (${i + 1}/${sections.length})`);
        await addSection.mutateAsync({ lessonId: lesson.id, payload: s });
      }

      if (autoQuiz && canAutoQuiz) {
        const questions = buildQuizQuestions();
        const ids: UUID[] = [];
        for (const [i, q] of questions.entries()) {
          setProgressMsg(`Viktorina savollari... (${i + 1}/${questions.length})`);
          const created = await createQuestion.mutateAsync(q);
          ids.push(created.id);
        }
        setProgressMsg('Test biriktirilmoqda...');
        const test = await createTest.mutateAsync({
          title: `${title.trim()} — viktorina`,
          kind: isCheckpoint ? 'checkpoint' : 'lesson_exercise',
          lesson_id: lesson.id,
          pass_threshold: threshold,
          shuffle_questions: true,
        });
        await attachQuestions.mutateAsync({ testId: test.id, questionIds: ids });
      }

      if (publish) {
        setProgressMsg("E'lon qilinmoqda...");
        await setStatus.mutateAsync({ id: lesson.id, status: 'published', moduleId });
      }

      toast.success(`🎉 "${title.trim()}" darsi tayyor!`);
      onCreated(lesson.id);
      onClose();
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    } finally {
      setCreating(false);
    }
  };

  const stepDots = (
    <div className="row" style={{ justifyContent: 'center', gap: 8, marginBottom: 'var(--space-4)' }}>
      {[1, 2, 3].map((s) => (
        <div
          key={s}
          style={{
            width: s === step ? 28 : 10,
            height: 10,
            borderRadius: 999,
            background: s <= step ? 'var(--grad-brand-90)' : 'var(--border)',
            transition: 'all 0.3s var(--ease-spring)',
          }}
        />
      ))}
    </div>
  );

  return (
    <Modal open onClose={creating ? () => undefined : onClose} title="🪄 Dars ustaxonasi" maxWidth={760}>
      {stepDots}

      {step === 1 && (
        <div className="stack animate-rise">
          <div className="field">
            <label>Dars nomi</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: Unit 2 — Meeting people"
              autoFocus
            />
          </div>
          <div className="field">
            <label>Dars turi (ko'nikma)</label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                gap: 10,
              }}
            >
              {SKILLS.map((s) => {
                const active = skill === s;
                return (
                  <button
                    key={s}
                    type="button"
                    className="hover-lift"
                    onClick={() => setSkill(s)}
                    style={{
                      padding: '14px 10px',
                      borderRadius: 'var(--radius)',
                      border: `2px solid ${active ? 'var(--c-primary)' : 'var(--border)'}`,
                      background: active ? 'var(--c-primary-soft)' : 'var(--bg-elevated)',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 26 }}>{SKILL_ICONS[s]}</div>
                    <div className="strong small">{SKILL_LABELS[s]}</div>
                    <div className="faint" style={{ fontSize: '0.72rem', marginTop: 4, lineHeight: 1.35 }}>
                      {SKILL_HINTS[s]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="row wrap" style={{ gap: 'var(--space-4)' }}>
            <div className="field" style={{ width: 130 }}>
              <label>XP mukofoti</label>
              <input className="input" type="number" min={0} max={100} value={xp} onChange={(e) => setXp(Number(e.target.value) || 0)} />
            </div>
            <div className="field" style={{ width: 130 }}>
              <label>O'tish bali %</label>
              <input className="input" type="number" min={0} max={100} value={threshold} onChange={(e) => setThreshold(Number(e.target.value) || 0)} />
            </div>
            <label className="row" style={{ gap: 8, marginTop: 22, cursor: 'pointer' }}>
              <input type="checkbox" checked={isCheckpoint} onChange={(e) => setIsCheckpoint(e.target.checked)} />
              <span className="small strong">🏁 Checkpoint (nazorat darsi)</span>
            </label>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button onClick={() => (title.trim() ? setStep(2) : toast.error('Dars nomini kiriting'))}>
              Davom etish →
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="stack animate-rise">
          <div className="row" style={{ gap: 8 }}>
            <span className="pill pill-primary">
              {SKILL_ICONS[skill]} {SKILL_LABELS[skill]}
            </span>
            <span className="pill">{title}</span>
          </div>

          <div className="field">
            <label>Kirish matni (ixtiyoriy — dars boshida ko'rinadi, markdown)</label>
            <textarea
              className="textarea"
              style={{ minHeight: 70 }}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              placeholder="## Salomlashamiz!\nBu darsda siz ..."
            />
          </div>

          {skill === 'listening' && (
            <>
              <div className="field">
                <label>Audio media ID (Media sahifasidan yuklab, ID nusxalang)</label>
                <input className="input mono" value={mediaId} onChange={(e) => setMediaId(e.target.value)} placeholder="media UUID" />
              </div>
              <div className="field">
                <label>Transkript (tinglab bo'lgach ochiladi)</label>
                <textarea className="textarea" style={{ minHeight: 70 }} value={transcript} onChange={(e) => setTranscript(e.target.value)} />
              </div>
            </>
          )}

          {(skill === 'reading' || skill === 'grammar') && (
            <div className="field">
              <label>{skill === 'reading' ? "O'qish matni (markdown)" : 'Grammatika qoidasi (markdown)'}</label>
              <textarea className="textarea" style={{ minHeight: 140 }} value={mainText} onChange={(e) => setMainText(e.target.value)} />
            </div>
          )}

          {skill === 'writing' && (
            <div className="field">
              <label>Insho topshirig'i (prompt)</label>
              <textarea
                className="textarea"
                style={{ minHeight: 90 }}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Masalan: Describe your daily routine. Kamida 60 so'z."
              />
            </div>
          )}

          {skill === 'speaking' && (
            <>
              <div className="field">
                <label>Og'zaki topshiriq (prompt)</label>
                <textarea className="textarea" style={{ minHeight: 70 }} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Masalan: Introduce yourself in 45 seconds." />
              </div>
              <div className="field">
                <label>Namuna matn / reference (ixtiyoriy)</label>
                <textarea className="textarea" style={{ minHeight: 60 }} value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
            </>
          )}

          {skill === 'vocabulary' && (
            <div className="field">
              <label>So'z ro'yxati — har qatorda «inglizcha = tarjima»</label>
              <textarea
                className="textarea mono"
                style={{ minHeight: 130 }}
                value={vocabSource}
                onChange={(e) => setVocabSource(e.target.value)}
                placeholder={'hello = salom\ngoodbye = xayr\nthank you = rahmat'}
              />
              <p className="faint small" style={{ marginTop: 4 }}>
                {vocabPairs.length} ta so'z — jadval + «Juftini top» o'yini avtomatik quriladi
              </p>
            </div>
          )}

          <div
            style={{
              border: '2px dashed var(--border-strong)',
              borderRadius: 'var(--radius)',
              padding: 'var(--space-4)',
            }}
          >
            <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={withGame} onChange={(e) => enableGame(e.target.checked)} />
              <span className="strong">🎮 O'yinli mashq qo'shish</span>
              <span className="faint small">— kursant o'ynab mustahkamlaydi</span>
            </label>
            {withGame && (
              <div style={{ marginTop: 'var(--space-3)' }}>
                <GameEditor value={game} onChange={setGame} />
              </div>
            )}
          </div>

          <div className="row-between">
            <Button variant="secondary" onClick={() => setStep(1)}>← Orqaga</Button>
            <Button
              onClick={() => {
                const err = validateStep2();
                if (err) toast.error(err);
                else setStep(3);
              }}
            >
              Davom etish →
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="stack animate-rise">
          <h3>🧪 Bilimni tekshirish</h3>
          {canAutoQuiz ? (
            <div
              className="hover-lift"
              style={{
                border: `2px solid ${autoQuiz ? 'var(--c-primary)' : 'var(--border)'}`,
                background: autoQuiz ? 'var(--c-primary-soft)' : 'var(--bg-elevated)',
                borderRadius: 'var(--radius)',
                padding: 'var(--space-4)',
                cursor: 'pointer',
              }}
              onClick={() => setAutoQuiz(!autoQuiz)}
            >
              <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={autoQuiz} readOnly />
                <span className="strong">⚡ Avto-viktorina yaratish</span>
              </label>
              <p className="muted small" style={{ marginTop: 6 }}>
                So'z juftliklaridan {Math.min(quizCount, quizPairs.length)} ta test savoli
                avtomatik tuziladi (4 variantli). Kursant darsni viktorina bilan yakunlaydi.
              </p>
              {autoQuiz && (
                <div className="field" style={{ maxWidth: 200, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                  <label>Savollar soni</label>
                  <input
                    className="input"
                    type="number"
                    min={3}
                    max={Math.min(15, quizPairs.length)}
                    value={quizCount}
                    onChange={(e) => setQuizCount(Number(e.target.value) || 5)}
                  />
                </div>
              )}
            </div>
          ) : (
            <p className="muted small">
              Avto-viktorina uchun kamida 4 ta so'z jufti kerak (lug'at yoki o'yin manbasi).
              Testni keyin «Savol ustaxonasi»da qo'lda ham qo'shishingiz mumkin.
            </p>
          )}

          <label className="row" style={{ gap: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
            <span className="strong">🚀 Darhol e'lon qilish</span>
            <span className="faint small">— kursantlar darrov ko'radi</span>
          </label>

          {creating && (
            <div className="row" style={{ gap: 10 }}>
              <div className="spinner" />
              <span className="muted">{progressMsg}</span>
            </div>
          )}

          <div className="row-between">
            <Button variant="secondary" onClick={() => setStep(2)} disabled={creating}>
              ← Orqaga
            </Button>
            <Button onClick={finish} loading={creating}>
              🪄 Darsni yaratish
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
