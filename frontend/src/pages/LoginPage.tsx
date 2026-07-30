import type { CSSProperties } from 'react';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { FloatingWords } from '@/shared/ui/FloatingWords';
import { t } from '@/app/i18n';

const FEATURES = [
  { icon: '🎯', text: 'Joylashtiruv testi CEFR darajangizni aniqlaydi (A1–C2)' },
  { icon: '🤖', text: 'AI yozma va gapirish ishingizni tekshiradi, xatolarni topadi' },
  { icon: '🎮', text: "O'yinli mashqlar — o'rganish zerikarli emas, qiziqarli" },
  { icon: '🔥', text: 'Streak, XP va nishonlar — har kun yangi motivatsiya' },
];

export function LoginPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg)' }}>
      {/* Chap panel — jonli brend gradient + suzuvchi so'zlar */}
      <div className="login-hero grad-animated" style={heroStyle}>
        <FloatingWords color="#dff5f0" />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={heroMark} className="animate-float">L</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 18 }}>
            LinguaLevel Pro
          </span>
        </div>

        <div
          className="animate-rise"
          style={{
            position: 'relative',
            marginTop: 'auto',
            fontFamily: 'var(--font-display)',
            fontSize: 38,
            fontWeight: 700,
            lineHeight: 1.15,
          }}
        >
          Sizga moslashadigan ingliz tili — aksincha emas.
        </div>
        <div
          style={{
            position: 'relative',
            marginTop: 16,
            fontSize: 16,
            color: '#bfe1da',
            lineHeight: 1.6,
            maxWidth: 440,
          }}
        >
          AI joylashtiradi, o'yinlar o'rgatadi, natija o'zi keladi. Kursantlar uchun yaratilgan.
        </div>

        <div
          className="stagger"
          style={{
            position: 'relative',
            marginTop: 36,
            marginBottom: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {FEATURES.map((f) => (
            <div key={f.text} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={checkMark}>{f.icon}</span>
              <span style={{ fontSize: 15 }}>{f.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* O'ng panel — kirish formasi */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div style={{ width: '100%', maxWidth: 400 }} className="stack animate-rise">
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 600 }}>
              Xush kelibsiz 👋
            </div>
            <div className="muted" style={{ marginTop: 4 }}>
              {t('auth.loginSubtitle')}
            </div>
          </div>
          <LoginForm />
          <p className="text-center small faint">Offline LAN platforma · Internetsiz ishlaydi</p>
        </div>
      </div>
    </div>
  );
}

const heroStyle: CSSProperties = {
  position: 'relative',
  width: 620,
  flexShrink: 0,
  color: '#fff',
  padding: 56,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
};

const heroMark: CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: 10,
  background: 'rgba(255,255,255,.15)',
  border: '1px solid rgba(255,255,255,.25)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'var(--font-display)',
  fontWeight: 700,
  fontSize: 17,
};

const checkMark: CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: 10,
  background: 'rgba(255,255,255,.15)',
  border: '1px solid rgba(255,255,255,.18)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 15,
  flexShrink: 0,
};
