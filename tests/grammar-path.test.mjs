import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLocalModule } from '../scripts/project-module.mjs';

const { grammarLessons }=loadLocalModule('grammarContent');
const { grammarSteps,grammarPath,markGrammarPoint }=loadLocalModule('grammarPath');
const { emptyStudy,readStudy,validStudy,STUDY_KEY,recordLesson }=loadLocalModule('study');
const { selectLearner,learnerStorage }=loadLocalModule('learnerStorage');
const { snapshot,restoreProgress,validateBackup }=loadLocalModule('progressBackup');
const { lessonBank }=loadLocalModule('grammarChecks');
const steps=grammarSteps(grammarLessons);
const prefix='grammar:patterns:';
function isolated(t){
  const map=new Map();
  global.window=new EventTarget();
  global.localStorage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  t.after(()=>{selectLearner();delete global.window;delete global.localStorage;});
}
const current=()=>grammarPath(steps,readStudy());
const check=(unit,point)=>markGrammarPoint(steps,unit.id,point,'Bài '+unit.id);

test('a learner can only check the next point, with separate quiz and reading progress',t=>{
  isolated(t);
  const first=steps[0];
  check(steps[1],steps[1].points[0]);
  check(first,first.points[1]);
  assert.equal(current().next.count,0);
  assert.equal(current().lookup.get('02').open,false);
  check(first,first.points[0]);
  check(first,first.points[0]);
  const path=current();
  assert.equal(path.next.count,1);
  assert.equal(path.next.href,'/learn/grammar/01#m-'+first.points[1]);
  assert.equal(path.canContinue(prefix+'01:quiz'),false);
  assert.equal(path.canContinue(prefix+'02:quiz'),false);
  assert.equal(path.canContinue(prefix+'review:quiz:ids=start-meaning'),true);
  assert.equal(path.canContinue(prefix+'review:quiz:ids=start-meaning,finish-form'),false);
  assert.equal(path.canContinue(prefix+'01:quiz:finish-form:review'),true);
  assert.equal(path.questionAvailable('01','tell-star'),false);
  assert.equal(path.questionAvailable('01','retired-form'),false);
  assert.equal(readStudy().lessons[prefix+'01'].exposed,false);
  first.points.slice(1).forEach(p=>check(first,p));
  assert.equal(current().done,1);
  assert.equal(current().next.id,'02');
  assert.equal(readStudy().sessions[prefix+'path'].href,current().next.href);
  assert.equal(current().canContinue(prefix+'01:quiz'),true);
  recordLesson(prefix+'01',[{entryId:'start-meaning',correct:false}],1);
  assert.equal(current().done,1);
  assert.equal(readStudy().lessons[prefix+'01'].accuracy,0);
});

test('21 lessons and every question open in syllabus order, including supplemental lessons',t=>{
  isolated(t);
  for(const [index,unit] of steps.entries()){
    assert.equal(current().next.id,unit.id);
    assert.equal(current().done,index);
    for(const [i,p] of unit.points.entries()){
      assert.equal(current().next.current,p);
      assert.equal(current().next.count,i);
      assert.equal(current().questionAvailable(unit.id,p+'-form',true),false);
      check(unit,p);
      assert.equal(current().questionAvailable(unit.id,p+'-form',true),true);
    }
    for(const q of lessonBank(grammarLessons[index]))assert.ok(current().questionAvailable(unit.id,q.id,true),q.id);
  }
  assert.equal(current().done,21);
  assert.equal(current().next,undefined);
  assert.equal(readStudy().sessions[prefix+'path'],undefined);
  assert.equal(Object.values(readStudy().days).flatMap(d=>d.learned).length,157);
});

test('legacy completions survive and a gap never unlocks a later lesson',()=>{
  const data=emptyStudy();
  for(const id of ['01','03'])data.lessons[prefix+id]={id:prefix+id,exposed:true,updatedAt:'2026-01-01'};
  const path=grammarPath(steps,data);
  assert.equal(path.done,1);
  assert.equal(path.next.id,'02');
  assert.equal(path.lookup.get('03').open,false);
  assert.equal(path.lookup.get('03').learned(steps[2].points[0]),false);
  assert.equal(path.canContinue(prefix+'03:quiz'),false);
  data.lessons[prefix+'01'].completedPoints=[steps[0].points[1]];
  assert.equal(grammarPath(steps,data).next.count,0);
});

test('an older missed ordering question cannot open a whole-lesson review early',()=>{
  const {pickReview}=loadLocalModule('grammarReview');
  const unit=grammarLessons[0];
  const point=unit.points.find(p=>p.id==='tell');
  const data=emptyStudy();
  data.lessons[prefix+'01']={exposed:false,completedPoints:steps[0].points.slice(0,3)};
  const id=prefix+'tell-star';
  data.items[id]={id,correct:false,updatedAt:'2026-01-01'};
  const path=grammarPath(steps,data);
  assert.ok(path.next.learned(point.id));
  const [pick]=pickReview([{...unit,points:[point]}],data,5,path.questionAvailable);
  assert.ok(path.questionAvailable(unit.id,pick.id,true));
  assert.notEqual(pick.id,'tell-star');
});

test('checked IDs are validated, backed up, restored and isolated by learner',t=>{
  isolated(t);
  selectLearner('first');
  check(steps[0],'start');
  const saved=snapshot('first');
  assert.ok(validateBackup(saved,'first'));
  selectLearner('second');
  assert.equal(current().next.count,0);
  assert.throws(()=>validateBackup(saved,'second'));
  selectLearner('first');
  learnerStorage.removeItem(STUDY_KEY);
  restoreProgress(saved,snapshot('first'));
  assert.equal(current().next.count,1);
  const invalid=readStudy();
  invalid.lessons[prefix+'01'].completedPoints=['start','start'];
  assert.equal(validStudy(invalid),false);
  invalid.lessons[prefix+'01'].completedPoints=[123];
  assert.equal(validStudy(invalid),false);
});

test('a failed write cannot unlock a step or replace the stored record',t=>{
  isolated(t);
  let errors=0;
  window.addEventListener('study-storage-error',()=>errors++);
  localStorage.setItem=()=>{throw Error('quota')};
  check(steps[0],'start');
  assert.equal(errors,1);
  assert.equal(current().next.count,0);
});
