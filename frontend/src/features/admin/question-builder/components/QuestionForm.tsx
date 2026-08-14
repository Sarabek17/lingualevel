import { useMemo, useRef, useState } from 'react';
import { Button, Card, toast } from '@/shared/ui';
import { AudioPlayer } from '@/shared/media';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { QuestionCreate, QuestionType, UUID } from '@/shared/api/types';
import { useUploadMedia } from '@/features/admin/media-library/api/mediaApi';
import { useCreateQuestion } from '../api/questionApi';
import styles from '../../admin.module.css';

interface QuestionFormProps {
  onCreated: (questionId: UUID, prompt: string) => void;
  /**
   * Savolni o'zi yaratish o'rniga tayyor ma'lumotni qaytarish (daraja imtihoni banki
   * savolni boshqa endpoint orqali qo'shadi). Berilsa `POST /testing/admin/questions`
   * chaqirilmaydi.
   */
  createQuestion?: (body: QuestionCreate) => Promise<{ id: UUID }>;
  submitLabel?: string;
}

interface Option {
  id: string;
  text: string;
  correct: boolean;
}
interface Pair {
  left: string;
  right: string;
}
interface Item {
  id: string;
  text: string;
}

const TYPES: { value: QuestionType; label: string }[] = [
  { value: 'mcq_single', label: 'Bitta javobli (MCQ)' },
  { value: 'mcq_multi', label: 'Ko‘p javobli' },
  { value: 'true_false', label: 'To‘g‘ri / Noto‘g‘ri' },
  { value: 'gap_fill', label: 'Bo‘sh joyni to‘ldirish' },
  { value: 'matching', label: 'Moslashtirish' },
  { value: 'ordering', label: 'Tartiblash' },
];

export function QuestionForm({ onCreated, createQuestion, submitLabel }: QuestionFormProps) {
  const create = useCreateQuestion();
  const upload = useUploadMedia();
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<QuestionType>('mcq_single');
  const [prompt, setPrompt] = useState('');
  const [points, setPoints] = useState(1);
  const [explanation, setExplanation] = useState('');
  const [topicTag, setTopicTag] = useState('');
  // Listening savollari uchun audio (rasm ham qo'llab-quvvatlanadi)
  const [mediaId, setMediaId] = useState<UUID | null>(null);
  const [mediaName, setMediaName] = useState('');

  // Type-specific
  const [options, setOptions] = useState<Option[]>([
    { id: 'o1', text: '', correct: true },
    { id: 'o2', text: '', correct: false },
  ]);
  const [tfAnswer, setTfAnswer] = useState(true);
  const [gapTemplate, setGapTemplate] = useState('I ___ a student and she ___ a teacher.');
  const [gapAccepted, setGapAccepted] = useState<Record<string, string>>({ b1: 'am', b2: 'is' });
  const [pairs, setPairs] = useState<Pair[]>([
    { left: 'dog', right: 'it' },
    { left: 'she', right: 'her' },
  ]);
  const [items, setItems] = useState<Item[]>([
    { id: 'i1', text: 'I' },
    { id: 'i2', text: 'am' },
    { id: 'i3', text: 'happy' },
  ]);

  const blankCount = useMemo(() => (gapTemplate.match(/___/g) ?? []).length, [gapTemplate]);

  const buildPayload = (): Record<string, unknown> | null => {
    switch (type) {
      case 'mcq_single':
      case 'mcq_multi': {
        const correctIds = options.filter((o) => o.correct).map((o) => o.id);
        if (options.some((o) => !o.text.trim()) || correctIds.length === 0) return null;
        return {
          options: options.map((o) => ({ id: o.id, text: o.text.trim() })),
          correct_option_ids: correctIds,
        };
      }
      case 'true_false':
        return { answer: tfAnswer };
      case 'gap_fill': {
        if (blankCount === 0) return null;
        const blanks = Array.from({ length: blankCount }).map((_, i) => {
          const id = `b${i + 1}`;
          const accepted = (gapAccepted[id] ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          return { id, accepted };
        });
        if (blanks.some((b) => b.accepted.length === 0)) return null;
        return { text_template: gapTemplate, blanks };
      }
      case 'matching': {
        const clean = pairs.filter((p) => p.left.trim() && p.right.trim());
        if (clean.length < 2) return null;
        return { pairs: clean.map((p) => ({ left: p.left.trim(), right: p.right.trim() })) };
      }
      case 'ordering': {
        const clean = items.filter((it) => it.text.trim());
        if (clean.length < 2) return null;
        return {
          items: clean.map((it) => ({ id: it.id, text: it.text.trim() })),
          correct_order: clean.map((it) => it.id),
        };
      }
      default:
        return null;
    }
  };

  const pickMedia = async (file: File | undefined) => {
    if (!file) return;
    try {
      const media = await upload.mutateAsync(file);
      setMediaId(media.id);
      setMediaName(media.original_name);
      toast.success('Fayl yuklandi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const submit = async () => {
    const payload = buildPayload();
    if (!prompt.trim() || !payload) {
      toast.error('Savol matni va to‘g‘ri javoblarni to‘ldiring');
      return;
    }
    const body: QuestionCreate = {
      type,
      prompt: prompt.trim(),
      media_id: mediaId,
      payload,
      points,
      explanation: explanation.trim() || null,
      topic_tag: topicTag.trim() || null,
    };
    try {
      const q = createQuestion ? await createQuestion(body) : await create.mutateAsync(body);
      toast.success('Savol qo‘shildi');
      onCreated(q.id, prompt.trim());
      // Reset prompt for the next question, keep type.
      setPrompt('');
      setExplanation('');
      setMediaId(null);
      setMediaName('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  return (
    <Card>
      <div className={styles.formGrid}>
        <div className="field">
          <label>Savol turi</label>
          <select className="select" value={type} onChange={(e) => setType(e.target.value as QuestionType)}>
            {TYPES.map((tp) => (
              <option key={tp.value} value={tp.value}>
                {tp.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Savol matni (prompt)</label>
          <textarea
            className="textarea"
            style={{ minHeight: 70 }}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </div>

        {/* Audio/rasm — listening savollari uchun */}
        <div className="field">
          <label>Audio yoki rasm (ixtiyoriy)</label>
          <div className="row wrap">
            <input
              ref={fileRef}
              type="file"
              accept="audio/*,image/*"
              data-testid="question-media-input"
              onChange={(e) => void pickMedia(e.target.files?.[0])}
            />
            {upload.isPending && <span className="small muted">yuklanmoqda…</span>}
            {mediaId && (
              <>
                <span className="pill pill-primary">🎧 {mediaName}</span>
                <button
                  className={styles.miniBtn}
                  onClick={() => {
                    setMediaId(null);
                    setMediaName('');
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                >
                  ×
                </button>
              </>
            )}
          </div>
          {mediaId && (
            <div style={{ marginTop: 8 }}>
              <AudioPlayer mediaId={mediaId} />
            </div>
          )}
          <div className="small muted">
            Audio qo‘shsangiz kursant savol ustida pleyerni ko‘radi (tinglab javob beradi).
          </div>
        </div>

        {/* Type-specific editor */}
        {(type === 'mcq_single' || type === 'mcq_multi') && (
          <McqEditor type={type} options={options} setOptions={setOptions} />
        )}

        {type === 'true_false' && (
          <div className="field">
            <label>To‘g‘ri javob</label>
            <div className="row">
              <Button variant={tfAnswer ? 'primary' : 'ghost'} size="sm" onClick={() => setTfAnswer(true)}>
                To‘g‘ri
              </Button>
              <Button variant={!tfAnswer ? 'danger' : 'ghost'} size="sm" onClick={() => setTfAnswer(false)}>
                Noto‘g‘ri
              </Button>
            </div>
          </div>
        )}

        {type === 'gap_fill' && (
          <GapEditor
            template={gapTemplate}
            setTemplate={setGapTemplate}
            blankCount={blankCount}
            accepted={gapAccepted}
            setAccepted={setGapAccepted}
          />
        )}

        {type === 'matching' && <MatchingEditor pairs={pairs} setPairs={setPairs} />}

        {type === 'ordering' && <OrderingEditor items={items} setItems={setItems} />}

        <div className={styles.formRow2}>
          <div className="field">
            <label>Ball</label>
            <input
              className="input"
              type="number"
              min={1}
              max={100}
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Mavzu tegi (ixtiyoriy)</label>
            <input className="input" value={topicTag} onChange={(e) => setTopicTag(e.target.value)} />
          </div>
        </div>

        <div className="field">
          <label>Izoh (natijada ko‘rsatiladi, ixtiyoriy)</label>
          <input className="input" value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        </div>

        <Button onClick={submit} loading={create.isPending} data-testid="add-question">
          {submitLabel ?? '+ Savolni qo‘shish'}
        </Button>
      </div>
    </Card>
  );
}

// ── Type editors ──
function McqEditor({
  type,
  options,
  setOptions,
}: {
  type: QuestionType;
  options: Option[];
  setOptions: React.Dispatch<React.SetStateAction<Option[]>>;
}) {
  const multi = type === 'mcq_multi';
  const setCorrect = (id: string) =>
    setOptions((prev) =>
      prev.map((o) =>
        multi
          ? o.id === id
            ? { ...o, correct: !o.correct }
            : o
          : { ...o, correct: o.id === id },
      ),
    );
  const setText = (id: string, text: string) =>
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, text } : o)));
  const add = () =>
    setOptions((prev) => [...prev, { id: `o${prev.length + 1}`, text: '', correct: false }]);
  const remove = (id: string) => setOptions((prev) => prev.filter((o) => o.id !== id));

  return (
    <div className="field">
      <label>Variantlar ({multi ? 'to‘g‘rilarini belgilang' : 'bitta to‘g‘ri'})</label>
      <div className="stack-sm">
        {options.map((o) => (
          <div key={o.id} className="row">
            <input
              type={multi ? 'checkbox' : 'radio'}
              checked={o.correct}
              onChange={() => setCorrect(o.id)}
              aria-label="To‘g‘ri javob"
            />
            <input
              className="input"
              value={o.text}
              onChange={(e) => setText(o.id, e.target.value)}
              placeholder="Variant matni"
            />
            {options.length > 2 && (
              <button className={styles.miniBtn} onClick={() => remove(o.id)}>
                ×
              </button>
            )}
          </div>
        ))}
        <Button variant="ghost" size="sm" onClick={add}>
          + Variant
        </Button>
      </div>
    </div>
  );
}

function GapEditor({
  template,
  setTemplate,
  blankCount,
  accepted,
  setAccepted,
}: {
  template: string;
  setTemplate: (v: string) => void;
  blankCount: number;
  accepted: Record<string, string>;
  setAccepted: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) {
  return (
    <div className="field">
      <label>Matn shabloni — bo‘sh joy uchun ___ (uch chiziq)</label>
      <textarea
        className="textarea"
        style={{ minHeight: 60 }}
        value={template}
        onChange={(e) => setTemplate(e.target.value)}
      />
      <div className="small muted">{blankCount} ta bo‘sh joy aniqlandi</div>
      {Array.from({ length: blankCount }).map((_, i) => {
        const id = `b${i + 1}`;
        return (
          <div className="field" key={id}>
            <label>
              Bo‘sh joy {i + 1} — qabul qilinadigan javoblar (vergul bilan)
            </label>
            <input
              className="input"
              value={accepted[id] ?? ''}
              onChange={(e) => setAccepted((prev) => ({ ...prev, [id]: e.target.value }))}
              placeholder="am, 'm"
            />
          </div>
        );
      })}
    </div>
  );
}

function MatchingEditor({
  pairs,
  setPairs,
}: {
  pairs: Pair[];
  setPairs: React.Dispatch<React.SetStateAction<Pair[]>>;
}) {
  const set = (i: number, key: keyof Pair, val: string) =>
    setPairs((prev) => prev.map((p, idx) => (idx === i ? { ...p, [key]: val } : p)));
  return (
    <div className="field">
      <label>Juftliklar (chap → o‘ng)</label>
      <div className="stack-sm">
        {pairs.map((p, i) => (
          <div key={i} className="row">
            <input className="input" value={p.left} onChange={(e) => set(i, 'left', e.target.value)} placeholder="chap" />
            <span>→</span>
            <input className="input" value={p.right} onChange={(e) => set(i, 'right', e.target.value)} placeholder="o‘ng" />
            {pairs.length > 2 && (
              <button className={styles.miniBtn} onClick={() => setPairs((prev) => prev.filter((_, idx) => idx !== i))}>
                ×
              </button>
            )}
          </div>
        ))}
        <Button variant="ghost" size="sm" onClick={() => setPairs((prev) => [...prev, { left: '', right: '' }])}>
          + Juftlik
        </Button>
      </div>
    </div>
  );
}

function OrderingEditor({
  items,
  setItems,
}: {
  items: Item[];
  setItems: React.Dispatch<React.SetStateAction<Item[]>>;
}) {
  return (
    <div className="field">
      <label>Elementlar — to‘g‘ri tartibda kiriting</label>
      <div className="stack-sm">
        {items.map((it, i) => (
          <div key={it.id} className="row">
            <span className="pill">{i + 1}</span>
            <input
              className="input"
              value={it.text}
              onChange={(e) =>
                setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))
              }
            />
            {items.length > 2 && (
              <button className={styles.miniBtn} onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}>
                ×
              </button>
            )}
          </div>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setItems((prev) => [...prev, { id: `i${prev.length + 1}`, text: '' }])}
        >
          + Element
        </Button>
      </div>
    </div>
  );
}
