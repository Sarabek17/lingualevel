/** O'yin turlari va payload modeli. O'qituvchi faqat MANBA beradi
 *  (so'z juftliklari yoki gaplar) — o'yin shundan avtomatik quriladi. */

export type GameType =
  | 'word_match'
  | 'flip_memory'
  | 'word_scramble'
  | 'sentence_builder'
  | 'quiz_rush'
  | 'hangman'
  | 'crossword';

export interface WordPair {
  en: string;
  uz: string;
}

export interface GameData {
  pairs?: WordPair[];
  sentences?: string[];
}

export interface GameConfig {
  /** Quiz Rush uchun har savolga soniya (default 10) */
  seconds_per_question?: number;
}

export interface GamePayload {
  game_type: GameType;
  data: GameData;
  config?: GameConfig;
}

export interface GameMeta {
  icon: string;
  title: string;
  tagline: string;
  /** Qaysi manba kerak: pairs yoki sentences */
  source: 'pairs' | 'sentences';
  /** O'ynash uchun minimal element soni */
  minItems: number;
}

export const GAME_META: Record<GameType, GameMeta> = {
  word_match: {
    icon: '🔗',
    title: "Juftini top",
    tagline: "Inglizcha so'zni tarjimasi bilan bog'lang — tez va aniq!",
    source: 'pairs',
    minItems: 3,
  },
  flip_memory: {
    icon: '🃏',
    title: 'Xotira kartalari',
    tagline: "Kartalarni ochib, so'z va tarjima juftlarini eslab toping.",
    source: 'pairs',
    minItems: 3,
  },
  word_scramble: {
    icon: '🔤',
    title: "Harflar chalkashligi",
    tagline: "Aralashgan harflardan to'g'ri so'zni yig'ing.",
    source: 'pairs',
    minItems: 3,
  },
  sentence_builder: {
    icon: '🧱',
    title: 'Gap quruvchi',
    tagline: "So'zlarni to'g'ri tartibda joylashtirib gap tuzing.",
    source: 'sentences',
    minItems: 2,
  },
  quiz_rush: {
    icon: '⚡',
    title: 'Tezkor viktorina',
    tagline: "Vaqt hisobda! Kombo yig'ib maksimal ball to'plang.",
    source: 'pairs',
    minItems: 4,
  },
  hangman: {
    icon: '🎯',
    title: "So'zni top",
    tagline: "Harflarni tanlab yashirin so'zni toping — 6 ta imkon bor.",
    source: 'pairs',
    minItems: 3,
  },
  crossword: {
    icon: '🧩',
    title: 'Krossvord',
    tagline: "Izoh — tarjima, javob — inglizcha so'z. Katakchalarni to'ldiring!",
    source: 'pairs',
    minItems: 4,
  },
};

/** Noma'lum/buzuq payload'ni xavfsiz o'qish. Yaroqsiz bo'lsa null. */
export function parseGamePayload(raw: unknown): GamePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const gameType = p.game_type as GameType;
  if (!(gameType in GAME_META)) return null;
  const data = (p.data ?? {}) as GameData;
  const meta = GAME_META[gameType];
  if (meta.source === 'pairs') {
    const pairs = Array.isArray(data.pairs)
      ? data.pairs.filter((x) => x && typeof x.en === 'string' && typeof x.uz === 'string')
      : [];
    if (pairs.length < meta.minItems) return null;
    return { game_type: gameType, data: { pairs }, config: (p.config ?? {}) as GameConfig };
  }
  const sentences = Array.isArray(data.sentences)
    ? data.sentences.filter((s) => typeof s === 'string' && s.trim().split(/\s+/).length >= 2)
    : [];
  if (sentences.length < meta.minItems) return null;
  return { game_type: gameType, data: { sentences }, config: (p.config ?? {}) as GameConfig };
}

/** Fisher–Yates aralashtirish (asl massivni o'zgartirmaydi). */
export function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}
