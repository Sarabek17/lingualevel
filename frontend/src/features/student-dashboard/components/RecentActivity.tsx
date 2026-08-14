import type { RecentActivity as Activity } from '@/shared/api/types';
import { EmptyState } from '@/shared/ui';
import { formatDateTime } from '@/shared/lib/format';
import { t } from '@/app/i18n';

// Faoliyat turlarining o'zbekcha nomlari (backend kalitlari ingliz tilida keladi)
const ACTIVITY_LABELS: Record<string, string> = {
  lesson_exercise: 'Dars mashqi',
  checkpoint: 'Nazorat testi',
  game: "O'yin",
  vocab: "Lug'at takrori",
  writing: 'Insho',
  speaking: "Og'zaki topshiriq",
  placement: 'Darajalash testi',
  level_exam: 'Daraja imtihoni',
  final: 'Yakuniy test',
};

export function RecentActivityList({ items }: { items: Activity[] }) {
  if (items.length === 0) {
    return <EmptyState icon="🕐" title={t('dashboard.noActivity')} />;
  }
  return (
    <div className="stack-sm">
      {items.map((a, i) => (
        <div
          key={i}
          className="row-between"
          style={{
            padding: 'var(--space-3) var(--space-4)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            background: 'var(--surface)',
          }}
        >
          <div className="row">
            <span style={{ fontSize: '1.3rem' }}>{a.passed ? '✅' : '❌'}</span>
            <div>
              <div className="strong small">
                {ACTIVITY_LABELS[a.activity_type] ?? a.activity_type}
              </div>
              <div className="faint small">{formatDateTime(a.occurred_at)}</div>
            </div>
          </div>
          <span
            className="pill"
            style={{
              background: a.passed ? 'var(--c-primary-soft)' : '#ffe1e1',
              color: a.passed ? 'var(--c-primary-dark)' : 'var(--c-red-dark)',
            }}
          >
            {a.score_percent}%
          </span>
        </div>
      ))}
    </div>
  );
}
