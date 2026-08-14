import { Routes, Route, Navigate } from 'react-router-dom';
import { RequireAuth, RequireRole, RedirectIfAuthed } from './guards';
import { StudentLayout } from './layouts/StudentLayout';
import { AdminLayout } from './layouts/AdminLayout';

import { LoginPage } from '@/pages/LoginPage';
import { HomePage } from '@/pages/student/HomePage';
import { CoursesPage } from '@/pages/student/CoursesPage';
import { PathPage } from '@/pages/student/PathPage';
import { LessonPage } from '@/pages/student/LessonPage';
import { ExercisePage } from '@/pages/student/ExercisePage';
import { LevelExamPage } from '@/pages/student/LevelExamPage';
import { VocabPage } from '@/pages/student/VocabPage';
import { DashboardPage } from '@/pages/student/DashboardPage';
import { LeaderboardPage } from '@/pages/student/LeaderboardPage';
import { ProfilePage } from '@/pages/student/ProfilePage';

import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminContentPage } from '@/pages/admin/AdminContentPage';
import { AdminMediaPage } from '@/pages/admin/AdminMediaPage';
import { AdminReviewPage } from '@/pages/admin/AdminReviewPage';
import { AdminExamsPage } from '@/pages/admin/AdminExamsPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';

export function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfAuthed>
            <LoginPage />
          </RedirectIfAuthed>
        }
      />

      {/* ── Kursant (va staff ham ko'ra oladi) ── */}
      <Route element={<RequireAuth />}>
        <Route element={<StudentLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/learn/:courseId" element={<PathPage />} />
          <Route path="/lesson/:lessonId" element={<LessonPage />} />
          <Route path="/exercise/:testId" element={<ExercisePage />} />
          <Route path="/exam/:level" element={<LevelExamPage />} />
          <Route path="/vocab" element={<VocabPage />} />
          <Route path="/stats" element={<DashboardPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* ── Admin / o'qituvchi ── */}
        <Route element={<RequireRole roles={['admin', 'teacher']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            {/* Foydalanuvchilarni boshqarish — faqat admin (backend ham require_admin) */}
            <Route element={<RequireRole roles={['admin']} />}>
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>
            <Route path="/admin/content" element={<AdminContentPage />} />
            <Route path="/admin/exams" element={<AdminExamsPage />} />
            <Route path="/admin/media" element={<AdminMediaPage />} />
            <Route path="/admin/review" element={<AdminReviewPage />} />
            <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
