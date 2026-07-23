import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/model/authStore';
import type { UserRole } from '@/shared/api/types';
import { CenteredSpinner } from '@/shared/ui';

/** Autentifikatsiya talab qiladigan marshrutlar. */
export function RequireAuth() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  // Token bor, lekin foydalanuvchi hali yuklanmagan — kutamiz.
  if (!user) {
    return <CenteredSpinner />;
  }
  return <Outlet />;
}

/** Muayyan rollar uchun marshrutlar (masalan admin/teacher). */
export function RequireRole({ roles }: { roles: UserRole[] }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <CenteredSpinner />;
  if (!roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

/** Login sahifasi: kirgan bo'lsa rolga qarab yo'naltiradi. */
export function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  if (isAuthenticated && user) {
    return <Navigate to={user.role === 'student' ? '/' : '/admin'} replace />;
  }
  return <>{children}</>;
}
