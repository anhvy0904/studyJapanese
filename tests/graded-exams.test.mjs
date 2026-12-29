import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const api = {};
const source = readFileSync('lib/scoring.ts','utf8');
new Function('exports',ts.transpileModule(source,{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,
}}).outputText)(api);
const load = id => JSON.parse(readFileSync('public/data/exams/'+id+'.json','utf8'));
const sample = load('n3-2010-12');
const pending = load('n3-2025-07');
const missing = pending.questions.find(q=>q.id==='n3-2025-07-q072');

test('proposed and missing answers cannot be scored even if selected',()=>{
  for(const id of ['n3-2021-12','n3-2025-07','n3-2025-12']){
    const e = load(id);
    const answers = Object.fromEntries(e.questions.map(q=>[q.id,q.correctOptionId||'2']));
    const result = api.scoreAttempt(e,{answers});
    assert.equal(result.answeredCount,73);
    assert.equal(result.unverifiedCount,73);
    assert.equal(result.gradedCount,0);
    assert.equal(result.correctCount + result.incorrectCount,0);
    assert.equal(result.jlptScore.maxTotalScore,0);
    assert.ok(result.questionResults.every(r=>r.correctOptionId===null));
    assert.equal(result.jlptScore.isOverallPassed,false);
  }
});
test('mixed exam grades only verified questions and preserves flags',()=>{
  const q=sample.questions[0];
  const result=api.scoreAttempt({...pending,questions:[q,missing,pending.questions[0]]},
    {answers:{[q.id]:q.correctOptionId,[missing.id]:'2'},flaggedQuestionIds:[missing.id]});
  assert.equal(result.gradedCount,1);
  assert.equal(result.scorePercent,100);
  assert.equal(result.incorrectCount,0);
  assert.equal(result.sectionStats.reading.total,0);
  assert.equal(result.questionResults[1].isFlagged,true);
  assert.equal(result.jlptScore.isOverallPassed,false);
});
test('verified full exam and question links remain intact',()=>{
  const answers=Object.fromEntries(sample.questions.map(q=>[q.id,q.correctOptionId]));
  const result=api.scoreAttempt(sample,{answers});
  assert.equal(result.correctCount,74);
  assert.equal(result.jlptScore.totalScaledScore,120);
  assert.equal(result.jlptScore.isOverallPassed,true);
  for(const {id} of load('index')){
    const e=load(id);
    for(const q of e.questions.filter(q=>q.passageId))assert.ok(e.passages.find(p=>p.id===q.passageId)?.text);
  }
});
