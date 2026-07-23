import { useMediaBlob } from '@/shared/hooks/useMediaBlob';
import type { UUID } from '@/shared/api/types';
import { CenteredSpinner } from '@/shared/ui';
import styles from './media.module.css';

export function VideoPlayer({ mediaId }: { mediaId: UUID }) {
  const { url, loading, error } = useMediaBlob(mediaId);
  if (loading) return <CenteredSpinner />;
  if (error || !url) return <div className={styles.mediaError}>Videoni yuklab bo‘lmadi</div>;
  return (
    <div className={styles.mediaFrame}>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video src={url} controls style={{ width: '100%', display: 'block' }} />
    </div>
  );
}
