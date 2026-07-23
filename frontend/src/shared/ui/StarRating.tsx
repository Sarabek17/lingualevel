import styles from './ui.module.css';

interface StarRatingProps {
  value: number; // 0..max
  max?: number;
  size?: number;
  animate?: boolean;
}

function StarSvg({ filled, size }: { filled: boolean; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={filled ? styles.starFilled : styles.star}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2l2.9 6.26L21.6 9.2l-4.8 4.68L18 20.9 12 17.5 6 20.9l1.2-7.02L2.4 9.2l6.7-.94L12 2z" />
    </svg>
  );
}

export function StarRating({ value, max = 3, size = 20, animate = false }: StarRatingProps) {
  return (
    <span
      className={styles.stars}
      aria-label={`${value} / ${max} yulduz`}
      role="img"
    >
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={animate && i < value ? styles.starPop : undefined}
          style={animate ? { animationDelay: `${i * 0.12}s` } : undefined}
        >
          <StarSvg filled={i < value} size={size} />
        </span>
      ))}
    </span>
  );
}
