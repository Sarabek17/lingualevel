import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/authStore';
import { useLogout } from '@/features/auth/api/authApi';
import { t } from '@/app/i18n';
import styles from './layout.module.css';

const NAV = [
  { to: '/admin', labelKey: 'admin.dashboard', icon: '📋', end: true },
  { to: '/admin/users', labelKey: 'admin.users', icon: '👥' },
  { to: '/admin/content', labelKey: 'admin.content', icon: '📚' },
  { to: '/admin/media', labelKey: 'admin.media', icon: '🎬' },
  { to: '/admin/review', labelKey: 'admin.review', icon: '✅' },
  { to: '/admin/analytics', labelKey: 'admin.analytics', icon: '📈' },
];

export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();

  return (
    <div className={styles.adminShell}>
      <aside className={styles.sidebar}>
        <NavLink to="/admin" className={styles.brand} style={{ marginBottom: 'var(--space-4)' }}>
          <span className={styles.brandMark}>🛠️</span>
          <span className={styles.sideText}>{t('admin.title')}</span>
        </NavLink>

        <nav>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `${styles.sideLink} ${isActive ? styles.sideActive : ''}`}
            >
              <span>{item.icon}</span>
              <span className={styles.sideText}>{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.backToStudent}>
          <NavLink to="/" className={styles.sideLink}>
            <span>🎓</span>
            <span className={styles.sideText}>Kursant ko'rinishi</span>
          </NavLink>
          <button
            className={styles.sideLink}
            style={{ width: '100%', background: 'transparent', cursor: 'pointer' }}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <span>🚪</span>
            <span className={styles.sideText}>{t('nav.logout')}</span>
          </button>
          <div className="small muted" style={{ padding: '8px 14px' }}>
            <span className={styles.sideText}>{user?.full_name}</span>
          </div>
        </div>
      </aside>

      <main className={styles.adminMain}>
        <Outlet />
      </main>
    </div>
  );
}
