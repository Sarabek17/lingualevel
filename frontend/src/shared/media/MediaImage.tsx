import { useMediaBlob } from '@/shared/hooks/useMediaBlob';
import type { UUID } from '@/shared/api/types';
import { Spinner } from '@/shared/ui';
import styles from './media.module.css';

export function MediaImage({ mediaId, alt }: { mediaId: UUID; alt?: string }) {
  const { url, loading, error } = useMediaBlob(mediaId);
  if (loading)
    return (
      <div className={styles.mediaError}>
        <Spinner />
      </div>
    );
  if (error || !url) return <div className={styles.mediaError}>Rasmni yuklab bo‘lmadi</div>;
  return (
    <span className={styles.imgWrap}>
      <img src={url} alt={alt ?? ''} />
    </span>
  );
}
