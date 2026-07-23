import { clamp } from '@/shared/lib/format';

interface ProgressBarProps {
  value: number; // 0..max
  max?: number;
  color?: string;
  height?: number;
  label?: string;
}

export function ProgressBar({ value, max = 100, color, height, label }: ProgressBarProps) {
  const percent = max > 0 ? clamp((value / max) * 100, 0, 100) : 0;
  return (
    <div
      className="progress"
      style={height ? { height } : undefined}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span
        style={{
          width: `${percent}%`,
          ...(color ? { background: color } : {}),
        }}
      />
    </div>
  );
}
