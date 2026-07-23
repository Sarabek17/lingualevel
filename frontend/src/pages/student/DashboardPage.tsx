import { useDashboard } from '@/features/student-dashboard/api/dashboardApi';
import { SkillRadar } from '@/features/student-dashboard/components/SkillRadar';
import { RecentActivityList } from '@/features/student-dashboard/components/RecentActivity';
import { Card, QueryState } from '@/shared/ui';
import { t } from '@/app/i18n';

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useDashboard();

  return (
    <div className="stack">
      <h1>{t('dashboard.title')}</h1>
      <QueryState isLoading={isLoading} isError={isError} error={error} onRetry={() => refetch()}>
        {data && (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 'var(--space-3)',
              }}
            >
              <StatTile icon="⚡" value={data.xp_total.toLocaleString('uz-UZ')} label={t('gamification.xp')} color="var(--c-gold-dark)" />
              <StatTile icon="🔥" value={data.streak_days} label={t('gamification.streak')} color="var(--c-flame)" />
              <StatTile icon="🎓" value={data.completed_lessons} label={t('dashboard.completedLessons')} color="var(--c-primary-dark)" />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: 'var(--space-4)',
                alignItems: 'start',
              }}
            >
              <Card>
                <h3 style={{ marginBottom: 'var(--space-3)' }}>{t('dashboard.skillRadar')}</h3>
                <SkillRadar scores={data.skill_scores} />
              </Card>
              <Card>
                <h3 style={{ marginBottom: 'var(--space-3)' }}>{t('dashboard.recentActivity')}</h3>
                <RecentActivityList items={data.recent} />
              </Card>
            </div>
          </>
        )}
      </QueryState>
    </div>
  );
}

function StatTile({
  icon,
  value,
  label,
  color,
}: {
  icon: string;
  value: string | number;
  label: string;
  color: string;
}) {
  return (
    <Card tight>
      <div className="row">
        <span style={{ fontSize: '2rem' }}>{icon}</span>
        <div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, color }}>{value}</div>
          <div className="small muted">{label}</div>
        </div>
      </div>
    </Card>
  );
}
