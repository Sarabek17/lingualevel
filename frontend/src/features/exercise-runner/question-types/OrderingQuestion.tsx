import { useEffect, useState } from 'react';
import type { OrderingItem, OrderingPayload, OrderingResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

/**
 * Elementlarni to'g'ri tartibga keltirish (yuqori/pastga surish orqali).
 * response: { order: [id, ...] }
 */
export function OrderingQuestion({ question, value, onChange }: QuestionProps) {
  const payload = question.payload as unknown as OrderingPayload;
  const initial = payload.items ?? [];

  // Boshlang'ich tartib — shuffled payload; oldingi javob bo'lsa uni tiklaymiz.
  const [items, setItems] = useState<OrderingItem[]>(() => orderFrom(initial, value));

  useEffect(() => {
    // Savol o'zgarganda tartibni qayta o'rnatamiz.
    setItems(orderFrom(initial, value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const move = (index: number, dir: -1 | 1) => {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const a = next[index]!;
    const b = next[target]!;
    next[index] = b;
    next[target] = a;
    setItems(next);
    onChange({ order: next.map((it) => it.id) });
  };

  return (
    <div className={styles.orderList}>
      {items.map((item, i) => (
        <div className={styles.orderItem} key={item.id}>
          <span className={styles.orderIdx}>{i + 1}</span>
          <span className="grow">{item.text}</span>
          <div className={styles.orderBtns}>
            <button
              className={styles.orderBtn}
              onClick={() => move(i, -1)}
              disabled={i === 0}
              aria-label="Yuqoriga"
            >
              ▲
            </button>
            <button
              className={styles.orderBtn}
              onClick={() => move(i, 1)}
              disabled={i === items.length - 1}
              aria-label="Pastga"
            >
              ▼
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function orderFrom(
  initial: OrderingItem[],
  value: QuestionProps['value'],
): OrderingItem[] {
  const saved = (value as OrderingResponse | undefined)?.order;
  if (saved && saved.length === initial.length) {
    const byId = new Map(initial.map((it) => [it.id, it]));
    const restored = saved.map((id) => byId.get(id)).filter(Boolean) as OrderingItem[];
    if (restored.length === initial.length) return restored;
  }
  return initial;
}
