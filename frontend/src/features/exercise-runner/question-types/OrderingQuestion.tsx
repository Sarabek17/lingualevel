import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { OrderingItem, OrderingPayload, OrderingResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

/**
 * Elementlarni to'g'ri tartibga keltirish.
 * Asosiy usul: ushlab-surib almashtirish (drag-and-drop, sichqoncha).
 * Zaxira usul: ▲▼ tugmalar (sensorli ekran va klaviatura/qulaylik uchun).
 * response: { order: [id, ...] }
 */
export function OrderingQuestion({ question, value, onChange }: QuestionProps) {
  const payload = question.payload as unknown as OrderingPayload;
  const initial = payload.items ?? [];

  const [items, setItems] = useState<OrderingItem[]>(() => orderFrom(initial, value));
  const dragFrom = useRef<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  useEffect(() => {
    // Savol o'zgarganda tartibni qayta o'rnatamiz.
    setItems(orderFrom(initial, value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const commit = (next: OrderingItem[]) => {
    setItems(next);
    onChange({ order: next.map((it) => it.id) });
  };

  // ▲▼ zaxira usul
  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const a = next[index]!;
    next[index] = next[target]!;
    next[target] = a;
    commit(next);
  };

  // Drag-and-drop: `from` elementini `to` o'rniga ko'chiradi.
  const reorder = (from: number, to: number) => {
    if (from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    commit(next);
  };

  const handleDragStart = (i: number) => (e: DragEvent<HTMLDivElement>) => {
    dragFrom.current = i;
    setDraggingIdx(i);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnter = (i: number) => () => {
    const from = dragFrom.current;
    if (from === null || from === i) {
      setOverIdx(i);
      return;
    }
    reorder(from, i);
    dragFrom.current = i; // ko'chirilgach yangi joyni kuzatamiz
    setDraggingIdx(i);
    setOverIdx(i);
  };

  const handleDragEnd = () => {
    dragFrom.current = null;
    setDraggingIdx(null);
    setOverIdx(null);
  };

  return (
    <div className={styles.orderList}>
      {items.map((item, i) => (
        <div
          className={[
            styles.orderItem,
            draggingIdx === i ? styles.orderDragging : '',
            overIdx === i && draggingIdx !== i ? styles.orderOver : '',
          ]
            .filter(Boolean)
            .join(' ')}
          key={item.id}
          draggable
          onDragStart={handleDragStart(i)}
          onDragEnter={handleDragEnter(i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          onDragEnd={handleDragEnd}
        >
          <span className={styles.orderIdx}>{i + 1}</span>
          <span className={styles.orderHandle} aria-hidden="true" title="Ushlab suring">
            ⠿
          </span>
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

function orderFrom(initial: OrderingItem[], value: QuestionProps['value']): OrderingItem[] {
  const saved = (value as OrderingResponse | undefined)?.order;
  if (saved && saved.length === initial.length) {
    const byId = new Map(initial.map((it) => [it.id, it]));
    const restored = saved.map((id) => byId.get(id)).filter(Boolean) as OrderingItem[];
    if (restored.length === initial.length) return restored;
  }
  return initial;
}
