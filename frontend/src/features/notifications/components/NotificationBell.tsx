/** Qo'ng'iroqcha + bildirishnomalar paneli (topbar uchun).
 *  Unread soni har daqiqada yangilanadi; yangi xabar kelganda qo'ng'iroq tebranadi. */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppNotification } from '@/shared/api/types';
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from '../api/notificationsApi';
import styles from './notifications.module.css';

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'hozirgina';
  if (min < 60) return `${min} daqiqa oldin`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} soat oldin`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} kun oldin`;
  return new Date(iso).toLocaleDateString('uz-UZ');
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [ring, setRing] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef<number | null>(null);
  const navigate = useNavigate();

  const unread = useUnreadCount();
  const list = useNotifications(open);
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  // Yangi xabar kelganda qo'ng'iroqni tebratamiz
  useEffect(() => {
    const count = unread.data;
    if (count === undefined) return;
    if (prevCount.current !== null && count > prevCount.current) {
      setRing(true);
      setTimeout(() => setRing(false), 700);
    }
    prevCount.current = count;
  }, [unread.data]);

  // Tashqariga bosilganda yopish
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const onItemClick = (n: AppNotification) => {
    if (!n.is_read) markRead.mutate(n.id);
    if (n.link) {
      setOpen(false);
      navigate(n.link);
    }
  };

  const count = unread.data ?? 0;

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        className={`${styles.bellBtn} ${ring ? styles.bellRing : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Bildirishnomalar${count > 0 ? ` (${count} ta yangi)` : ''}`}
        data-testid="notification-bell"
      >
        🔔
        {count > 0 && <span className={styles.badge}>{count > 99 ? '99+' : count}</span>}
      </button>

      {open && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>🔔 Bildirishnomalar</span>
            {count > 0 && (
              <button className={styles.readAll} onClick={() => markAll.mutate()}>
                Hammasini o'qilgan qilish
              </button>
            )}
          </div>
          <div className={styles.list}>
            {list.isLoading && <div className={styles.empty}>Yuklanmoqda...</div>}
            {list.data && list.data.items.length === 0 && (
              <div className={styles.empty}>
                <div className={styles.emptyIcon}>🕊️</div>
                Hozircha xabar yo'q — dars qilishda davom eting!
              </div>
            )}
            {list.data?.items.map((n) => (
              <div
                key={n.id}
                className={`${styles.item} ${n.is_read ? '' : styles.itemUnread}`}
                onClick={() => onItemClick(n)}
              >
                <span className={styles.itemIcon}>{n.icon}</span>
                <div className={styles.itemBody}>
                  <div className={styles.itemTitle}>{n.title}</div>
                  {n.body && <div className={styles.itemText}>{n.body}</div>}
                  <div className={styles.itemTime}>{timeAgo(n.created_at)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
