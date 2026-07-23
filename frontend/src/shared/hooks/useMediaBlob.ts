/**
 * useMediaBlob — GET /media/{id} ni auth header bilan yuklab, object URL qaytaradi.
 * Media endpointi autentifikatsiya talab qilgani uchun <audio src> ga to'g'ridan-to'g'ri
 * URL berib bo'lmaydi — avval blob sifatida olib, blob: URL yasaymiz.
 * Object URL komponent unmount bo'lganda tozalanadi (xotira sizib chiqmasin).
 */
import { useEffect, useState } from 'react';
import { http } from '@/shared/api/client';
import type { UUID } from '@/shared/api/types';

interface MediaBlobState {
  url: string | null;
  loading: boolean;
  error: boolean;
}

export function useMediaBlob(mediaId: UUID | null | undefined): MediaBlobState {
  const [state, setState] = useState<MediaBlobState>({
    url: null,
    loading: Boolean(mediaId),
    error: false,
  });

  useEffect(() => {
    if (!mediaId) {
      setState({ url: null, loading: false, error: false });
      return;
    }
    let objectUrl: string | null = null;
    let cancelled = false;
    setState({ url: null, loading: true, error: false });

    http
      .get<Blob>(`/media/${mediaId}`, { responseType: 'blob' })
      .then((resp) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(resp.data);
        setState({ url: objectUrl, loading: false, error: false });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ url: null, loading: false, error: true });
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaId]);

  return state;
}
