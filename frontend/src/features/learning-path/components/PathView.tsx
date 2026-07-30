import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import type { LearningPath, PathNode } from '@/shared/api/types';
import { SKILL_ICONS } from '@/shared/lib/constants';

/** Dizayn 08 — o'quv yo'li (vertikal timeline + o'ng panel), 1:1. */
export function PathView({ path }: { path: LearningPath }) {
  const navigate = useNavigate();

  // Barcha darslarni bitta vertikal ro'yxatga yig'amiz
  const nodes: PathNode[] = path.modules.flatMap((m) => m.lessons);
  const currentId = nodes.find((n) => n.state === 'unlocked')?.lesson_id ?? null;
  const percent = path.total_count > 0 ? Math.round((path.completed_count / path.total_count) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 600 }}>
            {path.course_title}
          </div>
          <div style={{ fontSize: 14, color: '#5b6a66', marginTop: 2 }}>
            {path.completed_count} / {path.total_count} dars tugatilgan
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start' }}>
        {/* ── Timeline ── */}
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          <div style={{ position: 'absolute', left: 31, top: 24, bottom: 24, width: 3, borderRadius: 2, background: lineGradient(percent) }} />
          <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
            {nodes.map((n, i) => (
              <PathRow key={n.lesson_id} node={n} index={i} current={n.lesson_id === currentId} onOpen={() => navigate(`/lesson/${n.lesson_id}`)} />
            ))}
          </div>
        </div>

        {/* ── O'ng panel ── */}
        <div style={{ width: 300, display: 'flex', flexDirection: 'column', gap: 16, flexShrink: 0 }}>
          <div style={sideCard}>
            <div style={cardLabel}>Kurs jarayoni</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700 }}>
                {path.completed_count}<span style={{ color: '#98a49f', fontSize: 20 }}>/{path.total_count}</span>
              </span>
              <span style={{ fontSize: 13, color: '#5b6a66' }}>dars</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: '#efede5', marginTop: 10 }}>
              <div style={{ width: `${percent}%`, height: 8, borderRadius: 999, background: 'linear-gradient(90deg,#12817b,#17998c)' }} />
            </div>
            <div style={{ fontSize: 12, color: '#5b6a66', marginTop: 8 }}>{percent}% tugatilgan</div>
          </div>

          <div style={sideCard}>
            <div style={{ ...cardLabel, marginBottom: 12 }}>Belgilar</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: '#5b6a66' }}>
              <span style={legRow}><span style={{ ...legDot, background: '#2e9e6b', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>✓</span>Tugatilgan</span>
              <span style={legRow}><span style={{ ...legDot, background: 'linear-gradient(135deg,#12817b,#17998c)', boxShadow: '0 0 0 3px #cdeae5' }} />Joriy</span>
              <span style={legRow}><span style={{ ...legDot, border: '2px dashed #d7d1c4', boxSizing: 'border-box' }} />Qulf</span>
              <span style={legRow}><span style={{ width: 18, height: 18, background: '#fff', border: '2px solid #de9a2e', transform: 'rotate(45deg)', borderRadius: 5, display: 'inline-block', margin: 2 }} />Checkpoint</span>
            </div>
          </div>

          <div style={{ background: 'linear-gradient(135deg,#0a5450,#0f766e)', borderRadius: 16, padding: 20, color: '#fff' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#a6ded6' }}>✦ Duolingo uslubidagi yo'l</div>
            <div style={{ fontSize: 13, lineHeight: 1.55, marginTop: 8, color: '#cdeae5' }}>
              Har darsni tugatib keyingisini oching. Checkpoint testidan o'tmaguningizcha keyingi modul ochilmaydi.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PathRow({ node, index, current, onOpen }: { node: PathNode; index: number; current: boolean; onOpen: () => void }) {
  const completed = node.state === 'completed';
  const locked = node.state === 'locked';
  const checkpoint = node.is_checkpoint;

  // Tugun (chapdagi doira / romb)
  let circle: React.ReactNode;
  if (checkpoint) {
    circle = (
      <div style={{ width: 64, height: 64, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 48, height: 48, background: '#fff', border: `2px solid ${completed ? '#2e9e6b' : '#de9a2e'}`, transform: 'rotate(45deg)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ transform: 'rotate(-45deg)', fontSize: 18 }}>🏁</span>
        </div>
      </div>
    );
  } else if (completed) {
    circle = <div style={{ ...circleBase, background: '#2e9e6b', color: '#fff', fontSize: 22, fontWeight: 700, boxShadow: '0 0 0 4px #d8ede4' }}>✓</div>;
  } else if (current) {
    circle = <div className="animate-glow" style={{ ...circleBase, background: 'linear-gradient(135deg,#12817b,#17998c)', color: '#fff', fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, boxShadow: '0 0 0 5px #cdeae5,0 8px 20px rgba(18,129,123,.4)' }}>{index + 1}</div>;
  } else if (locked) {
    circle = <div style={{ ...circleBase, background: '#fff', border: '2px dashed #d7d1c4', color: '#98a49f', fontSize: 18 }}>🔒</div>;
  } else {
    circle = <div style={{ ...circleBase, background: '#e2f1ee', color: '#12817b', fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700 }}>{index + 1}</div>;
  }

  // Karta
  const clickable = !locked;
  const cardStyle: CSSProperties = checkpoint
    ? { flex: 1, background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }
    : current
      ? { flex: 1, background: '#fff', border: '2px solid #12817b', borderRadius: 16, padding: '18px 20px', boxShadow: '0 8px 24px rgba(18,129,123,.12)' }
      : locked
        ? { flex: 1, background: '#f7f5f0', border: '1px solid #e7e2d8', borderRadius: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, opacity: 0.7 }
        : { flex: 1, background: '#fff', border: '1px solid #e7e2d8', borderRadius: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer' };

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
      {circle}
      <div className={clickable ? 'hover-lift' : undefined} style={cardStyle} onClick={() => clickable && onOpen()}>
        {current ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 16, fontFamily: 'var(--font-display)' }}>{node.title}</div>
                <div style={{ fontSize: 13, color: '#5b6a66', marginTop: 2 }}>{SKILL_ICONS[node.skill]} {node.skill}</div>
              </div>
              <button className="btn btn-sm" onClick={(e) => { e.stopPropagation(); onOpen(); }}>Davom etish</button>
            </div>
          </>
        ) : (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 15, color: locked ? '#5b6a66' : checkpoint ? '#8a5a12' : '#23302e' }}>{node.title}</div>
              <div style={{ fontSize: 13, color: locked ? '#98a49f' : checkpoint ? '#b0740f' : '#5b6a66', marginTop: 2 }}>
                {checkpoint ? 'Nazorat testi' : `${SKILL_ICONS[node.skill]} ${node.skill}`}
              </div>
            </div>
            {completed && <span style={{ padding: '4px 12px', borderRadius: 999, background: '#e3f1e9', color: '#2e9e6b', fontSize: 12, fontWeight: 600 }}>Tugatildi · {node.best_score}%</span>}
            {checkpoint && !completed && <span style={{ padding: '4px 12px', borderRadius: 999, background: '#FDE68A', color: '#8a5a12', fontSize: 12, fontWeight: 700 }}>CHECKPOINT</span>}
            {locked && <span style={{ fontSize: 12, color: '#98a49f' }}>Qulf</span>}
          </>
        )}
      </div>
    </div>
  );
}

function lineGradient(pct: number) {
  const p = Math.max(6, Math.min(94, pct));
  return `linear-gradient(180deg,#2e9e6b 0%,#2e9e6b ${p}%,#12817b ${p + 4}%,#e7e2d8 ${p + 12}%,#e7e2d8 100%)`;
}

const circleBase: CSSProperties = { width: 64, height: 64, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 };
const sideCard: CSSProperties = { background: '#fff', border: '1px solid #e7e2d8', borderRadius: 16, padding: 20 };
const cardLabel: CSSProperties = { fontSize: 13, fontWeight: 600, color: '#5b6a66' };
const legRow: CSSProperties = { display: 'flex', gap: 10, alignItems: 'center' };
const legDot: CSSProperties = { width: 22, height: 22, borderRadius: 999, display: 'inline-block', flexShrink: 0 };
