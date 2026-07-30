import { useState } from 'react';
import type { MatchingPayload, MatchingResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

/**
 * Kartani biriktirish: har so'z uchun slot; pastdagi kartani bosib joylaysiz.
 * Faol slot yashil pulsatsiyada; to'ldirilgan slotni bossangiz karta qaytadi.
 * response: { matches: { [left]: right } } — server shakli o'zgarmagan.
 */
export function MatchingQuestion({ question, value, onChange }: QuestionProps) {
  const payload = question.payload as unknown as MatchingPayload;
  const lefts = payload.lefts ?? [];
  const rights = payload.rights ?? [];

  // left → pool indeksi (takroriy matnli kartalar to'g'ri hisoblanishi uchun indeks)
  const [assign, setAssign] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    const matches = (value as MatchingResponse | undefined)?.matches ?? {};
    const used = new Set<number>();
    for (const left of lefts) {
      const right = matches[left];
      if (!right) continue;
      const idx = rights.findIndex((r, i) => r === right && !used.has(i));
      if (idx >= 0) {
        initial[left] = idx;
        used.add(idx);
      }
    }
    return initial;
  });
  const [tappedLeft, setTappedLeft] = useState<string | null>(null);

  const usedIdx = new Set(Object.values(assign));
  // Faol slot: foydalanuvchi tanlagani (bo'sh bo'lsa) yoki birinchi bo'sh slot
  const activeLeft =
    tappedLeft !== null && assign[tappedLeft] === undefined
      ? tappedLeft
      : lefts.find((l) => assign[l] === undefined) ?? null;

  const emit = (next: Record<string, number>) => {
    setAssign(next);
    const matches: Record<string, string> = {};
    for (const [left, idx] of Object.entries(next)) {
      const r = rights[idx];
      if (r !== undefined) matches[left] = r;
    }
    onChange({ matches });
  };

  const pickCard = (idx: number) => {
    if (usedIdx.has(idx) || activeLeft === null) return;
    emit({ ...assign, [activeLeft]: idx });
    setTappedLeft(null);
  };

  const tapSlot = (left: string) => {
    if (assign[left] !== undefined) {
      // To'ldirilgan slot — kartani bo'shatamiz va shu slotni faol qilamiz
      const next = { ...assign };
      delete next[left];
      emit(next);
    }
    setTappedLeft(left);
  };

  return (
    <div className="stack-sm">
      {lefts.map((left) => {
        const idx = assign[left];
        const filled = idx !== undefined;
        const isActive = left === activeLeft;
        return (
          <div className={styles.mmRow} key={left}>
            <span className={styles.mmWord}>{left}</span>
            <span aria-hidden="true" className="faint">→</span>
            <button
              type="button"
              className={[
                styles.mmSlot,
                filled ? styles.mmSlotFilled : '',
                !filled && isActive ? styles.mmSlotActive : '',
              ].join(' ')}
              onClick={() => tapSlot(left)}
              aria-label={filled ? `${left}: ${rights[idx!]} (bo'shatish)` : `${left} uchun slot`}
            >
              {filled ? rights[idx!] : isActive ? 'Kartani tanlang ↓' : '—'}
            </button>
          </div>
        );
      })}

      <div className={styles.mmPoolLabel}>Javob kartalari</div>
      <div className={styles.mmPool}>
        {rights.map((right, idx) => (
          <button
            type="button"
            key={idx}
            className={`${styles.mmCard} ${usedIdx.has(idx) ? styles.mmCardUsed : ''}`}
            onClick={() => pickCard(idx)}
          >
            {right}
          </button>
        ))}
      </div>
    </div>
  );
}
