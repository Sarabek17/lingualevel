import { useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Card, QueryState, EmptyState, toast } from '@/shared/ui';
import { ProgressBar } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';
import { isApiError } from '@/shared/api/client';
import { CEFR_LEVELS } from '@/shared/lib/constants';
import { errorMessage, t } from '@/app/i18n';
import {
  useAdminStudents,
  useStuckStudents,
  useWeakTopics,
  downloadStudentsXlsx,
} from '../api/adminAnalyticsApi';
import styles from '../../admin.module.css';

// "Tinch Teal & Qum" — CEFR sovuqdan→iliqqa muloyim ramp (nishonlar bilan bir xil).
const LEVEL_COLORS = ['#2c6b82', '#197a70', '#467c4e', '#93671c', '#9a583a', '#9c4650'];
const AXIS = '#98a49f';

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

  // ── Chart ma'lumotlari (jadval ma'lumotidan hisoblanadi) ──
  const rows = students.data ?? [];
  // 1) Daraja bo'yicha kursantlar taqsimoti
  const levelData = CEFR_LEVELS.map((lvl) => ({
    level: lvl,
    count: rows.filter((s) => s.level === lvl).length,
  })).filter((d) => d.count > 0);
  // 2) Eng ko'p XP to'plagan top kursantlar
  const topXp = [...rows]
    .sort((a, b) => b.xp_total - a.xp_total)
    .slice(0, 8)
    .map((s) => ({ name: s.full_name, XP: s.xp_total }));
  // 3) Zaif mavzular (to'g'ri javob ulushi %)
  const weakChart = (weak.data ?? []).slice(0, 8).map((w) => ({
    topic: w.topic_tag || '—',
    foiz: Math.round(w.correct_ratio * 100),
  }));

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

      {/* ── Diagrammalar ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-4)', alignItems: 'start' }}>
        {/* Daraja taqsimoti */}
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>🎯 Daraja taqsimoti</h3>
          {levelData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={levelData} dataKey="count" nameKey="level" outerRadius={90} label>
                  {levelData.map((_, i) => (
                    <Cell key={i} fill={LEVEL_COLORS[i % LEVEL_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState icon="📊" title={t('common.empty')} />
          )}
        </Card>

        {/* Top kursantlar (XP) */}
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>🏆 Top kursantlar (XP)</h3>
          {topXp.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={topXp} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" stroke={AXIS} fontSize={12} />
                <YAxis type="category" dataKey="name" width={110} stroke={AXIS} fontSize={11} />
                <Tooltip cursor={{ fill: 'rgba(18,129,123,0.08)' }} />
                <Bar dataKey="XP" fill="#12817b" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState icon="🏆" title={t('common.empty')} />
          )}
        </Card>

        {/* Zaif mavzular (chart) */}
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>📉 Zaif mavzular (to‘g‘ri %)</h3>
          {weakChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={weakChart} margin={{ left: 0, right: 10 }}>
                <XAxis dataKey="topic" stroke={AXIS} fontSize={11} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis domain={[0, 100]} stroke={AXIS} fontSize={12} />
                <Tooltip cursor={{ fill: 'rgba(225,29,72,0.08)' }} />
                <Bar dataKey="foiz" radius={[6, 6, 0, 0]}>
                  {weakChart.map((d, i) => (
                    <Cell key={i} fill={d.foiz < 50 ? '#d9534f' : d.foiz < 75 ? '#de9a2e' : '#2e9e6b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState icon="📊" title={t('common.empty')} />
          )}
        </Card>
      </div>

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
