import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/authStore';
import { useAdminStudents } from '@/features/admin/analytics/api/adminAnalyticsApi';
import { useAdminCourses } from '@/features/admin/content-builder/api/contentApi';
import { Card } from '@/shared/ui';
import { t } from '@/app/i18n';
import styles from '@/features/admin/admin.module.css';

const LINKS = [
  { to: '/admin/content', icon: '📚', labelKey: 'admin.content', desc: 'Kurs, modul, dars va mashqlar' },
  // Faqat admin — backend `require_admin` talab qiladi
  { to: '/admin/users', icon: '👥', labelKey: 'admin.users', desc: 'Foydalanuvchilar boshqaruvi', adminOnly: true },
  { to: '/admin/media', icon: '🎬', labelKey: 'admin.media', desc: 'Audio, video, PDF, rasm' },
  { to: '/admin/review', icon: '✅', labelKey: 'admin.review', desc: 'Writing / Speaking tasdiqlash' },
  { to: '/admin/analytics', icon: '📈', labelKey: 'admin.analytics', desc: 'Kursantlar statistikasi' },
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const students = useAdminStudents();
  const courses = useAdminCourses();

  const studentCount = students.data?.length ?? '—';
  const courseCount = courses.data?.length ?? '—';
  const publishedCount = courses.data?.filter((c) => c.status === 'published').length ?? '—';

  return (
    <div className="stack">
      <div>
        <h1>{t('admin.dashboard')}</h1>
        <p className="muted">
          {t('auth.welcome')}, {user?.full_name}
        </p>
      </div>

      <div className={styles.statGrid}>
        <Card tight>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--c-secondary-dark)' }}>{studentCount}</div>
          <div className="muted small">{t('admin.students')}</div>
        </Card>
        <Card tight>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--c-primary-dark)' }}>{courseCount}</div>
          <div className="muted small">{t('admin.course')}</div>
        </Card>
        <Card tight>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--c-gold-dark)' }}>{publishedCount}</div>
          <div className="muted small">{t('admin.published')}</div>
        </Card>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        {LINKS.filter((l) => !l.adminOnly || user?.role === 'admin').map((l) => (
          <Card key={l.to} hover onClick={() => navigate(l.to)}>
            <div style={{ fontSize: '2rem' }}>{l.icon}</div>
            <h3 style={{ marginTop: 8 }}>{t(l.labelKey)}</h3>
            <p className="muted small">{l.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
