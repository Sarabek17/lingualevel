import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import type { SkillScore } from '@/shared/api/types';
import { t } from '@/app/i18n';
import { EmptyState } from '@/shared/ui';

export function SkillRadar({ scores }: { scores: SkillScore[] }) {
  const data = scores
    .filter((s) => s.skill !== 'mixed')
    .map((s) => ({
      skill: t(`dashboard.skill.${s.skill}`),
      score: Math.round(s.avg_score),
    }));

  if (data.length < 3) {
    return (
      <EmptyState
        icon="📊"
        title={t('dashboard.noActivity')}
        description="Radar diagramma kamida 3 ta ko‘nikma bo‘yicha natija to‘planganda ko‘rinadi."
      />
    );
  }

  return (
    <div style={{ width: '100%', height: 320 }}>
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="var(--border)" />
          <PolarAngleAxis
            dataKey="skill"
            tick={{ fill: 'var(--text-muted)', fontSize: 13, fontWeight: 700 }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fill: 'var(--text-faint)', fontSize: 11 }} />
          <Radar
            dataKey="score"
            stroke="#58cc02"
            fill="#58cc02"
            fillOpacity={0.4}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
