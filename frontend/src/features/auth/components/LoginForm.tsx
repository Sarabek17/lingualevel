import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLogin } from '../api/authApi';
import { Button } from '@/shared/ui';
import { http, isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import { useAuthStore } from '../model/authStore';
import type { User } from '@/shared/api/types';

export function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const login = useLogin();
  const navigate = useNavigate();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await login.mutateAsync({ username: username.trim(), password });
      // Rolni aniqlash uchun profilni darhol olamiz, so'ng yo'naltiramiz.
      let role = useAuthStore.getState().user?.role;
      if (!role) {
        const { data } = await http.get<User>('/auth/me');
        useAuthStore.getState().setUser(data);
        role = data.role;
      }
      navigate(role && role !== 'student' ? '/admin' : '/', { replace: true });
    } catch {
      /* xato pastda ko'rsatiladi */
    }
  };

  const errText = login.isError
    ? isApiError(login.error)
      ? errorMessage(login.error.code, login.error.message)
      : t('common.error')
    : null;

  return (
    <form className="stack" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="username">{t('auth.username')}</label>
        <input
          id="username"
          className="input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoFocus
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">{t('auth.password')}</label>
        <input
          id="password"
          type="password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </div>

      {errText && (
        <div className="pill pill-red" style={{ padding: '10px 14px', width: '100%' }}>
          {errText}
        </div>
      )}

      <Button type="submit" block size="lg" loading={login.isPending} disabled={!username || !password}>
        {login.isPending ? t('auth.loggingIn') : t('auth.login')}
      </Button>
    </form>
  );
}
