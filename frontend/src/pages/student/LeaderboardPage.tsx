import { useLeaderboard } from '@/features/gamification/api/gamificationApi';
import { Leaderboard } from '@/features/gamification/components/Leaderboard';
import { Card, QueryState, EmptyState } from '@/shared/ui';
import { t } from '@/app/i18n';

export function LeaderboardPage() {
  const { data, isLoading, isError, error, refetch } = useLeaderboard(50);

  return (
    <div className="stack">
      <div>
        <h1>🏆 {t('gamification.leaderboard')}</h1>
        <p className="muted">XP bo‘yicha eng faol kursantlar</p>
      </div>
      <Card>
        <QueryState isLoading={isLoading} isError={isError} error={error} onRetry={() => refetch()}>
          {data && data.length > 0 ? (
            <Leaderboard entries={data} />
          ) : (
            <EmptyState icon="🏆" title={t('common.empty')} />
          )}
        </QueryState>
      </Card>
    </div>
  );
}
