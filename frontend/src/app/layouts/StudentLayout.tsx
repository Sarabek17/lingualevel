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

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <NavLink to="/" className={styles.brand}>
            <span className={styles.brandMark}>🦉</span>
            <span className={styles.navText}>EnglishTeacher</span>
          </NavLink>

          <nav className={styles.nav}>
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navActive : ''}`
                }
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span className={styles.navText}>{t(item.labelKey)}</span>
              </NavLink>
            ))}
          </nav>

          <div className={styles.headerRight}>
            {user && <XpChip xp={user.xp_total} />}
            {user && <StreakChip days={user.streak_days} />}
            <button
              className={styles.avatar}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Profil menyusi"
            >
              {user ? initials(user.full_name) : '?'}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 55 }}
            onClick={() => setMenuOpen(false)}
          />
          <div className={styles.userMenu}>
            <div style={{ padding: '8px 12px' }}>
              <div className="strong">{user?.full_name}</div>
              <div className="small muted">
                @{user?.username} · {user?.level}
              </div>
            </div>
            <hr className="divider" />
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

      <main className={styles.main}>
        <div className={styles.mainInner}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
