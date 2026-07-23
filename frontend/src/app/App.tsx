import { useMe } from '@/features/auth/api/authApi';
import { AppRouter } from './router';

/**
 * Ilova ildizi. Token bo'lsa foydalanuvchini yuklaydi (useMe) va marshrutlarni
 * ko'rsatadi. Yuklash holati guard'lar ichida boshqariladi.
 */
export function App() {
  useMe(); // sessiya tiklash — natija Zustand storega yoziladi
  return <AppRouter />;
}
