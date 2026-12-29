import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLocalModule } from '../scripts/project-module.mjs';
const {grammarLessons:units}=loadLocalModule('grammarContent');
const {checkGrammar,questionsFor,indexOfLessons,searchKey}=loadLocalModule('grammar');
const {courseSections,matchesLevel}=loadLocalModule('study');
const bank=units.flatMap(questionsFor);
test('grammar publication, examples and answer keys',()=>{
  checkGrammar(units,bank);
  assert.equal(bank.length,units.reduce((n,u)=>n+2*u.points.length,0));
  for(const u of units)for(const p of u.points){
    assert.equal(new Set(p.examples.map(e=>e.ja)).size,2,p.id);
    assert.ok(bank.some(q=>q.point===p.id&&q.kind==='form'));
    assert.ok(bank.some(q=>q.point===p.id&&q.kind==='meaning'));
  }
  assert.deepEqual(indexOfLessons([]),[]);
  assert.ok(!JSON.stringify(indexOfLessons(units)).includes('examples'));
  assert.equal(searchKey('Trong lúc'),searchKey('trong luc'));
});
test('reject duplicates, missing sources, broken targets and invalid answers',()=>{
  assert.throws(()=>checkGrammar([...units,units[0]],bank));
  const copy=structuredClone(units);
  copy[0].points[0].source='';
  assert.throws(()=>checkGrammar(copy,bank));
  for(const invalid of [{point:'missing'},{answer:'none'}])
    assert.throws(()=>checkGrammar(units,[{...bank[0],...invalid}]));
});
test('N3 grammar is separate from vocabulary and other levels',()=>{
  for(const level of ['N3','N2','N1']){
    const view=courseSections([{id:'patterns'},{id:'keigo'},{id:'verb-forms'}],level);
    assert.equal(view.discovery.length,level==='N3'?3:2);
    assert.equal(view.vocabulary.length,0);
    assert.equal(matchesLevel('grammar:patterns:start',level),level==='N3');
  }
});

test('grammar notebook and saved attempt survive backup in their profile',()=>{
  const {snapshot,restoreProgress}=loadLocalModule('progressBackup');
  const {selectLearner,learnerStorage}=loadLocalModule('learnerStorage');
  const items=new Map();
  global.localStorage={get length(){return items.size},key:i=>Array.from(items.keys())[i],getItem:k=>items.get(k)??null,
    setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
  const key='jlptn3:v2:session:grammar:notes';
  selectLearner('one');
  learnerStorage.setItem(key,JSON.stringify({start:{saved:true,draft:'春'}}));
  learnerStorage.setItem('jlptn3:v2:session:grammar:patterns:01:quiz',JSON.stringify({at:2}));
  const before=snapshot('one');
  selectLearner('two');
  assert.equal(learnerStorage.getItem(key),null);
  selectLearner('one');
  learnerStorage.removeItem(key);
  restoreProgress(before,snapshot('one'));
  assert.deepEqual(snapshot('one').entries,before.entries);
  selectLearner();
  delete global.localStorage;
});

import { readFileSync } from 'node:fs';
const {lessonBank}=loadLocalModule('grammarChecks');
const {examGrammar,translationGrammar,comparisons}=loadLocalModule('grammarLinks');
const {pickReview}=loadLocalModule('grammarReview');
const all=units.flatMap(lessonBank);
test('coverage of 21 units, eight review pairs, retired items and full order of each star',()=>{
  assert.equal(units.length,21);
  assert.equal(bank.length,314);
  assert.equal(all.length,330);
  checkGrammar(units,all);
  for(const kind of ['star','passage']){
    const items=all.filter(q=>q.kind===kind);
    assert.equal(items.length,8);
    assert.equal(new Set(items.map(q=>q.context.split('\n')[0])).size,8);
    for(const q of items) assert.ok(q.example.ja.startsWith(q.answer,q.example.offset));
  }
  const star=all.find(q=>q.order);
  assert.throws(()=>checkGrammar(units,[{...star,star:8}]));
  for(const [left,right] of comparisons)for(const key of [left,right])assert.ok(bank.some(q=>q.point===key),key);
});
test('published exam keys and translation sentences lead to the corresponding senses',()=>{
  const get=name=>JSON.parse(readFileSync(new URL('../public/data/exams/'+name+'.json',import.meta.url),'utf8'));
  const published=get('index').filter(e=>e.status==='published').flatMap(e=>get(e.id).questions);
  for(const [id,[unit,point,answer]] of Object.entries(examGrammar)){
    const item=published.find(q=>q.id===id);
    assert.ok(item,id);
    assert.equal(item.options.find(o=>o.id===item.correctOptionId)?.text,answer);
    assert.ok(all.some(q=>q.point===point&&q.unit===unit));
  }
  const translation=loadLocalModule('translation-lessons').translationLessons.find(l=>l.id==='kyoto-bus');
  for(const [i,[unit,point,part]] of Object.entries(translationGrammar)){
    assert.ok(translation.sentences[i].includes(part));
    assert.ok(all.some(q=>q.point===point&&q.unit===unit));
  }
});
test('search, different senses, due questions, weak point priority and small pools',()=>{
  const dir=indexOfLessons(units);
  const find=k=>dir.flatMap(l=>l.points.filter(p=>[p.meaning,p.reading,p.pattern].some(x=>searchKey(x).includes(searchKey(k)))));
  assert.equal(find('うちに').length,2);
  assert.ok(find('trong luc').some(p=>p.id==='chance'));
  assert.ok(find('ぎみ').some(p=>p.id==='slight'));
  const empty=loadLocalModule('study').emptyStudy();
  const small=dir.filter(l=>l.id==='07');
  assert.equal(pickReview(small,empty,30).length,2);
  empty.items['grammar:patterns:recall-form']={id:'grammar:patterns:recall-form',correct:false,mistakes:1,updatedAt:'2026-02-20'};
  assert.equal(pickReview(dir,empty,10)[0].id,'recall-form');
  const picks=pickReview(dir,empty,30);
  assert.equal(new Set(picks.map(p=>p.id)).size,30);
});

test('edition diff handles repeat import, renumbering, splits, corrections and retirement without mutating published units',()=>{
  const {compareGrammar}=loadLocalModule('grammarImport');
  const before=structuredClone(units);
  const same=compareGrammar(units,structuredClone(units));
  assert.equal(same.reused.length,157);
  assert.deepEqual(same.added,[]);
  assert.deepEqual(same.retired,[]);
  assert.deepEqual(same.rekey,[]);
  const next=structuredClone(units);
  next[0].id='new01';
  const extra={...next[0].points[0],id:'new-sense'};
  next[0].points.push(extra);
  assert.throws(()=>compareGrammar(units,next),/Trùng cách dùng/);
  extra.meaning='Một nghĩa riêng';
  next[0].points.splice(1,1);
  next[0].points[0].form='Đổi đáp án';
  const changes=compareGrammar(units,next);
  assert.ok(changes.added.includes('new-sense'));
  assert.ok(changes.rekey.includes('start-form'));
  assert.ok(changes.moved.includes('start'));
  assert.ok(changes.retired.includes('finish-meaning'));
  assert.deepEqual(units,before);
});
