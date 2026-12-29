import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadLocalModule } from '../scripts/project-module.mjs';

const {grammarLessons}=loadLocalModule('grammarContent');
const {grammarPath,grammarSteps}=loadLocalModule('grammarPath');
const {emptyStudy}=loadLocalModule('study');
const {drillFile,drillTypes,drillSession,drillTarget,validDrill,validRun,startDrill,missedQuestions}=loadLocalModule('grammarDrill');
const bankFor=id=>JSON.parse(readFileSync('public'+drillFile(id),'utf8'));

test('all 157 banks match the syllabus and contain the 3,140 distinct exercises with answer feedback',()=>{
  const ids=new Set(),prompts=new Set(),types=new Set();
  for(const lesson of grammarLessons){
    const code=({n2:'N2',extra:'BT18'})[lesson.id]??lesson.id;
    for(const [index,p] of lesson.points.entries()){
      const bank=bankFor(p.id);
      assert.ok(validDrill(bank,lesson.id,p.id,p.pattern),p.id);
      assert.equal(bank.questions.length,20);
      for(const [j,q] of bank.questions.entries()){
        assert.equal(q.id,[code,index+1,j+1].map(n=>String(n).padStart(2,'0')).join('-'));
        assert.deepEqual(Object.keys(q.options).sort(),['A','B','C','D']);
        assert.deepEqual(Object.keys(q.explanations).sort(),['A','B','C','D']);
        for(const [l,explanation] of Object.entries(q.explanations)){
          assert.ok(explanation.startsWith(l===q.answer?'Đúng.':'Sai.'),q.id);
        }
        if(q.type==='dien_khuyet'){
          assert.ok(q.translation_vi);
          assert.equal(q.question.split('\n').at(-1).replace('（　）',q.options[q.answer]),q.solution_ja);
        }
        ids.add(q.id);
        prompts.add(q.question);
        types.add(q.type);
      }
    }
  }
  assert.equal(ids.size,3140);
  assert.equal(prompts.size,3140);
  assert.deepEqual(types,new Set(Object.keys(drillTypes)));
});

test('a drill respects lesson and point locks, keeping older lesson reviews separate',()=>{
  const path=grammarPath(grammarSteps(grammarLessons),emptyStudy());
  const first=grammarLessons[0].points[0].id;
  assert.ok(path.canContinue(drillSession('01',first)));
  assert.ok(!path.canContinue(drillSession('01',grammarLessons[0].points[1].id)));
  assert.ok(!path.canContinue(drillSession('02',grammarLessons[1].points[0].id)));
  assert.ok(!path.questionAvailable('01',drillTarget(first),true));
  assert.ok(!path.questionAvailable('01','retired-drill'));
  assert.ok(!path.lookup.get('01').complete);
});

test('the answer key grades each position and retesting missed positions preserves source order',()=>{
  const bank=bankFor('start');
  const run=startDrill();
  assert.ok(validRun(run));
  run.answers=bank.questions.map(q=>q.answer);
  run.at=20;
  assert.ok(validRun(run));
  assert.deepEqual(missedQuestions(bank,run),[]);
  for(const i of [0,12,19])run.answers[i]=run.answers[i]==='A'?'B':'A';
  assert.deepEqual(missedQuestions(bank,run),[0,12,19]);
  const retry=startDrill(missedQuestions(bank,run));
  retry.answers=[run.answers[0],bank.questions[12].answer];
  retry.at=1;
  assert.ok(validRun(retry));
  assert.deepEqual(missedQuestions(bank,retry),[0]);
  assert.equal(validRun({...retry,selected:'A'}),false);
  assert.equal(validRun({...retry,order:[0,0,0]}),false);
  assert.equal(validRun({...retry,answers:['Z']}),false);
  assert.equal(validRun({...retry,at:5}),false);
  assert.equal(validRun({...retry,order:[20]}),false);
  assert.equal(validDrill(bank,'01','finish','終わる'),false);
  bank.questions[1].options.A=bank.questions[1].options.B;
  assert.equal(validDrill(bank,'01','start','始める'),false);
});
