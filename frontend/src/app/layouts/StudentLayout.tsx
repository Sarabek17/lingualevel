import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/authStore';
import { useLogout } from '@/features/auth/api/authApi';
import { XpChip, StreakChip } from '@/features/gamification/components/StatChips';
import { initials } from '@/shared/lib/format';
import { t } from '@/app/i18n';
import styles from './layout.module.css';

interface NavItem {
  to: string;
  labelKey: string;
  icon: string;
}

const NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.path', icon: '🗺️' },
  { to: '/vocab', labelKey: 'nav.vocab', icon: '📚' },
  { to: '/writing', labelKey: 'nav.writing', icon: '✍️' },
  { to: '/speaking', labelKey: 'nav.speaking', icon: '🎙️' },
  { to: '/stats', labelKey: 'nav.stats', icon: '📊' },
  { to: '/leaderboard', labelKey: 'nav.leaderboard', icon: '🏆' },
];

export function StudentLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isStaff = user?.role === 'admin' || user?.role === 'teacher';
  const firstName = user?.full_name?.split(' ')[0] ?? '';

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <NavLink to="/" className={styles.brand}>
          <span className={styles.brandMark}>L</span>
          <span className={styles.brandText}>LinguaLevel</span>
        </NavLink>

        <nav className={styles.nav}>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span className={styles.navText}>{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          {user && (
            <div className={styles.streakCard}>
              <div className={styles.streakVal}>
                <span>🔥</span>
                {user.streak_days} kun
              </div>
              <div className={styles.streakSub}>{user.xp_total} XP · {user.level}</div>
            </div>
          )}
          <button className={styles.userCard} onClick={() => setMenuOpen((v) => !v)}>
            <span className={styles.userAvatar}>{user ? initials(user.full_name) : '?'}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className={styles.userName} style={{ display: 'block' }}>
                {user?.full_name}
              </span>
              <span className={styles.userMeta}>@{user?.username}</span>
            </span>
          </button>
        </div>
      </aside>

      {menuOpen && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 55 }} onClick={() => setMenuOpen(false)} />
          <div className={styles.userMenu}>
            <button
              className={styles.userMenuItem}
              onClick={() => {
                setMenuOpen(false);
                navigate('/profile');
              }}
            >
              👤 {t('nav.profile')}
            </button>
            {isStaff && (
              <button
                className={styles.userMenuItem}
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/admin');
                }}
              >
                🛠️ {t('nav.admin')}
              </button>
            )}
            <button
              className={styles.userMenuItem}
              onClick={() => {
                setMenuOpen(false);
                logout();
                navigate('/login');
              }}
            >
              🚪 {t('nav.logout')}
            </button>
          </div>
        </>
      )}

      <div className={styles.content}>
        <header className={styles.topbar}>
          <div className={styles.topTitle}>
            {firstName ? `Salom, ${firstName} 👋` : t('app.name')}
          </div>
          <div className={styles.topRight}>
            {user && <XpChip xp={user.xp_total} />}
            {user && <StreakChip days={user.streak_days} />}
          </div>
        </header>
        <main className={styles.main}>
          <div className={styles.mainInner}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
