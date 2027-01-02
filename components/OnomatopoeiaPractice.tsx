'use client';
import {SaveCard} from './SaveCard';
import { shuffleRemaining } from '@/lib/lessonOrder';
import { ShuffleButton } from './ShuffleButton';
import { speakJapanese } from '@/lib/cardPlayback';
import { revealActivity } from './activityScroll';
import Link from 'next/link';
import { learnerStorage } from '@/lib/learnerStorage';
import { readStudy, saveStudySession, lessonStatus, progressPercent } from '@/lib/study';
import { useEffect, useRef, useState } from 'react';
import { Headphones, RotateCcw, Volume2 } from 'lucide-react';
import { useSessionSnapshot, useStudySession } from './useStudy';
import { Frog } from './Frog';
import { MASTERY_THRESHOLD, recordLesson, recordStudyItem } from '@/lib/study';
import { acceptsAnswer, type Activity, type PracticeMode } from '@/lib/onomatopoeia';

import { vocabulary, type Course } from '@/lib/vocabulary';
import StudyBreak from './StudyBreak';
import type { StudyEntry } from '@/lib/onomatopoeia';
export default function OnomatopoeiaPractice({
  mode,
  activities,
  entries,
  lessonId,
  lessonTitle,
  course,
  reviewMode,
  href,
  target,
  endControls,
}: {
  mode: PracticeMode;
  activities: Activity[];
  entries: StudyEntry[];
  lessonId: string;
  lessonTitle: string;
  course: Course;
  reviewMode: boolean;
  href: string;
  target: string;
  endControls: React.ReactNode;
}) {
  const { prefix, title: topic, path } = vocabulary[course];
  const sessionId = lessonId + ':' + mode + (reviewMode ? (target ? ':' + target : '') + ':review' : '');
  const [paused, setPaused] = useState(false);
  const [queue, setQueue] = useState(activities);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [results, setResults] = useState<{ item: Activity; correct: boolean }[]>([]);
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const [speed, setSpeed] = useState(0.8);
  const [notice, setNotice] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceRef = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const current = queue[index];
  const shuffleFrom = index + Number(checked || input.length > 0);
  const [shuffleStatus, setShuffleStatus] = useState('');
  function shuffle() {
    if (queue.length - shuffleFrom < 2) return;
    touch();
    stop();
    setNotice('');
    setQueue(shuffleRemaining(queue, shuffleFrom));
    setShuffleStatus('Đã xáo ' + (queue.length - shuffleFrom) + (shuffleFrom > index
      ? ' câu tiếp theo. Giữ nguyên câu này.'
      : mode === 'dictation' ? ' câu. Bấm Nghe để nghe câu mới.' : ' câu chưa làm.'));
  }
  // Keep the stored activity unchanged so an existing run can still resume.
  const instruction = (item: Activity) => mode !== 'dictation' ? item.prompt :
    course === 'ono' ? 'Viết lại nội dung bạn nghe được.' : 'Viết lại từ tiếng Nhật bạn vừa nghe.';
  const snapshot = { queue, index, input, results, checked, finished, speed };
  const scope =
    reviewMode && !target
      ? sessionId + ':' + Array.from(new Set(activities.map((a) => a.entryId))).join(',')
      : sessionId;
  const persisted = useSessionSnapshot(
    'jlptn3:v2:session:' + scope,
    snapshot,
    (saved) => {
      if (saved.finished) return;
      const url=new URL(window.location.href);
      const resume=!reviewMode && url.searchParams.get('afterReview')===String(saved.index)
        && saved.checked && saved.index+1<saved.queue.length && saved.results.length===saved.index+1;
      if(url.searchParams.has('afterReview')){
        url.searchParams.delete('afterReview');
        window.history.replaceState(window.history.state,'',url);
      }
      setQueue(saved.queue);
      setIndex(saved.index+Number(resume));
      if(resume)saveStudySession({id:sessionId,topic,title:lessonTitle,mode,href,position:saved.index+1,total:saved.queue.length});
      setInput(resume?'':saved.input);
      setResults(saved.results);
      setChecked(!resume && saved.checked);
      setFinished(saved.finished);
      setSpeed(saved.speed);
    },
    (value): value is typeof snapshot => {
      const v = value as typeof snapshot;
      return (
        !!v &&
        Array.isArray(v.queue) &&
        v.queue.length > 0 &&
        v.queue.every((q) => activities.some((a) => a.id === q.id && a.prompt === q.prompt &&
          a.reading === q.reading && a.explanation === q.explanation &&
          JSON.stringify(a.answers) === JSON.stringify(q.answers))) &&
        Number.isInteger(v.index) &&
        v.index >= 0 &&
        v.index < v.queue.length &&
        typeof v.input === 'string' &&
        Array.isArray(v.results) &&
        v.results.every((r) => r.item && typeof r.correct === 'boolean') &&
        typeof v.checked === 'boolean' &&
        typeof v.finished === 'boolean' &&
        typeof v.speed === 'number'
      );
    },
  );
  const touch = useStudySession(
    {
      id: sessionId,
      topic,
      title: lessonTitle,
      mode: mode,
      href,
      position: finished ? queue.length : index,
      total: queue.length,
      finished,
    },
    persisted.ready && !!queue.length,
  );
  function stop() {
    generation.current++;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    voiceRef.current?.abort();
    voiceRef.current = null;
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', hidden);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', hidden);
    };
  }, []);
  function play() {
    touch();
    stop();
    const token = generation.current;
    const speak = () => {
      if (token !== generation.current) return;
      const controller = new AbortController();
      voiceRef.current = controller;
      setNotice('Đang đọc bằng giọng tiếng Nhật của thiết bị.');
      void speakJapanese(current.reading || current.answers[0], controller.signal, speed, 12000)
        .then(() => {
          if (token === generation.current) setNotice('');
        }).catch(error => {
          if (token === generation.current && !controller.signal.aborted)
            setNotice(error.message || 'Chưa phát được âm thanh.');
        });
    };
    if (!current.audio) {
      speak();
      return;
    }
    const audio = new Audio(current.audio);
    audioRef.current = audio;
    audio.playbackRate = speed;
    let fallback = false;
    const recover = () => {
      if (fallback || token !== generation.current) return;
      fallback = true;
      audio.pause();
      speak();
    };
    audio.onerror = recover;
    void audio.play().catch(recover);
    setNotice('Đang phát tệp âm thanh.');
  }
  function check(answer = input) {
    if (checked || !answer.trim()) return;
    setShuffleStatus('');
    setInput(answer);
    setChecked(true);
    stop();
    const correct = acceptsAnswer(answer, current.answers);
    touch();
    const word = entries.find((e) => e.id === current.entryId)?.word || current.answers[0];
    // Wait for every prompt for this word before scheduling a successful review.
    const earlierMistake = results.some((r) => r.item.entryId === current.entryId && !r.correct);
    if (!correct || (!earlierMistake && !queue.slice(index + 1).some((a) => a.entryId === current.entryId))) {
      recordStudyItem({
        response:{chosen:answer.slice(0,160),expected:current.answers[0],context:instruction(current)},
        ...(entry && {recall:{reading:entry.reading,meaning:entry.meaning}}),
        id: prefix + current.entryId,
        topic,
        lessonId,
        label: word,
        href:
          path + '?lesson=' +
          encodeURIComponent(lessonId.slice(course.length + 1)) +
          '&mode=' +
          mode +
          '&review=1&target=' +
          encodeURIComponent(current.entryId),
        correct,
      });
    }
    setResults((previous) => [...previous, { item: current, correct }]);
  }
  function next() {
    touch();
    stop();
    setShuffleStatus('');
    setNotice('');
    if (index + 1 === queue.length) {
      setFinished(true);
      recordLesson(
        lessonId,
        mode === 'quiz' ? results.map((r) => ({ entryId: r.item.entryId, correct: r.correct })) : undefined,
        entries.length,
        reviewMode || queue.length !== activities.length,
        lessonTitle,
      );
      return;
    }
    if ((index + 1) % 10 === 0) setPaused(true);
    setIndex(index + 1);
    setInput('');
    setChecked(false);
    inputRef.current?.focus({ preventScroll: true });
  }
  function restart(items: Activity[]) {
    touch();
    stop();
    setShuffleStatus('');
    setQueue(items);
    setIndex(0);
    setInput('');
    setResults([]);
    setChecked(false);
    setFinished(false);
    setNotice('');
  }
  useEffect(() => {
    if (persisted.ready) return revealActivity('lesson-activity');
  }, [persisted.ready, index, paused, finished]);

  if (!persisted.ready) return <p role="status">Đang khôi phục phiên học…</p>;
  if (!queue.length) return <p role="status">Hãy chọn một hoạt động khác trong bài.</p>;
  const score = results.filter((result) => result.correct).length;
  const wrong = results.filter((result) => !result.correct).map((result) => result.item);
  if (paused)
    return (
      <StudyBreak
        position={index}
        total={queue.length}
        onContinue={() => {
          touch();
          setPaused(false);
        }}
      />
    );
  const weak = new Set(wrong.map((a) => a.entryId));
  const count = new Set(queue.map((a) => a.entryId)).size;
  const retry = activities.filter((a) => weak.has(a.entryId));
  const entry = entries.find(e=>e.id===current.entryId);
  const chosen = entries.filter(e=>e.meaning===input || e.word===input);
  if (finished) {
    const study = readStudy();
    const main = study.sessions[lessonId + ':' + mode];
    // A learner may leave immediately after grading, before pressing “Câu tiếp theo”.
    let advance=false;
    if(main&&reviewMode)try{
      const source=JSON.parse(learnerStorage.getItem('jlptn3:v2:session:'+main.id)||'null');
      advance=source?.checked && source.index===main.position && source.index+1<main.total &&
        source.results?.length===source.index+1 && source.queue?.length===main.total;
    }catch{/* Keep the original resume link if storage cannot be read. */}
    const partial = reviewMode || queue.length !== activities.length;
    const practiced = entries.filter(e=>study.items[prefix+e.id]).length;
    return (
      <section className="study-surface text-center space-y-4" role="status">
        <Frog pose={wrong.length ? 'wink' : 'cheer'} className="w-24 mx-auto" />
        <p className="eyebrow">{partial ? 'Đã ôn '+results.length+'/'+queue.length : 'Đã làm 100% lượt này'}</p>
        {partial && <div className="space-y-2">
          <p>{lessonTitle} · {lessonStatus(study,lessonId)} · {practiced}/{entries.length} từ</p>
          {reviewMode && main && !main.finished && <Link href={main.href+(advance?'&afterReview='+main.position:'')} className="study-primary">
            Tiếp tục câu {Math.min(main.position+1+Number(advance),main.total)}/{main.total}
          </Link>}
        </div>}
        <h2>
          {score}/{queue.length} câu đúng · {Math.round((score * 100) / queue.length)}%
        </h2>
        {mode === 'quiz' && (
          <div className="rounded-xl bg-emerald-50 p-3">
            <strong>
              {count - weak.size}/{count} từ đạt · {Math.round(((count - weak.size) * 100) / count)}%
            </strong>
            <p className="text-sm mt-1">
              Mỗi từ cần đúng ở tất cả ngữ cảnh. Đạt từ {MASTERY_THRESHOLD * 100}% số từ sau khi kiểm tra đủ
              bài để được ghi nhận đã nắm.
            </p>
          </div>
        )}
        {weak.size > 0 && (
          <p>
            Cần ôn{' '}
            <strong lang="ja">
              {entries
                .filter((e) => weak.has(e.id))
                .map((e) => e.word)
                .join('、')}
            </strong>
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {weak.size > 0 && (
            <button onClick={() => restart(retry)} className="study-primary">
              Ôn {weak.size} từ · {retry.length} câu
            </button>
          )}
          <button onClick={() => restart(activities)} className="study-secondary">
            Làm lại {activities.length} câu
          </button>
        </div>
        {wrong.length > 0 && (
          <details className="text-left border-t pt-4">
            <summary className="cursor-pointer font-semibold">Xem lại câu sai</summary>
            {wrong.map((item) => (
              <div key={item.id} className="border-b py-3">
                <p>{instruction(item)}</p>
                <p className="mt-1 font-semibold text-emerald-800">{item.answers[0]}</p>
              </div>
            ))}
          </details>
        )}
        {endControls}
      </section>
    );
  }
  const correct = checked && results[results.length - 1]?.correct;
  return (
    <section className="activity-surface rounded-3xl border border-emerald-100 bg-white p-4 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <strong className="text-emerald-800">Câu {index + 1} / {queue.length} · {progressPercent(results.length, queue.length)}</strong>
          <span className="text-slate-600">{score} câu đúng</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ShuffleButton count={queue.length - shuffleFrom} onShuffle={shuffle} />
          <button type="button" onClick={() => restart(activities)} className="flex items-center gap-1.5 text-slate-600">
            <RotateCcw size={16} aria-hidden /> Bắt đầu lại
          </button>
        </div>
      </div>
      {shuffleStatus && <p role="status" className="text-sm text-emerald-800">{shuffleStatus}</p>}
      {persisted.error && <p role="alert">{persisted.error}</p>}
      <progress
        aria-label="Tiến độ lượt luyện"
        value={results.length}
        max={queue.length}
        className="w-full h-2 accent-emerald-600"
      />
      {mode === 'dictation' && (
        <div className="rounded-2xl bg-sky-50 py-3 text-center space-y-2">
          <Headphones className="h-9 w-9 mx-auto text-sky-700" />
          <button
            onClick={play}
            className="inline-flex items-center gap-2 rounded-full bg-sky-700 px-6 py-3 font-bold text-white"
          >
            <Volume2 className="h-5 w-5" />
            Nghe / Phát lại
          </button>
          <div>
            <label className="text-sm text-slate-600">
              Tốc độ{' '}
              <select
                value={speed}
                onChange={(e) => {
                  stop();
                  setSpeed(Number(e.target.value));
                }}
                className="ml-2 rounded-lg border px-3 py-2"
              >
                <option value={0.65}>Chậm · 0.65×</option>
                <option value={0.8}>Vừa · 0.8×</option>
                <option value={1}>Tự nhiên · 1×</option>
              </select>
            </label>
          </div>
          <p className="text-sm text-slate-500">Đáp án chỉ hiện sau khi bạn kiểm tra.</p>
        </div>
      )}
      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed whitespace-pre-line">
        {instruction(current)}
      </h2>
      {mode === 'quiz' ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {current.options?.map((option, i) => (
            <button
              key={i}
              disabled={checked}
              onClick={() => check(option)}
              className={`rounded-2xl border-2 p-3 text-left leading-relaxed disabled:cursor-default ${checked && acceptsAnswer(option, current.answers) ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : checked && input === option ? 'border-rose-400 bg-rose-50' : 'border-slate-200 hover:border-emerald-400'}`}
            >
              <span className="mr-3 font-bold text-slate-500">{String.fromCharCode(65 + i)}.</span>
              {option}
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (checked) next();
            else check();
          }}
          className="space-y-4"
        >
          <label className="block text-sm font-semibold text-slate-600" htmlFor="onomatopoeia-answer">
            Câu trả lời của bạn
          </label>
          <input
            id="onomatopoeia-answer"
            ref={inputRef}
            value={input}
            readOnly={checked}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              touch();
              setInput(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault();
            }}
            placeholder="Nhập tiếng Nhật…"
            className="w-full rounded-xl border-2 border-slate-200 px-4 py-4 text-xl focus:border-emerald-500 focus:outline-none"
          />
          <p className="text-sm text-slate-500">
            Có thể dùng Hiragana hoặc Katakana. Nhấn Enter để tiếp tục.
          </p>
          {!checked && (
            <button
              disabled={!input.trim()}
              className="rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white disabled:opacity-40"
            >
              Kiểm tra
            </button>
          )}
        </form>
      )}
      {notice && (
        <p role="status" className="text-sm text-sky-800">
          {notice}
        </p>
      )}
      {checked && (
        <div
          key={current.id}
          role="status"
          className={`rounded-2xl p-5 space-y-3 ${correct ? 'bg-emerald-50' : 'bg-amber-50'}`}
        >
          <h3 className="font-bold text-lg flex items-center gap-3">
            <Frog pose={correct ? 'cheer' : 'think'} className="w-14" />
            {correct ? 'Chính xác!' : 'Chưa đúng, cùng ghi nhớ lại nhé.'}
          </h3>
          <p className="text-lg font-semibold text-emerald-900">Đáp án: {current.answers[0]}</p>
          {!correct && entry && <SaveCard key={entry.id} source={topic+' · '+lessonTitle} entry={entry}/>}
          {!correct && entry && chosen.length===1 && chosen[0].id!==entry.id && (
            <p>Bạn chọn {chosen[0].word} = {chosen[0].meaning}. Đáp án {entry.word} = {entry.meaning}.</p>
          )}
          <details>
            <summary className="cursor-pointer text-sm font-semibold">Xem giải thích</summary>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">{current.explanation}</p>
          </details>
        </div>
      )}
      {checked && (<div className="answer-next">
          <button onClick={next} className="rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white">
            {index + 1 === queue.length ? 'Xem kết quả' : 'Câu tiếp theo'}
          </button>
        </div>
      )}
    </section>
  );
}
