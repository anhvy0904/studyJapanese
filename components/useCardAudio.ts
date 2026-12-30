'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { speakJapanese } from '@/lib/cardPlayback';
import { spokenReading } from '@/lib/vocabulary';

export function useCardAudio(startTimeoutMs = 12000, literal = false) {
  const active = useRef<AbortController | null>(null);
  const [error, setError] = useState('');
  const stop = useCallback(() => {
    active.current?.abort();
    active.current = null;
    setError('');
  }, []);
  const speak = useCallback((text: string, speed = 1) => {
    stop();
    const controller = new AbortController();
    active.current = controller;
    void speakJapanese(literal ? text : spokenReading(text) || text, controller.signal, speed, startTimeoutMs).catch(err => {
      if (!controller.signal.aborted) setError(err.message || 'Chưa phát được giọng Nhật.');
    });
  }, [stop, startTimeoutMs, literal]);
  useEffect(() => {
    const onHide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      stop();
    };
  }, [stop]);
  return { speak, stop, error };
}
