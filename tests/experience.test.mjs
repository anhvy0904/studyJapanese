import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLocalModule} from '../scripts/project-module.mjs';
const memory=new Map();
globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k),get length(){return memory.size;},key:i=>[...memory.keys()][i]};
globalThis.window={dispatchEvent(){}};
const {selectLearner}=loadLocalModule('learnerStorage');
const {getAllFlashcards,savePersonalCard,reviewFlashcard}=loadLocalModule('storage');
const {mergeProgress}=loadLocalModule('mergeProgress');
const {snapshot,restoreProgress,guestSnapshot}=loadLocalModule('progressBackup');
test('personal cards preserve source and review date, repeated guest imports preserve both profiles',()=>{
  selectLearner();
  const card=savePersonalCard('人気','にんき','yêu thích','Tango');
  const reviewed=reviewFlashcard(card.id,'good',card.examId);
  assert.ok(reviewed.lastReviewed);
  const same=savePersonalCard(' 人気','にんき','Yêu thích ','Bài đọc');
  assert.equal(same.lastReviewed,reviewed.lastReviewed);
  assert.equal(same.examTitle,'Tango');
  savePersonalCard('人気','ひとけ','bóng người','Bài đọc');
  const guest=guestSnapshot();
  selectLearner('fake');
  assert.equal(getAllFlashcards().length,0);
  savePersonalCard('犬','いぬ','chó','Bài đọc');
  for(let i=0;i<2;i++){
    const before=snapshot('fake');
    restoreProgress({...before,...mergeProgress({},guest.entries,before.entries)},before);
    assert.equal(getAllFlashcards().length,3);
    assert.deepEqual(guestSnapshot().entries,guest.entries);
  }
  selectLearner();
  assert.equal(getAllFlashcards().length,2);
});

const {recordStudyItem,readStudy,updateStudy,STUDY_KEY}=loadLocalModule('study');
const {planSteps,recap,recallQueue}=loadLocalModule('studyCoach');
test('study plans resume after merging, error records keep choices and mix lessons without unlocking',()=>{
  selectLearner('learner2');
  const start='2020-01-01T00:00:00.000Z';
  for(let n=0;n<13;n++){
    recordStudyItem({id:'word'+n,lessonId:'lesson'+n%2,topic:'Tango',href:'/learn/tango',label:'単語'+n,
      correct:false,recall:{meaning:'từ '+n,reading:'たんご'},response:{context:'context',chosen:'a',expected:'b'}});
  }
  const items=Object.values(readStudy().items);
  for(const n of [5,15,30]){
    const plan=planSteps(n,items,[{id:'resume'}],start);
    assert.equal(plan.steps[0],'resume:resume');
    assert.ok(plan.steps.length<=Math.ceil(n/2));
    updateStudy(d=>{d.agenda=plan;});
    const before=snapshot('learner2');
    updateStudy(d=>{d.agenda.index=2;d.agenda.paused=true;});
    const phone=snapshot('learner2');
    const remote=JSON.parse(before.entries[STUDY_KEY]);
    remote.level='N2';
    const merged=JSON.parse(mergeProgress(before.entries,phone.entries,{[STUDY_KEY]:JSON.stringify(remote)}).entries[STUDY_KEY]);
    assert.equal(merged.agenda.index,2);assert.ok(merged.agenda.paused);assert.equal(merged.level,'N2');
  }
  const queue=recallQueue(items,10);
  assert.equal(queue.length,10);
  assert.equal(new Set(queue.map(i=>i.lessonId)).size,2);
  recordStudyItem({...items[0],correct:true,response:{chosen:'b',expected:'b'}});
  const d=readStudy();
  assert.deepEqual(d.items.word0.history.map(h=>h.chosen),['a','b']);
  assert.equal(recap(d,start).errors.length,12);
  assert.equal(Object.keys(d.lessons).length,0);
});

const {activateOffline,unbindOffline}=loadLocalModule('offlineStudy');
const {weeklyReport}=loadLocalModule('studyCoach');
const {dialogues}=loadLocalModule('dialogues');
test('offline replay respects identity, newer reviews, retries and concurrent answers',()=>{
  selectLearner('first');activateOffline();
  const key='jlpt:pending:'+localStorage.getItem('jlpt:offline-active')+':offline-a';
  const answer=JSON.stringify({at:'2020-01-01T00:00:00.000Z',part:0,choice:0});
  localStorage.setItem(key,answer);
  unbindOffline();selectLearner('second');activateOffline();
  assert.ok(localStorage.getItem(key));assert.deepEqual(readStudy().items,{});
  selectLearner('first');
  const now={id:'listening:0',href:'/learn/listening',lessonId:'listening',label:'Test',topic:'Nghe',correct:true};
  recordStudyItem(now);
  const current=readStudy().items[now.id];
  const base=snapshot('first');
  activateOffline();
  const after=readStudy().items[now.id];
  assert.equal(after.history.length,2);assert.equal(after.due,current.due);
  assert.equal(after.correct,true);assert.equal(after.mistakes,1);
  localStorage.setItem(key,answer);activateOffline();
  assert.deepEqual(readStudy().items[now.id],after);
  assert.equal(localStorage.getItem(key),null);
  const cloud=JSON.parse(base.entries[STUDY_KEY]);
  cloud.items[now.id].history.push({at:'2021-01-01T00:00:00.000Z',correct:false,chosen:'test'});
  const both=mergeProgress(base.entries,snapshot('first').entries,{[STUDY_KEY]:JSON.stringify(cloud)});
  assert.equal(JSON.parse(both.entries[STUDY_KEY]).items[now.id].history.length,3);
  assert.equal(weeklyReport(readStudy(),'Nghe').sample,1);
  for(let i=1;i<6;i++)recordStudyItem({...now,id:'listening:'+i,correct:i%2===0});
  assert.equal(weeklyReport(readStudy(),'Nghe').target,'Ôn các câu sai');
});
test('ten unique authored dialogues have one keyed answer, transcript and rendered audio',async()=>{
  const {readFile}=await import('node:fs/promises');
  assert.equal(new Set(dialogues.map(d=>d.src)).size,10);
  for(const d of dialogues){
    assert.equal(new Set(d.options).size,4);
    assert.ok(d.options[d.answer]&&d.why&&d.question&&d.lines.length>=4);
    const file=await readFile(new URL('../public'+d.src,import.meta.url));
    assert.ok(file.length>90000);
  }
});

test('two senses in one source share a folder and can be removed separately',()=>{
  selectLearner('senses');
  const a=savePersonalCard('生','なま','sống','Bài đọc');
  const b=savePersonalCard('生','せい','sự sống','Bài đọc');
  assert.equal(a.examId,b.examId);
  assert.notEqual(a.id,b.id);
  loadLocalModule('storage').removeFlashcard(a.word,a.examId,a.id);
  assert.deepEqual(getAllFlashcards().map(c=>c.id),[b.id]);
});

test('the worker can seek downloaded MP3 audio and leaves private requests alone',async()=>{
  const {readFile}=await import('node:fs/promises');
  const source=await readFile(new URL('../public/sw.js',import.meta.url),'utf8');
  const events={};
  const origin='https://example.test';
  const self={location:{origin},addEventListener:(k,v)=>{events[k]=v;}};
  const caches={open:async name=>{
    assert.equal(name,'jlpt-public-lessons-v1');
    return {match:async key=>key==='/offline-packs/listening/0'?Response.json({audio:'data:audio/mpeg;base64,'+btoa('abcde')}):undefined};
  }};
  new Function('self','caches',source)(self,caches);
  function get(path,range,mode='cors'){
    let result;
    const request={method:'GET',mode,url:origin+path,headers:new Headers(range?{range}:{})};
    events.fetch({request,respondWith:r=>{result=r;}});
    return result;
  }
  assert.equal(get('/api/account',null,'navigate'),undefined);
  assert.equal(get('/api/progress'),undefined);
  const url='/offline-audio/0.mp3';
  const slice=await get(url,'bytes=1-3');
  assert.equal(slice.status,206);assert.equal(slice.headers.get('Content-Range'),'bytes 1-3/5');
  assert.equal(await slice.text(),'bcd');
  assert.equal(await (await get(url,'bytes=-2')).text(),'de');
  assert.equal((await get(url,'bytes=5-')).status,416);
  assert.equal((await get('/offline-audio/1.mp3')).status,404);
  assert.equal(await (await get(url)).text(),'abcde');
});
