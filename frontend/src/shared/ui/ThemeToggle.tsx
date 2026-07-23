import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';
const KEY = 'et.theme';

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

export function initTheme() {
  const saved = (localStorage.getItem(KEY) as Theme | null) ?? 'system';
  apply(saved);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(KEY) as Theme | null) ?? 'system',
  );

  useEffect(() => {
    localStorage.setItem(KEY, theme);
    apply(theme);
  }, [theme]);

  const options: { value: Theme; label: string; icon: string }[] = [
    { value: 'light', label: 'Yorug‘', icon: '☀️' },
    { value: 'dark', label: 'Qorong‘i', icon: '🌙' },
    { value: 'system', label: 'Tizim', icon: '💻' },
  ];

  return (
    <div className="row" style={{ gap: 6 }}>
      {options.map((o) => (
        <button
          key={o.value}
          className={theme === o.value ? 'btn btn-sm' : 'btn btn-ghost btn-sm'}
          onClick={() => setTheme(o.value)}
        >
          {o.icon} {o.label}
        </button>
      ))}
    </div>
  );
}
