import { useEffect, useRef, useState } from 'react';
import { useMediaBlob } from '@/shared/hooks/useMediaBlob';
import type { UUID } from '@/shared/api/types';
import { formatDuration } from '@/shared/lib/format';
import { t } from '@/app/i18n';
import { CenteredSpinner } from '@/shared/ui';
import styles from './media.module.css';

const SPEEDS = [0.75, 1, 1.25, 1.5];

/** Listening audio pleeri: play/pause, scrub, tezlik (0.75x..) va qaytadan. */
export function AudioPlayer({ mediaId }: { mediaId: UUID }) {
  const { url, loading, error } = useMediaBlob(mediaId);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed, url]);

  if (loading)
    return (
      <div className={styles.audio}>
        <CenteredSpinner />
      </div>
    );
  if (error || !url) return <div className={styles.mediaError}>Audioni yuklab bo‘lmadi</div>;

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const replay = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    void el.play();
    setPlaying(true);
  };

  return (
    <div className={styles.audio}>
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
        preload="metadata"
      />
      <div className={styles.audioTop}>
        <button className={styles.playBtn} onClick={toggle} aria-label={playing ? 'Pauza' : 'Ijro'}>
          {playing ? '❚❚' : '▶'}
        </button>
        <div className={styles.track}>
          <input
            className={styles.scrubber}
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={current}
            onChange={(e) => {
              const el = audioRef.current;
              if (el) {
                el.currentTime = Number(e.target.value);
                setCurrent(Number(e.target.value));
              }
            }}
          />
          <div className={styles.times}>
            <span>{formatDuration(current)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>
      </div>
      <div className={styles.speedRow}>
        <button className={styles.speedBtn} onClick={replay} title={t('lesson.replay')}>
          ↺ {t('lesson.replay')}
        </button>
        <span className="small muted">{t('lesson.speed')}:</span>
        {SPEEDS.map((s) => (
          <button
            key={s}
            className={`${styles.speedBtn} ${speed === s ? styles.speedActive : ''}`}
            onClick={() => setSpeed(s)}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  );
}
