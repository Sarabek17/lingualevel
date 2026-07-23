import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/authStore';
import { useLogout } from '@/features/auth/api/authApi';
import { useGamification } from '@/features/gamification/api/gamificationApi';
import { DailyGoalRing } from '@/features/gamification/components/DailyGoalRing';
import { BadgeList } from '@/features/gamification/components/BadgeList';
import { Card, Button, CenteredSpinner, ThemeToggle } from '@/shared/ui';
import { initials, formatDate } from '@/shared/lib/format';
import { t } from '@/app/i18n';

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const gam = useGamification();

  if (!user) return <CenteredSpinner />;

  return (
    <div className="stack" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h1>{t('nav.profile')}</h1>

      <Card>
        <div className="row wrap" style={{ gap: 'var(--space-4)' }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'var(--c-secondary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.6rem',
              fontWeight: 900,
            }}
          >
            {initials(user.full_name)}
          </div>
          <div className="grow">
            <h2>{user.full_name}</h2>
            <p className="muted">
              @{user.username} · {user.role} · {user.level}
            </p>
            <p className="faint small">A'zo bo‘lgan sana: {formatDate(user.created_at)}</p>
          </div>
          {gam.data && (
            <DailyGoalRing xpToday={gam.data.xp_today} goal={gam.data.daily_xp_goal} />
          )}
        </div>
      </Card>

      <Card>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>{t('gamification.badges')}</h3>
        {gam.isLoading ? <CenteredSpinner /> : <BadgeList badges={gam.data?.badges ?? []} />}
      </Card>

      <Card>
        <div className="row-between wrap">
          <div>
            <h3>Mavzu (Theme)</h3>
            <p className="muted small">Yorug‘ / qorong‘i ko‘rinish</p>
          </div>
          <ThemeToggle />
        </div>
      </Card>

      <Button
        variant="danger"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        🚪 {t('nav.logout')}
      </Button>
    </div>
  );
}
