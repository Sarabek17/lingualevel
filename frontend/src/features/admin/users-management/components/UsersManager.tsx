import { useState } from 'react';
import { Button, Modal, QueryState, toast } from '@/shared/ui';
import { USER_ROLES } from '@/shared/lib/constants';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { User, UserRole } from '@/shared/api/types';
import {
  useUsers,
  useDeleteUser,
  useResetPassword,
  useUpdateUser,
} from '../api/usersApi';
import { UserFormModal } from './UserFormModal';
import styles from '../../admin.module.css';

const PAGE_SIZE = 20;

export function UsersManager() {
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const query = useUsers(page, PAGE_SIZE, roleFilter || undefined);
  const del = useDeleteUser();
  const update = useUpdateUser();
  const reset = useResetPassword();

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (u: User) => {
    setEditing(u);
    setFormOpen(true);
  };

  const toggleActive = async (u: User) => {
    try {
      await update.mutateAsync({ id: u.id, patch: { is_active: !u.is_active } });
      toast.success('Holat yangilandi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const doDelete = async (u: User) => {
    if (!window.confirm(`${u.full_name} ni o'chirasizmi?`)) return;
    try {
      await del.mutateAsync(u.id);
      toast.success('O‘chirildi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const doReset = async () => {
    if (!resetUser) return;
    try {
      await reset.mutateAsync({ id: resetUser.id, new_password: newPassword });
      toast.success('Parol tiklandi');
      setResetUser(null);
      setNewPassword('');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const total = query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1>{t('admin.users')}</h1>
          <p className="muted">{total} ta foydalanuvchi</p>
        </div>
        <div className="row">
          <select
            className="select"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as UserRole | '');
              setPage(1);
            }}
            style={{ width: 'auto' }}
          >
            <option value="">Barcha rollar</option>
            {USER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <Button onClick={openCreate}>+ {t('admin.createUser')}</Button>
        </div>
      </div>

      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => query.refetch()}
      >
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('admin.fullName')}</th>
                <th>Login</th>
                <th>{t('admin.role')}</th>
                <th>{t('admin.level')}</th>
                <th>XP</th>
                <th>🔥</th>
                <th>Holat</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {query.data?.items.map((u) => (
                <tr key={u.id}>
                  <td className="strong">{u.full_name}</td>
                  <td className="mono small">@{u.username}</td>
                  <td>
                    <span className="pill pill-blue">{u.role}</span>
                  </td>
                  <td>{u.level}</td>
                  <td>{u.xp_total}</td>
                  <td>{u.streak_days}</td>
                  <td>
                    <button
                      className={u.is_active ? 'pill pill-primary' : 'pill pill-red'}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => toggleActive(u)}
                    >
                      {u.is_active ? t('admin.active') : t('admin.inactive')}
                    </button>
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(u)}>
                        ✏️
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setResetUser(u)}>
                        🔑
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => doDelete(u)}>
                        🗑️
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="row" style={{ justifyContent: 'center', marginTop: 'var(--space-4)' }}>
            <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ← {t('common.back')}
            </Button>
            <span className="muted small">
              {page} / {pages}
            </span>
            <Button
              size="sm"
              variant="ghost"
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
            >
              {t('common.next')} →
            </Button>
          </div>
        )}
      </QueryState>

      <UserFormModal open={formOpen} onClose={() => setFormOpen(false)} editing={editing} />

      <Modal
        open={resetUser !== null}
        onClose={() => setResetUser(null)}
        title={t('admin.resetPassword')}
        footer={
          <div className="row">
            <Button variant="ghost" onClick={() => setResetUser(null)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={doReset} loading={reset.isPending} disabled={newPassword.length < 6}>
              {t('common.save')}
            </Button>
          </div>
        }
      >
        <div className="field">
          <label>
            {t('admin.newPassword')} — {resetUser?.full_name}
          </label>
          <input
            className="input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="min 6 belgi"
          />
        </div>
      </Modal>
    </div>
  );
}
