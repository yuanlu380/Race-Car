import { useRef, useCallback, useEffect } from 'react';

interface UseSoundOptions {
  loop?: boolean;
  volume?: number;
}

export function useSound(src: string, options?: UseSoundOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingPlay = useRef(false);

  useEffect(() => {
    const audio = new Audio(src);
    audio.loop = options?.loop ?? false;
    audio.volume = options?.volume ?? 1;
    audio.preload = 'auto';

    // If play was requested before audio was ready, start when it can
    audio.addEventListener('canplaythrough', () => {
      if (pendingPlay.current) {
        pendingPlay.current = false;
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    });

    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
      pendingPlay.current = false;
    };
  }, [src, options?.loop, options?.volume]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = 0;
      // Always attempt play — this "unlocks" the audio element from a user gesture.
      // If the data isn't loaded yet, it will fail and we queue for canplaythrough.
      audio.play().catch(() => {
        pendingPlay.current = true;
        audio.load();
      });
    }
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      pendingPlay.current = false;
      audio.pause();
      audio.currentTime = 0;
    }
  }, []);

  return { play, stop };
}
