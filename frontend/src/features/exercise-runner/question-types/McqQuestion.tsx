import type { McqPayload, McqResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

const LETTERS = 'ABCDEFGH';

/** mcq_single (bitta) va mcq_multi (bir nechta) — bir komponent. */
export function McqQuestion({ question, value, onChange }: QuestionProps) {
  const payload = question.payload as unknown as McqPayload;
  const options = payload.options ?? [];
  const multi = question.type === 'mcq_multi';
  const selected = (value as McqResponse | undefined)?.selected_option_ids ?? [];

  const toggle = (id: string) => {
    if (multi) {
      const next = selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id];
      onChange({ selected_option_ids: next });
    } else {
      onChange({ selected_option_ids: [id] });
    }
  };

  return (
    <div className={styles.options}>
      {multi && <p className="small muted">Bir yoki bir nechta javobni tanlang</p>}
      {options.map((opt, i) => {
        const isSel = selected.includes(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            className={`${styles.option} ${isSel ? styles.optionSelected : ''}`}
            onClick={() => toggle(opt.id)}
            aria-pressed={isSel}
          >
            <span className={styles.optionKey}>{LETTERS[i] ?? '•'}</span>
            <span>{opt.text}</span>
          </button>
        );
      })}
    </div>
  );
}
