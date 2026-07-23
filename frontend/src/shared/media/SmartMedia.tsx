import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/api/client';
import type { Media, UUID } from '@/shared/api/types';
import { CenteredSpinner } from '@/shared/ui';
import { AudioPlayer } from './AudioPlayer';
import { VideoPlayer } from './VideoPlayer';
import { PdfViewer } from './PdfViewer';
import { MediaImage } from './MediaImage';
import styles from './media.module.css';

/**
 * Media turi (kind) noaniq bo'lgan joylarda (masalan savolga biriktirilgan media)
 * avval /media/{id}/meta orqali turini aniqlab, mos pleerni ko'rsatadi.
 */
export function SmartMedia({ mediaId }: { mediaId: UUID }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['media', 'meta', mediaId],
    queryFn: async () => {
      const { data } = await http.get<Media>(`/media/${mediaId}/meta`);
      return data;
    },
    staleTime: 5 * 60_000,
  });

  if (isLoading) return <CenteredSpinner />;
  if (isError || !data) return <div className={styles.mediaError}>Media yuklanmadi</div>;

  switch (data.kind) {
    case 'audio':
      return <AudioPlayer mediaId={mediaId} />;
    case 'video':
      return <VideoPlayer mediaId={mediaId} />;
    case 'pdf':
      return <PdfViewer mediaId={mediaId} name={data.original_name} />;
    case 'image':
      return <MediaImage mediaId={mediaId} alt={data.original_name} />;
    default:
      return <div className={styles.mediaError}>Noma’lum media turi</div>;
  }
}
