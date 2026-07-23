import { Fragment } from 'react';
import type { GapFillPayload, GapFillResponse } from '@/shared/api/types';
import type { QuestionProps } from './types';
import styles from '../components/exercise.module.css';

/**
 * text_template ichidagi "___" o'rinlariga tartib bo'yicha blanks[i].id biriktiriladi.
 * response: { answers: { [blankId]: string } }
 */
export function GapFillQuestion({ question, value, onChange }: QuestionProps) {
  const payload = question.payload as unknown as GapFillPayload;
  const template = payload.text_template ?? '';
  const blanks = payload.blanks ?? [];
  const answers = (value as GapFillResponse | undefined)?.answers ?? {};

  const parts = template.split('___');

  const setBlank = (blankId: string, text: string) => {
    onChange({ answers: { ...answers, [blankId]: text } });
  };

  return (
    <div className={styles.gap}>
      {parts.map((part, i) => {
        const blank = blanks[i];
        return (
          <Fragment key={i}>
            <span>{part}</span>
            {blank && (
              <input
                className={styles.gapInput}
                value={answers[blank.id] ?? ''}
                onChange={(e) => setBlank(blank.id, e.target.value)}
                aria-label={`Bo'sh joy ${i + 1}`}
                autoComplete="off"
                spellCheck={false}
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
