import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/authStore';
import { useGamification } from '@/features/gamification/api/gamificationApi';
import { useDashboard } from '../api/dashboardApi';
import { useCourses, useLearningPath } from '@/features/learning-path/api/pathApi';
import { CenteredSpinner } from '@/shared/ui';
import { Confetti } from '@/shared/ui/Confetti';
import { useCountUp } from '@/shared/hooks/useCountUp';
import type { PathNode, RecentActivity } from '@/shared/api/types';
import { SKILL_ICONS } from '@/shared/lib/constants';

/** Dizayn 07 — Student dashboard (1:1). */
export function DashboardHome() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const gam = useGamification();
  const dash = useDashboard();
  const courses = useCourses();

  const firstCourse = courses.data?.[0];
  const path = useLearningPath(firstCourse?.id);

  // Hooklar shartli returndan OLDIN — sanab chiqadigan raqamlar
  const xpTodayShown = useCountUp(gam.data?.xp_today ?? 0);
  const xpTotalShown = useCountUp(gam.data?.xp_total ?? 0, 1100);

  if (gam.isLoading || dash.isLoading) return <CenteredSpinner />;

  const xpToday = gam.data?.xp_today ?? 0;
  const goal = gam.data?.daily_xp_goal ?? 50;
  const goalPct = Math.min(100, Math.round((xpToday / Math.max(1, goal)) * 100));
  const goalReached = goalPct >= 100;
  const completed = dash.data?.completed_lessons ?? 0;

  // "Keyingi darslar" — birinchi kursning yo'lidagi ochilgan/qulf darslar
  const nodes: PathNode[] = (path.data?.modules ?? []).flatMap((m) => m.lessons);
  const doneCount = path.data?.completed_count ?? 0;
  const totalCount = path.data?.total_count ?? 0;
  const coursePct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  const upNext = nodes.filter((n) => n.state !== 'completed').slice(0, 3);
  const currentUnit = path.data?.modules?.find((m) => m.lessons.some((l) => l.state !== 'completed'));

  // Haftalik faollik (recent → hafta kunlari bo'yicha)
  const week = weeklyActivity(dash.data?.recent ?? []);
  const weekMax = Math.max(1, ...week.map((d) => d.count));

  // Daraja halqasi (CEFR + XP)
  const lvlPct = levelProgress(gam.data?.xp_total ?? 0);

  // AI maslahat — eng zaif ko'nikma
  const weakest = [...(dash.data?.skill_scores ?? [])].sort((a, b) => a.avg_score - b.avg_score)[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 356px', gap: 20 }}>
        {/* ── Chap ustun ── */}
        <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* Continue hero */}
          <div style={heroCard} className="shimmer-line">
            <div style={{ position: 'absolute', right: -40, top: -40, width: 220, height: 220, borderRadius: 999, background: 'rgba(255,255,255,.06)' }} />
            <div style={{ position: 'absolute', right: 40, bottom: -70, width: 160, height: 160, borderRadius: 999, background: 'rgba(255,255,255,.05)' }} />
            <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: '#a6ded6' }}>
              Kaldirilgan joydan davom eting
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 10 }}>
              {firstCourse?.title ?? 'Kursni tanlang'}
            </div>
            <div style={{ fontSize: 14, color: '#a6ded6', marginTop: 6 }}>
              {currentUnit ? `${currentUnit.title} · ${totalCount - doneCount} dars qoldi` : 'Yangi kursni boshlang'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 20, position: 'relative' }}>
              <button
                style={heroBtn}
                className="hover-lift"
                onClick={() => firstCourse && navigate(`/learn/${firstCourse.id}`)}
              >
                ▶ Davom etish
              </button>
              <div style={{ flex: 1, maxWidth: 280 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#a6ded6', marginBottom: 6 }}>
                  <span>Kurs jarayoni</span>
                  <span>{coursePct}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,.25)' }}>
                  <div style={{ width: `${coursePct}%`, height: 6, borderRadius: 3, background: '#fff' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Kunlik maqsad + Haftalik faollik */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div style={{ ...whiteCard, position: 'relative', overflow: 'hidden' }}>
              <Confetti burst={goalReached} count={90} />
              <div style={cardLabel}>Kunlik maqsad {goalReached && '🎉'}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 14 }}>
                <Ring size={88} stroke={9} pct={goalPct} color="#2e9e6b" track="#efede5"
                  center={<><tspan x="44" y="42" fontSize="17" fontWeight="700" fill="#23302e" fontFamily="Lexend">{xpTodayShown}</tspan><tspan x="44" y="57" fontSize="10" fill="#5b6a66">/ {goal} XP</tspan></>} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: '#5b6a66' }}>
                  <span style={legendRow}><span style={{ ...dot, background: '#2e9e6b' }} />{completed} dars tugatildi</span>
                  <span style={legendRow}><span style={{ ...dot, background: '#e8823c' }} />🔥 {gam.data?.streak_days ?? 0} kunlik seriya</span>
                  <span style={{ fontSize: 12, color: '#98a49f' }}>{goalPct >= 100 ? 'Maqsad bajarildi!' : `Seriya uchun ${goal - xpToday} XP`}</span>
                </div>
              </div>
            </div>

            <div style={whiteCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={cardLabel}>Haftalik faollik</span>
                <span style={{ fontSize: 12, color: '#98a49f' }}>{week.reduce((s, d) => s + d.count, 0)} ta</span>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16, alignItems: 'flex-end', height: 80 }}>
                {week.map((d, i) => (
                  <div key={d.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
                    <div
                      className="animate-rise"
                      style={{
                        width: 22,
                        height: Math.max(8, (d.count / weekMax) * 56),
                        borderRadius: 6,
                        background: d.today ? '#12817b' : d.count ? '#5fc3b8' : '#cdeae5',
                        animationDelay: `${0.3 + i * 0.06}s`,
                        transition: 'height 0.4s var(--ease-spring)',
                      }}
                    />
                    <span style={{ fontSize: 11, color: d.today ? '#12817b' : '#98a49f', fontWeight: d.today ? 600 : 400 }}>{d.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Keyingi darslar */}
          <div style={whiteCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={cardLabel}>Yo'lda keyingi</span>
              {firstCourse && <a href={`/learn/${firstCourse.id}`} onClick={(e) => { e.preventDefault(); navigate(`/learn/${firstCourse.id}`); }} style={{ fontSize: 13, fontWeight: 600 }}>Yo'lni ko'rish →</a>}
            </div>
            <div style={{ display: 'flex', gap: 14, marginTop: 14 }}>
              {upNext.length === 0 && <span className="muted small">Barcha darslar tugatilgan yoki kurs yo'q.</span>}
              {upNext.map((n, i) => {
                const locked = n.state === 'locked';
                const badgeBg = locked ? '#efede5' : i === 0 ? '#e2f1ee' : '#f3ead5';
                const badgeFg = locked ? '#98a49f' : i === 0 ? '#12817b' : '#b0740f';
                return (
                  <div key={n.lesson_id} style={{ ...nextCard, opacity: locked ? 0.55 : 1, cursor: locked ? 'default' : 'pointer' }}
                    onClick={() => !locked && navigate(`/lesson/${n.lesson_id}`)}>
                    <div style={{ ...nextBadge, background: badgeBg, color: badgeFg }}>{locked ? '🔒' : SKILL_ICONS[n.skill]}</div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</div>
                      <div style={{ fontSize: 12, color: '#5b6a66' }}>{locked ? 'Qulf' : 'Ochiq'}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── O'ng ustun ── */}
        <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Daraja jarayoni */}
          <div style={{ ...whiteCard, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ ...cardLabel, alignSelf: 'flex-start' }}>Daraja jarayoni</div>
            <Ring size={150} stroke={12} pct={lvlPct} gradient track="#efede5"
              center={<><tspan x="75" y="70" fontSize="26" fontWeight="700" fill="#23302e" fontFamily="Lexend">{user?.level}</tspan><tspan x="75" y="90" fontSize="11" fill="#5b6a66">{xpTotalShown} XP</tspan></>} />
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: 10, fontSize: 12, color: '#5b6a66' }}>
              <span style={{ fontWeight: 700, color: '#12817b' }}>{user?.level}</span>
              <span>{lvlPct}% keyingi darajaga</span>
            </div>
          </div>

          {/* AI maslahat */}
          <div style={aiCard}>
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg,#e2f1ee,transparent 60%)' }} />
            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div style={aiMark}>✦</div>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#12817b' }}>AI ustoz maslahati</span>
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.55, marginTop: 10, color: '#23302e' }}>
                {weakest
                  ? <>Eng zaif ko'nikmangiz — <b>{SKILL_ICONS[weakest.skill]} {weakest.skill}</b> (o'rtacha {Math.round(weakest.avg_score)}%). Shu bo'yicha mashq qiling.</>
                  : <>Bugun bitta dars bajaring va seriyangizni davom ettiring. Kichik qadamlar katta natija beradi.</>}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button className="btn btn-sm" onClick={() => firstCourse && navigate(`/learn/${firstCourse.id}`)}>Mashq qilish</button>
                <button className="btn btn-ghost btn-sm">Keyinroq</button>
              </div>
            </div>
          </div>

          {/* Faollik heatmap */}
          <div style={whiteCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={cardLabel}>So'nggi 5 hafta</span>
              <span style={{ fontSize: 11, color: '#98a49f' }}>faollik</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 5, marginTop: 14 }}>
              {heatmap(dash.data?.recent ?? []).map((lvl, i) => (
                <div key={i} style={{ aspectRatio: '1', borderRadius: 4, background: HEAT[lvl] }} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 12, fontSize: 11, color: '#98a49f' }}>
              Kam{HEAT.map((c, i) => <span key={i} style={{ width: 10, height: 10, borderRadius: 3, background: c }} />)}Ko'p
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── SVG halqa ──
function Ring({ size, stroke, pct, color, gradient, track, center }: {
  size: number; stroke: number; pct: number; color?: string; gradient?: boolean; track: string; center: React.ReactNode;
}) {
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ marginTop: 8 }}>
      <circle cx={cx} cy={cx} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle cx={cx} cy={cx} r={r} fill="none" stroke={gradient ? 'url(#ringGrad)' : color} strokeWidth={stroke}
        strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} transform={`rotate(-90 ${cx} ${cx})`} />
      {gradient && (
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#12817b" /><stop offset="1" stopColor="#17998c" />
          </linearGradient>
        </defs>
      )}
      <text textAnchor="middle" fontFamily="Inter">{center}</text>
    </svg>
  );
}

// ── Ma'lumot yordamchilari ──
function weeklyActivity(recent: RecentActivity[]) {
  const labels = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const now = Date.now();
  const todayIdx = (new Date().getDay() + 6) % 7;
  for (const r of recent) {
    const d = new Date(r.occurred_at);
    if ((now - d.getTime()) / 86400000 <= 7) {
      const idx = (d.getDay() + 6) % 7;
      counts[idx] = (counts[idx] ?? 0) + 1;
    }
  }
  return labels.map((label, i) => ({ label, count: counts[i]!, today: i === todayIdx }));
}

const HEAT = ['#e2f1ee', '#a6ded6', '#5fc3b8', '#12817b'];
function heatmap(recent: RecentActivity[]): number[] {
  const byDay = new Map<string, number>();
  for (const r of recent) {
    const key = new Date(r.occurred_at).toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }
  const cells: number[] = [];
  const today = new Date();
  for (let i = 34; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const cnt = byDay.get(d.toISOString().slice(0, 10)) ?? 0;
    cells.push(cnt === 0 ? 0 : cnt === 1 ? 1 : cnt === 2 ? 2 : 3);
  }
  return cells;
}

function levelProgress(xp: number): number {
  const band = 500;
  return Math.round(((xp % band) / band) * 100);
}

// ── Uslublar (dizayn 07 aniq qiymatlari) ──
const whiteCard: CSSProperties = { background: '#fefdfb', border: '1px solid #e7e2d8', borderRadius: 16, padding: 22 };
const cardLabel: CSSProperties = { fontSize: 13, fontWeight: 600, color: '#5b6a66' };
const heroCard: CSSProperties = { background: 'linear-gradient(135deg,#159a8f 0%,#0e7a76 62%,#0b6467 100%)', borderRadius: 16, padding: '28px 32px', color: '#fff', position: 'relative', overflow: 'hidden' };
const heroBtn: CSSProperties = { padding: '12px 28px', borderRadius: 10, border: 'none', background: '#fff', color: '#12817b', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: '0 6px 16px rgba(0,0,0,.2)', whiteSpace: 'nowrap' };
const legendRow: CSSProperties = { display: 'flex', gap: 8, alignItems: 'center' };
const dot: CSSProperties = { width: 8, height: 8, borderRadius: 2, flexShrink: 0 };
const nextCard: CSSProperties = { flex: 1, border: '1px solid #e7e2d8', borderRadius: 12, padding: 14, display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 };
const nextBadge: CSSProperties = { width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, flexShrink: 0 };
const aiCard: CSSProperties = { background: '#fefdfb', border: '1px solid #a6ded6', borderRadius: 16, padding: 20, position: 'relative', overflow: 'hidden' };
const aiMark: CSSProperties = { width: 32, height: 32, borderRadius: 999, background: 'linear-gradient(135deg,#12817b,#17998c)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 };
