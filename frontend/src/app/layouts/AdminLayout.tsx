import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/authStore';
import { useLogout } from '@/features/auth/api/authApi';
import { initials } from '@/shared/lib/format';
import { t } from '@/app/i18n';
import styles from './layout.module.css';

const NAV = [
  { to: '/admin', labelKey: 'admin.dashboard', icon: '📋', end: true },
  // Foydalanuvchilarni boshqarish faqat admin huquqi (backend ham shunday talab qiladi)
  { to: '/admin/users', labelKey: 'admin.users', icon: '👥', adminOnly: true },
  { to: '/admin/content', labelKey: 'admin.content', icon: '📚' },
  { to: '/admin/exams', labelKey: 'admin.exams', icon: '🎓' },
  { to: '/admin/media', labelKey: 'admin.media', icon: '🎬' },
  { to: '/admin/review', labelKey: 'admin.review', icon: '✅' },
  { to: '/admin/analytics', labelKey: 'admin.analytics', icon: '📈' },
];

export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <NavLink to="/admin" className={styles.brand}>
          <span className={styles.brandMark}>L</span>
          <span className={styles.brandText}>LinguaLevel</span>
        </NavLink>

        <div className={styles.navLabel}>
          <span className={styles.navText}>{t('admin.title')}</span>
        </div>
        <nav className={styles.nav} style={{ marginTop: 0 }}>
          {NAV.filter((item) => !item.adminOnly || user?.role === 'admin').map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ''}`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span className={styles.navText}>{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <NavLink to="/" className={styles.navLink}>
            <span className={styles.navIcon}>🎓</span>
            <span className={styles.navText}>Kursant ko‘rinishi</span>
          </NavLink>
          <button
            className={styles.userCard}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <span className={styles.userAvatar}>{user ? initials(user.full_name) : '?'}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className={styles.userName} style={{ display: 'block' }}>
                {user?.full_name}
              </span>
              <span className={styles.userMeta}>🚪 {t('nav.logout')}</span>
            </span>
          </button>
        </div>
      </aside>

      <div className={styles.content}>
        <main className={styles.main} style={{ paddingTop: 28 }}>
          <div className={styles.mainInner}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
