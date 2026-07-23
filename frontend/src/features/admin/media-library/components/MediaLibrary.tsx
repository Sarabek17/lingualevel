import { useRef, useState } from 'react';
import { toast } from '@/shared/ui';
import { SmartMedia } from '@/shared/media';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { Media } from '@/shared/api/types';
import { useUploadMedia } from '../api/mediaApi';
import styles from '../../admin.module.css';

/**
 * Backendda media RO'YXATI endpointi yo'q (faqat POST /media va GET /media/{id}).
 * Shu sabab bu sahifa shu sessiyada yuklangan fayllarni ko'rsatadi — ular ID sini
 * nusxalab, kontent/savol qurishda ishlatish uchun.
 */
export function MediaLibrary() {
  const upload = useUploadMedia();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Media[]>([]);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      try {
        const media = await upload.mutateAsync(file);
        setItems((prev) => [media, ...prev]);
        toast.success(`${media.original_name} yuklandi`);
      } catch (e) {
        toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
      }
    }
  };

  const copyId = (id: string) => {
    void navigator.clipboard?.writeText(id);
    toast.info('ID nusxalandi');
  };

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1>{t('admin.media')}</h1>
          <p className="muted">Audio, video, PDF, rasm yuklash</p>
        </div>
      </div>

      <div
        className={styles.dropZone}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <div style={{ fontSize: '2.5rem' }}>📤</div>
        <p className="strong">{t('admin.uploadMedia')}</p>
        <p className="muted small">Fayllarni bu yerga tashlang yoki tanlang (MP3, WAV, MP4, PDF, PNG, JPG)</p>
        {upload.isPending && <p className="muted small">Yuklanmoqda...</p>}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="audio/*,video/*,application/pdf,image/*"
          style={{ display: 'none' }}
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </div>

      {items.length > 0 && (
        <div style={{ marginTop: 'var(--space-5)' }}>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>Shu sessiyada yuklangan</h3>
          <div className={styles.mediaGrid}>
            {items.map((m) => (
              <div key={m.id} className={styles.mediaItem}>
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <span className="pill pill-blue">{m.kind}</span>
                  <button className={styles.copyBtn} onClick={() => copyId(m.id)}>
                    📋 ID
                  </button>
                </div>
                <div className="strong small" style={{ marginBottom: 6 }}>
                  {m.original_name}
                </div>
                <SmartMedia mediaId={m.id} />
                <div className={styles.mediaId} style={{ marginTop: 8 }}>
                  {m.id}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
