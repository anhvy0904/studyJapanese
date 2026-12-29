'use client';
import Link from 'next/link';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { base, titleOf } from '@/lib/grammar';
import { grammarPath, type GrammarSteps } from '@/lib/grammarPath';
import type { StudyData } from '@/lib/study';

const Steps = createContext<GrammarSteps>([]);
export function GrammarPathProvider({steps,children}:{steps:GrammarSteps;children:ReactNode}) {
  return <Steps.Provider value={steps}>{children}</Steps.Provider>;
}
export function useGrammarPath(data:StudyData) {
  const steps=useContext(Steps);
  return useMemo(()=>({steps,...grammarPath(steps,data)}),[data,steps]);
}

export function LockedGrammar({path,children}:{path:ReturnType<typeof useGrammarPath>;children:ReactNode}) {
  const {next}=path;
  return <section className="study-surface space-y-3" role="status">
    <h2>Học theo lộ trình Try N3</h2>
    <p>{children}</p>
    {next?<Link className="study-primary" href={next.href}>Học tiếp · {titleOf(next.id)} · Mẫu {next.count+1}</Link>
      :<Link className="study-primary" href={base}>Về danh mục Try N3</Link>}
  </section>;
}
