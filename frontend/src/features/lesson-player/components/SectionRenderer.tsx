import { useState } from 'react';
import type { Section } from '@/shared/api/types';
import { renderMarkdown } from '@/shared/lib/markdown';
import { t } from '@/app/i18n';
import { AudioPlayer, VideoPlayer, PdfViewer, MediaImage } from '@/shared/media';
import styles from './lesson.module.css';

function Transcript({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: 'var(--space-2)' }}>
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen((v) => !v)}>
        {open ? t('lesson.hideTranscript') : t('lesson.showTranscript')}
      </button>
      {open && <div className={styles.transcript}>{text}</div>}
    </div>
  );
}

export function SectionRenderer({ section }: { section: Section }) {
  const { type, body, media_id, transcript } = section;

  return (
    <div className={styles.section}>
      {type === 'text' && (
        <div
          className={styles.prose}
          // Admin kiritgan matn; markdown.ts HTML teglarni ekranlaydi.
          dangerouslySetInnerHTML={{ __html: renderMarkdown(body) }}
        />
      )}

      {type === 'audio' && media_id && (
        <>
          <AudioPlayer mediaId={media_id} />
          {transcript && <Transcript text={transcript} />}
        </>
      )}

      {type === 'video' && media_id && <VideoPlayer mediaId={media_id} />}

      {type === 'pdf' && media_id && <PdfViewer mediaId={media_id} name={body || undefined} />}

      {type === 'image' && media_id && (
        <>
          <MediaImage mediaId={media_id} alt={body} />
          {body && <div className={styles.caption}>{body}</div>}
        </>
      )}

      {!media_id && type !== 'text' && (
        <div className={styles.mediaError}>Media biriktirilmagan</div>
      )}
    </div>
  );
}
