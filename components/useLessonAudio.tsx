'use client';

import { X } from 'lucide-react';
import { useCardAudio } from './useCardAudio';

// A lesson can contain full sentences, so do not split vocabulary alternatives.
export function useLessonAudio(speed = 0.9) {
  const audio = useCardAudio(12000, true);
  return {
    speak: (text: string) => audio.speak(text, speed),
    feedback: audio.error && (
      <div className="lesson-audio-notice">
        <span role="status">{audio.error}</span>
        <button type="button" className="shrink-0 p-3" aria-label="Đóng thông báo phát âm" onClick={audio.stop}>
          <X size={18} aria-hidden />
        </button>
      </div>
    ),
  };
}
