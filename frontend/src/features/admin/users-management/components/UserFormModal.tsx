import { useEffect, useState } from 'react';
import { Modal, Button } from '@/shared/ui';
import { toast } from '@/shared/ui';
import { CEFR_LEVELS, USER_ROLES } from '@/shared/lib/constants';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { User, UserRole, CEFRLevel } from '@/shared/api/types';
import { useCreateUser, useUpdateUser } from '../api/usersApi';
import styles from '../../admin.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  editing: User | null;
}

export function UserFormModal({ open, onClose, editing }: Props) {
  const create = useCreateUser();
  const update = useUpdateUser();

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [level, setLevel] = useState<CEFRLevel>('A1');
  const [dailyGoal, setDailyGoal] = useState(50);

  useEffect(() => {
    if (editing) {
      setUsername(editing.username);
      setFullName(editing.full_name);
      setRole(editing.role);
      setLevel(editing.level);
      setDailyGoal(editing.daily_xp_goal);
      setPassword('');
    } else {
      setUsername('');
      setFullName('');
      setPassword('');
      setRole('student');
      setLevel('A1');
      setDailyGoal(50);
    }
  }, [editing, open]);

  const submit = async () => {
    try {
      if (editing) {
        await update.mutateAsync({
          id: editing.id,
          patch: { full_name: fullName, role, level, daily_xp_goal: dailyGoal },
        });
        toast.success('Foydalanuvchi yangilandi');
      } else {
        await create.mutateAsync({
          username: username.trim(),
          full_name: fullName.trim(),
          password,
          role,
          level,
          daily_xp_goal: dailyGoal,
        });
        toast.success('Foydalanuvchi yaratildi');
      }
      onClose();
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const busy = create.isPending || update.isPending;
  const valid = editing
    ? fullName.trim().length > 0
    : username.trim().length >= 3 && fullName.trim().length > 0 && password.length >= 6;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? t('common.edit') : t('admin.createUser')}
      footer={
        <div className="row">
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit} loading={busy} disabled={!valid}>
            {t('common.save')}
          </Button>
        </div>
      }
    >
      <div className={styles.formGrid}>
        {!editing && (
          <div className="field">
            <label>{t('auth.username')}</label>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
        )}
        <div className="field">
          <label>{t('admin.fullName')}</label>
          <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        {!editing && (
          <div className="field">
            <label>{t('auth.password')} (min 6)</label>
            <input
              className="input"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        )}
        <div className={styles.formRow2}>
          <div className="field">
            <label>{t('admin.role')}</label>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{t('admin.level')}</label>
            <select
              className="select"
              value={level}
              onChange={(e) => setLevel(e.target.value as CEFRLevel)}
            >
              {CEFR_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label>{t('admin.dailyGoal')}</label>
          <input
            className="input"
            type="number"
            min={10}
            max={500}
            value={dailyGoal}
            onChange={(e) => setDailyGoal(Number(e.target.value))}
          />
        </div>
      </div>
    </Modal>
  );
}
