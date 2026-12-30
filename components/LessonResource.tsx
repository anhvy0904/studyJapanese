'use client';

import { useEffect, useState } from 'react';
import type { LearningQuizItem } from './LearningQuizPlayer';
import { reviewGrammar } from '@/lib/grammarPractice';

// Each file can be retried independently. A late response from a previous
// lesson must never replace the content for the current route.
export function useLessonFile<T>(url: string, label: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{url: string; data?: T; failed?: boolean}>();
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 20000);
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        if (!data || typeof data !== 'object') throw new Error('Invalid lesson');
        if (active) setResult({ url, data });
      } catch {
        if (active) setResult({ url, failed: true });
      } finally {
        clearTimeout(timer);
      }
    }
    void load();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [url, attempt]);
  const current = result?.url === url ? result : undefined;
  const notice = current?.failed ? (
    <div role="alert" className="study-surface flex flex-wrap items-center justify-between gap-3">
      <p>Chưa tải được {label}. Hãy kiểm tra kết nối mạng.</p>
      <button type="button" className="study-secondary" onClick={() => {
        setResult(undefined);
        setAttempt(a => a + 1);
      }}>Thử lại</button>
    </div>
  ) : null;
  return { data: current?.data, notice };
}

export function useLessonQuizzes(course: 'keigo' | 'verb-forms', id?: string) {
  const { data, notice } = useLessonFile<LearningQuizItem[]>(
    '/data/learning/quizzes/' + course + '-quizzes.json', 'bài luyện tập'
  );
  const quizzes = !Array.isArray(data) ? [] : reviewGrammar(course, data).filter(q =>
    !id || (course === 'keigo' ? q.topicId : q.formId) === id
  );
  return { quizzes, notice };
}
