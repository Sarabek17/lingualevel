/** O'yin manbasi muharriri — o'qituvchi FAQAT manba beradi:
 *  juftlik o'yinlari uchun "en = uz" qatorlar, gap quruvchi uchun gaplar.
 *  Jonli preview bilan. SectionEditor va LessonWizard ishlatadi. */
import { GAME_META, type GamePayload, type GameType, type WordPair } from '@/features/games/model/types';

export const GAME_TYPES = Object.keys(GAME_META) as GameType[];

export interface GameSource {
  gameType: GameType;
  source: string;
  secondsPerQuestion: number;
}

export const EMPTY_GAME_SOURCE: GameSource = {
  gameType: 'word_match',
  source: '',
  secondsPerQuestion: 10,
};

/** "hello = salom" qatorlarini juftliklarga o'giradi ( — yoki - ham qabul qilinadi). */
export function parsePairs(source: string): WordPair[] {
  return source
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.split(/\s*(?:=|—|–| - )\s*/);
      if (m.length < 2) return null;
      const en = (m[0] ?? '').trim();
      const uz = m.slice(1).join(' ').trim();
      if (!en || !uz) return null;
      return { en, uz };
    })
    .filter((p): p is WordPair => p !== null);
}

export function parseSentences(source: string): string[] {
  return source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.split(/\s+/).length >= 2);
}

/** Manbadan payload quradi; yetarli bo'lmasa null. */
export function buildGamePayload(gs: GameSource): GamePayload | null {
  const meta = GAME_META[gs.gameType];
  if (meta.source === 'pairs') {
    const pairs = parsePairs(gs.source);
    if (pairs.length < meta.minItems) return null;
    return {
      game_type: gs.gameType,
      data: { pairs },
      config: gs.gameType === 'quiz_rush' ? { seconds_per_question: gs.secondsPerQuestion } : {},
    };
  }
  const sentences = parseSentences(gs.source);
  if (sentences.length < meta.minItems) return null;
  return { game_type: gs.gameType, data: { sentences }, config: {} };
}

interface Props {
  value: GameSource;
  onChange: (gs: GameSource) => void;
}

export function GameEditor({ value, onChange }: Props) {
  const meta = GAME_META[value.gameType];
  const isPairs = meta.source === 'pairs';
  const parsed = isPairs ? parsePairs(value.source) : parseSentences(value.source);
  const enough = parsed.length >= meta.minItems;

  return (
    <div className="stack-sm">
      <div className="field">
        <label>O'yin turi</label>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 8,
          }}
        >
          {GAME_TYPES.map((gt) => {
            const m = GAME_META[gt];
            const active = value.gameType === gt;
            return (
              <button
                key={gt}
                type="button"
                onClick={() => onChange({ ...value, gameType: gt })}
                className="hover-lift"
                style={{
                  padding: '10px 8px',
                  borderRadius: 'var(--radius)',
                  border: `2px solid ${active ? 'var(--c-primary)' : 'var(--border)'}`,
                  background: active ? 'var(--c-primary-soft)' : 'var(--bg-elevated)',
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 22 }}>{m.icon}</div>
                <div className="small strong">{m.title}</div>
              </button>
            );
          })}
        </div>
        <p className="faint small" style={{ marginTop: 4 }}>
          {meta.tagline}
        </p>
      </div>

      <div className="field">
        <label>
          {isPairs
            ? "Manba: har qatorda «inglizcha = tarjima» (kamida " + meta.minItems + ' ta)'
            : 'Manba: har qatorda bitta gap (kamida ' + meta.minItems + ' ta)'}
        </label>
        <textarea
          className="textarea mono"
          style={{ minHeight: 120 }}
          value={value.source}
          onChange={(e) => onChange({ ...value, source: e.target.value })}
          placeholder={
            isPairs
              ? 'hello = salom\ngoodbye = xayr\nthank you = rahmat\nbook = kitob'
              : 'My name is Ali\nI like green tea\nShe reads every day'
          }
        />
      </div>

      {value.gameType === 'quiz_rush' && (
        <div className="field" style={{ maxWidth: 220 }}>
          <label>Har savolga soniya</label>
          <input
            className="input"
            type="number"
            min={5}
            max={60}
            value={value.secondsPerQuestion}
            onChange={(e) =>
              onChange({ ...value, secondsPerQuestion: Number(e.target.value) || 10 })
            }
          />
        </div>
      )}

      {/* Jonli preview */}
      <div
        className="small"
        style={{
          padding: '8px 12px',
          borderRadius: 'var(--radius-sm)',
          background: enough ? 'var(--c-success-soft)' : 'var(--bg-sunken)',
          color: enough ? 'var(--c-success)' : 'var(--text-muted)',
          fontWeight: 600,
        }}
      >
        {enough
          ? `✓ ${parsed.length} ta element tayyor — o'yin quriladi`
          : `Hozircha ${parsed.length} ta — yana ${meta.minItems - parsed.length} ta kerak`}
      </div>
    </div>
  );
}
