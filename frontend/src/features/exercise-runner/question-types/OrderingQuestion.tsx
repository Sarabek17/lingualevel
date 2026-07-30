import { useEffect, useState } from 'react';
import type { OrderingItem, OrderingPayload, OrderingResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

/**
 * Tartibga keltirish — kartani bosib qatorga qo'shasiz (o'yinlardagi kabi).
 * Qatordagi kartani bossangiz u pool'ga qaytadi.
 * response: { order: [id, ...] } — server shakli o'zgarmagan.
 */
export function OrderingQuestion({ question, value, onChange }: QuestionProps) {
  const payload = question.payload as unknown as OrderingPayload;
  const pool = payload.items ?? [];

  const [placedIds, setPlacedIds] = useState<string[]>(() => restore(pool, value));

  useEffect(() => {
    // Savol o'zgarganda holatni qayta o'rnatamiz.
    setPlacedIds(restore(pool, value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const byId = new Map(pool.map((it) => [it.id, it]));
  const placedSet = new Set(placedIds);

  const commit = (next: string[]) => {
    setPlacedIds(next);
    onChange({ order: next });
  };

  const place = (item: OrderingItem) => {
    if (placedSet.has(item.id)) return;
    commit([...placedIds, item.id]);
  };

  const unplace = (id: string) => {
    commit(placedIds.filter((x) => x !== id));
  };

  return (
    <div className="stack-sm">
      <div className={styles.obLine}>
        {placedIds.length === 0 && (
          <span className="faint small">Pastdagi kartalarni tartib bilan bosing ↓</span>
        )}
        {placedIds.map((id, i) => (
          <button
            type="button"
            key={id}
            className={`${styles.mmCard} ${styles.obPlaced}`}
            onClick={() => unplace(id)}
            title="Qaytarish"
          >
            <span className={styles.obIdx}>{i + 1}</span>
            {byId.get(id)?.text ?? ''}
          </button>
        ))}
      </div>

      <div className={styles.mmPoolLabel}>Kartalar</div>
      <div className={styles.mmPool}>
        {pool.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`${styles.mmCard} ${placedSet.has(item.id) ? styles.mmCardUsed : ''}`}
            onClick={() => place(item)}
          >
            {item.text}
          </button>
        ))}
      </div>
    </div>
  );
}

function restore(pool: OrderingItem[], value: QuestionProps['value']): string[] {
  const saved = (value as OrderingResponse | undefined)?.order ?? [];
  const valid = new Set(pool.map((it) => it.id));
  return saved.filter((id) => valid.has(id));
}
