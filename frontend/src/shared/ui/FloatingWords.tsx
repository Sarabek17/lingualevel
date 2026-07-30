/** Dekorativ suzuvchi so'zlar — hero/login fonida sekin tebranadigan inglizcha so'zlar.
 *  Sof CSS animatsiya (floatY), reduced-motion'da global kill-switch to'xtatadi. */
import type { CSSProperties } from 'react';

const DEFAULT_WORDS = [
  'Hello', 'Learn', 'Speak', 'Listen', 'Read', 'Write',
  'Fluent', 'Words', 'Grammar', 'Practice',
];

/** Har so'z uchun oldindan hisoblangan joylashuvlar (px emas, % — moslashuvchan) */
const SPOTS: Array<{ top: string; left: string; size: number; opacity: number; delay: number }> = [
  { top: '8%', left: '10%', size: 15, opacity: 0.22, delay: 0 },
  { top: '18%', left: '72%', size: 13, opacity: 0.16, delay: 0.7 },
  { top: '31%', left: '22%', size: 12, opacity: 0.14, delay: 1.4 },
  { top: '44%', left: '80%', size: 16, opacity: 0.2, delay: 0.3 },
  { top: '56%', left: '8%', size: 13, opacity: 0.17, delay: 1.9 },
  { top: '66%', left: '64%', size: 14, opacity: 0.15, delay: 1.1 },
  { top: '76%', left: '30%', size: 12, opacity: 0.13, delay: 2.3 },
  { top: '86%', left: '74%', size: 15, opacity: 0.18, delay: 0.5 },
  { top: '12%', left: '44%', size: 11, opacity: 0.12, delay: 2.8 },
  { top: '90%', left: '14%', size: 12, opacity: 0.14, delay: 1.6 },
];

interface Props {
  words?: string[];
  color?: string;
}

export function FloatingWords({ words = DEFAULT_WORDS, color = '#ffffff' }: Props) {
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {words.slice(0, SPOTS.length).map((word, i) => {
        const s = SPOTS[i]!;
        const style: CSSProperties = {
          position: 'absolute',
          top: s.top,
          left: s.left,
          fontSize: s.size,
          fontWeight: 700,
          fontFamily: 'var(--font-display)',
          color,
          opacity: s.opacity,
          animation: `floatY ${3 + (i % 4) * 0.8}s ease-in-out ${s.delay}s infinite`,
          userSelect: 'none',
          letterSpacing: '0.04em',
        };
        return (
          <span key={word + i} style={style}>
            {word}
          </span>
        );
      })}
    </div>
  );
}
