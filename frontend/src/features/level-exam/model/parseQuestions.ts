import type { QuestionCreate } from '@/shared/api/types';

export interface ParseResult {
  questions: QuestionCreate[];
  errors: string[];
  format: 'aiken' | 'json' | 'empty';
}

/**
 * O'qituvchi yozgan matndan imtihon savollarini ajratadi.
 *
 * Ikki format qo'llab-quvvatlanadi:
 *
 * 1) **Aiken** (bo'sh qator bilan ajratilgan bloklar) — eng qulayi:
 *    ```
 *    What is the capital of the UK?
 *    A. London
 *    B. Paris
 *    ANSWER: A
 *    ```
 *    Bir nechta to'g'ri javob: `ANSWER: A, C` → ko'p javobli savol.
 *    To'g'ri/Noto'g'ri savoli: `ANSWER: TRUE` (variantlarsiz).
 *
 * 2) **JSON** — `[{type, prompt, payload, ...}]` (dasturchi/eksport uchun).
 */
export function parseQuestions(raw: string): ParseResult {
  const text = raw.trim();
  if (!text) return { questions: [], errors: [], format: 'empty' };
  if (text.startsWith('[') || text.startsWith('{')) return parseJson(text);
  return parseAiken(text);
}

function parseJson(text: string): ParseResult {
  try {
    const parsed = JSON.parse(text) as unknown;
    const list = Array.isArray(parsed) ? parsed : [parsed];
    const questions: QuestionCreate[] = [];
    const errors: string[] = [];
    list.forEach((item, i) => {
      const q = item as Partial<QuestionCreate>;
      if (!q || typeof q.prompt !== 'string' || !q.type || !q.payload) {
        errors.push(`${i + 1}-element: type, prompt va payload maydonlari kerak`);
        return;
      }
      questions.push({
        type: q.type,
        prompt: q.prompt,
        payload: q.payload,
        points: q.points ?? 1,
        media_id: q.media_id ?? null,
        explanation: q.explanation ?? null,
        topic_tag: q.topic_tag ?? null,
      });
    });
    return { questions, errors, format: 'json' };
  } catch {
    return { questions: [], errors: ['JSON o‘qib bo‘lmadi — sintaksisni tekshiring'], format: 'json' };
  }
}

// "A." | "A)" | "A -" bilan boshlanadigan variant qatori
const OPTION_RE = /^([A-Za-z])[.)\-–]\s*(.+)$/;
// "ANSWER: A" | "JAVOB: A, C" | "TO'G'RI: B"
const ANSWER_RE = /^(?:answer|javob|to['’]?g['’]?ri)\s*[:\-]\s*(.+)$/i;

const TRUE_WORDS = new Set(['true', 't', "to'g'ri", 'togri', 'rost', 'ha', 'yes']);
const FALSE_WORDS = new Set(['false', 'f', "noto'g'ri", 'notogri', 'yolgon', "yolg'on", 'yoq', 'no']);

function parseAiken(text: string): ParseResult {
  const blocks = text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const questions: QuestionCreate[] = [];
  const errors: string[] = [];

  blocks.forEach((block, index) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const label = `${index + 1}-savol`;

    const promptLines: string[] = [];
    const options: { id: string; letter: string; text: string }[] = [];
    let answerLine: string | null = null;

    for (const line of lines) {
      const answer = ANSWER_RE.exec(line);
      if (answer) {
        answerLine = answer[1]!.trim();
        continue;
      }
      const option = OPTION_RE.exec(line);
      // Variant faqat savol matnidan keyin keladi
      if (option && promptLines.length > 0) {
        const letter = option[1]!.toUpperCase();
        options.push({ id: `o${options.length + 1}`, letter, text: option[2]!.trim() });
        continue;
      }
      if (options.length === 0) promptLines.push(line);
      else errors.push(`${label}: "${line}" — variant yoki ANSWER qatori emas, o‘tkazib yuborildi`);
    }

    const prompt = promptLines.join(' ').trim();
    if (!prompt) {
      errors.push(`${label}: savol matni topilmadi`);
      return;
    }
    if (!answerLine) {
      errors.push(`${label}: "ANSWER: A" qatori yo‘q`);
      return;
    }

    // ── To'g'ri/Noto'g'ri savoli (variantlarsiz) ──
    const normalized = answerLine.toLowerCase().replace(/[.\s]+$/, '');
    if (options.length === 0) {
      if (TRUE_WORDS.has(normalized) || FALSE_WORDS.has(normalized)) {
        questions.push({
          type: 'true_false',
          prompt,
          payload: { answer: TRUE_WORDS.has(normalized) },
          points: 1,
          media_id: null,
          explanation: null,
          topic_tag: null,
        });
        return;
      }
      errors.push(`${label}: variantlar yo‘q (yoki ANSWER TRUE/FALSE bo‘lishi kerak)`);
      return;
    }

    if (options.length < 2) {
      errors.push(`${label}: kamida 2 ta variant kerak`);
      return;
    }

    // ── Ko'p javobli / bitta javobli ──
    const letters = answerLine
      .toUpperCase()
      .split(/[,\s;]+/)
      .map((s) => s.replace(/[^A-Z]/g, ''))
      .filter(Boolean);
    const correctIds = letters
      .map((letter) => options.find((o) => o.letter === letter)?.id)
      .filter((id): id is string => Boolean(id));

    if (correctIds.length === 0) {
      errors.push(`${label}: "${answerLine}" variantlar orasida topilmadi`);
      return;
    }

    questions.push({
      type: correctIds.length > 1 ? 'mcq_multi' : 'mcq_single',
      prompt,
      payload: {
        options: options.map((o) => ({ id: o.id, text: o.text })),
        correct_option_ids: correctIds,
      },
      points: 1,
      media_id: null,
      explanation: null,
      topic_tag: null,
    });
  });

  return { questions, errors, format: 'aiken' };
}

/** Ommaviy yuklash oynasidagi namuna matn. */
export const AIKEN_SAMPLE = `She ___ to school every day.
A. go
B. goes
C. going
ANSWER: B

London is the capital of the UK.
ANSWER: TRUE

Choose the correct sentences.
A. I am a student
B. I are a student
C. He is a teacher
ANSWER: A, C`;
