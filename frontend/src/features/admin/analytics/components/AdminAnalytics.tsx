import { useState } from 'react';
import { Button, Card, QueryState, EmptyState, toast } from '@/shared/ui';
import { ProgressBar } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import {
  useAdminStudents,
  useStuckStudents,
  useWeakTopics,
  downloadStudentsXlsx,
} from '../api/adminAnalyticsApi';
import styles from '../../admin.module.css';

export function AdminAnalytics() {
  const students = useAdminStudents();
  const stuck = useStuckStudents(3);
  const weak = useWeakTopics();
  const [exporting, setExporting] = useState(false);

  const doExport = async () => {
    setExporting(true);
    try {
      await downloadStudentsXlsx();
      toast.success('Excel yuklab olindi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="stack">
      <div className={styles.pageHead}>
        <div>
          <h1>{t('admin.analytics')}</h1>
          <p className="muted">Kursantlar o‘zlashtirishi va zaif nuqtalar</p>
        </div>
        <Button onClick={doExport} loading={exporting}>
          📊 {t('admin.export')}
        </Button>
      </div>

      {/* Students table */}
      <Card>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>👥 {t('admin.students')}</h3>
        <QueryState isLoading={students.isLoading} isError={students.isError} error={students.error} onRetry={() => students.refetch()}>
          {students.data && students.data.length > 0 ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('admin.fullName')}</th>
                    <th>Login</th>
                    <th>{t('admin.level')}</th>
                    <th>XP</th>
                    <th>🔥</th>
                    <th>Darslar</th>
                    <th>Oxirgi faollik</th>
                  </tr>
                </thead>
                <tbody>
                  {students.data.map((s) => (
                    <tr key={s.user_id}>
                      <td className="strong">{s.full_name}</td>
                      <td className="mono small">@{s.username}</td>
                      <td>{s.level}</td>
                      <td>{s.xp_total}</td>
                      <td>{s.streak_days}</td>
                      <td>{s.completed_lessons}</td>
                      <td className="small muted">{formatDate(s.last_active_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="👥" title={t('common.empty')} />
          )}
        </QueryState>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-4)', alignItems: 'start' }}>
        {/* Stuck students */}
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>🆘 {t('admin.stuck')}</h3>
          <QueryState isLoading={stuck.isLoading} isError={stuck.isError} error={stuck.error} onRetry={() => stuck.refetch()}>
            {stuck.data && stuck.data.length > 0 ? (
              <div className="stack-sm">
                {stuck.data.map((s, i) => (
                  <div key={i} className="row-between" style={{ padding: 'var(--space-2) 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div className="strong small">{s.full_name}</div>
                      <div className="faint small">{s.lesson_title}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="pill pill-red">{s.attempts_count} urinish</span>
                      <div className="faint small">best: {s.best_score}%</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon="✅" title="Hech kim tiqilib qolmagan" />
            )}
          </QueryState>
        </Card>

        {/* Weak topics */}
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>📉 {t('admin.weakTopics')}</h3>
          <QueryState isLoading={weak.isLoading} isError={weak.isError} error={weak.error} onRetry={() => weak.refetch()}>
            {weak.data && weak.data.length > 0 ? (
              <div className="stack-sm">
                {weak.data.map((w, i) => (
                  <div key={i}>
                    <div className="row-between small">
                      <span className="strong">{w.topic_tag || '—'}</span>
                      <span className="muted">
                        {Math.round(w.correct_ratio * 100)}% ({w.total_answers})
                      </span>
                    </div>
                    <ProgressBar
                      value={w.correct_ratio * 100}
                      height={10}
                      color={w.correct_ratio < 0.5 ? 'var(--c-red)' : 'var(--c-gold)'}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon="📊" title={t('common.empty')} />
            )}
          </QueryState>
        </Card>
      </div>
    </div>
  );
}
