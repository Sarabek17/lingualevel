import { useMediaBlob } from '@/shared/hooks/useMediaBlob';
import type { UUID } from '@/shared/api/types';
import { CenteredSpinner } from '@/shared/ui';
import styles from './media.module.css';

export function PdfViewer({ mediaId, name }: { mediaId: UUID; name?: string }) {
  const { url, loading, error } = useMediaBlob(mediaId);
  if (loading) return <CenteredSpinner />;
  if (error || !url) return <div className={styles.mediaError}>PDF faylni yuklab bo‘lmadi</div>;
  return (
    <div className="stack-sm">
      <embed src={url} type="application/pdf" className={styles.pdfFrame} title={name ?? 'PDF'} />
      <a href={url} download={name ?? 'hujjat.pdf'} className="small">
        ⬇ PDF ni yuklab olish
      </a>
    </div>
  );
}
