import { useState, Fragment } from 'react';
import type { GrammarIssue } from '@/shared/api/types';
import styles from './writing.module.css';

interface Props {
  text: string;
  issues: GrammarIssue[];
}

/** Matnni ko'rsatib, grammatik xatolarni (offset/length) inline belgilaydi. */
export function GrammarHighlightedText({ text, issues }: Props) {
  const [active, setActive] = useState<number | null>(null);

  // Offset bo'yicha tartiblaymiz va ustma-ust tushmasligini ta'minlaymiz.
  const sorted = [...issues]
    .filter((i) => i.offset >= 0 && i.length > 0 && i.offset < text.length)
    .sort((a, b) => a.offset - b.offset);

  const segments: React.ReactNode[] = [];
  let cursor = 0;

  sorted.forEach((issue, idx) => {
    const start = Math.max(issue.offset, cursor);
    const end = Math.min(issue.offset + issue.length, text.length);
    if (start > cursor) {
      segments.push(<Fragment key={`t${idx}`}>{text.slice(cursor, start)}</Fragment>);
    }
    if (end > start) {
      segments.push(
        <span
          key={`i${idx}`}
          className={styles.issue}
          onMouseEnter={() => setActive(idx)}
          onMouseLeave={() => setActive(null)}
        >
          {text.slice(start, end)}
          {active === idx && (
            <span className={styles.issueTip}>
              {issue.message}
              {issue.replacements.length > 0 && (
                <>
                  {' → '}
                  <span className={styles.repl}>{issue.replacements.slice(0, 3).join(', ')}</span>
                </>
              )}
            </span>
          )}
        </span>,
      );
      cursor = end;
    }
  });
  if (cursor < text.length) {
    segments.push(<Fragment key="tail">{text.slice(cursor)}</Fragment>);
  }

  return <div className={styles.grammarText}>{segments}</div>;
}
