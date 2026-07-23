import { LoginForm } from '@/features/auth/components/LoginForm';
import { Card } from '@/shared/ui';
import { t } from '@/app/i18n';

export function LoginPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-4)',
        background:
          'radial-gradient(1200px 600px at 50% -10%, var(--c-primary-soft), transparent), var(--bg)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }} className="stack">
        <div className="text-center stack-sm">
          <div style={{ fontSize: '3.5rem' }}>🦉</div>
          <h1>{t('app.name')}</h1>
          <p className="muted">{t('app.tagline')}</p>
        </div>
        <Card>
          <div className="stack">
            <div>
              <h2>{t('auth.loginTitle')}</h2>
              <p className="muted small">{t('auth.loginSubtitle')}</p>
            </div>
            <LoginForm />
          </div>
        </Card>
        <p className="text-center small faint">Offline LAN platforma · Internetsiz ishlaydi</p>
      </div>
    </div>
  );
}
