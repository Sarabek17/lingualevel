import type { CSSProperties } from 'react';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { t } from '@/app/i18n';

const FEATURES = [
  'Joylashtiruv testi CEFR darajangizni aniqlaydi (A1–C2)',
  'AI yozma va gapirish ishingizni tekshiradi, xatolarni topadi',
  'O‘qituvchilar kim orqada qolayotganini oldindan ko‘radi',
];

export function LoginPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg)' }}>
      {/* Chap panel — brend gradient (tor ekranda yashiriladi) */}
      <div className="login-hero" style={heroStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={heroMark}>L</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 18 }}>
            LinguaLevel Pro
          </span>
        </div>

        <div
          style={{
            marginTop: 'auto',
            fontFamily: 'var(--font-display)',
            fontSize: 38,
            fontWeight: 700,
            lineHeight: 1.15,
          }}
        >
          Sizga moslashadigan ingliz tili — aksincha emas.
        </div>
        <div style={{ marginTop: 16, fontSize: 16, color: '#bfe1da', lineHeight: 1.6, maxWidth: 440 }}>
          AI joylashtiradi, AI sur‘at beradi. Kursantlar uchun yaratilgan.
        </div>

        <div
          style={{
            marginTop: 36,
            marginBottom: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {FEATURES.map((f) => (
            <div key={f} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={checkMark}>✓</span>
              <span style={{ fontSize: 15 }}>{f}</span>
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
        <div style={{ width: '100%', maxWidth: 400 }} className="stack">
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 600 }}>
              Xush kelibsiz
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
  width: 620,
  flexShrink: 0,
  background: 'linear-gradient(160deg,#0a423d 0%,#12817b 55%,#17998c 100%)',
  color: '#fff',
  padding: 56,
  display: 'flex',
  flexDirection: 'column',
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
  width: 28,
  height: 28,
  borderRadius: 8,
  background: 'rgba(255,255,255,.15)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 13,
  flexShrink: 0,
};
