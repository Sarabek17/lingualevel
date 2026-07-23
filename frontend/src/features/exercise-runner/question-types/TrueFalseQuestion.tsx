import type { TrueFalseResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

export function TrueFalseQuestion({ value, onChange }: QuestionProps) {
  const answer = (value as TrueFalseResponse | undefined)?.answer;
  return (
    <div className={styles.tfRow}>
      <button
        type="button"
        className={`${styles.tfBtn} ${styles.tfTrue} ${answer === true ? styles.tfActive : ''}`}
        onClick={() => onChange({ answer: true })}
      >
        ✓ To‘g‘ri
      </button>
      <button
        type="button"
        className={`${styles.tfBtn} ${styles.tfFalse} ${answer === false ? styles.tfActive : ''}`}
        onClick={() => onChange({ answer: false })}
      >
        ✗ Noto‘g‘ri
      </button>
    </div>
  );
}
