import type { MatchingPayload, MatchingResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

/**
 * Har bir left uchun rights ichidan mos variant tanlanadi.
 * response: { matches: { [left]: right } }
 */
export function MatchingQuestion({ question, value, onChange }: QuestionProps) {
  const payload = question.payload as unknown as MatchingPayload;
  const lefts = payload.lefts ?? [];
  const rights = payload.rights ?? [];
  const matches = (value as MatchingResponse | undefined)?.matches ?? {};

  const setMatch = (left: string, right: string) => {
    const next = { ...matches };
    if (right) next[left] = right;
    else delete next[left];
    onChange({ matches: next });
  };

  return (
    <div className="stack-sm">
      {lefts.map((left) => (
        <div className={styles.matchRow} key={left}>
          <span className={styles.matchLeft}>{left}</span>
          <span aria-hidden="true">→</span>
          <select
            className="select"
            value={matches[left] ?? ''}
            onChange={(e) => setMatch(left, e.target.value)}
          >
            <option value="">— tanlang —</option>
            {rights.map((right) => (
              <option key={right} value={right}>
                {right}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}
