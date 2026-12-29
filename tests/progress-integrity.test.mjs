import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLocalModule} from '../scripts/project-module.mjs';
const {deleteAttempt,saveQuestionReport,saveSurvey}=loadLocalModule('storage');
const {snapshot,restoreProgress,validateBackup}=loadLocalModule('progressBackup');
const {selectLearner}=loadLocalModule('learnerStorage');
const A='jlptn3:v1:attempts',S='jlptn3:v1:surveys',R='jlptn3:v1:question_reports',T='jlptn3:v2:study';
let blocked;
const values=new Map();
const set=(key,v)=>values.set(key,JSON.stringify(v));
const read=key=>JSON.parse(values.get(key));
test.beforeEach(t=>{
  blocked=null;
  values.clear();
  selectLearner();
  globalThis.window={};
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{delete globalThis.window; delete globalThis.localStorage; if(original)Object.defineProperty(globalThis,'localStorage',original)});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    get length(){return values.size},key:i=>[...values.keys()][i],
    getItem:k=>values.get(k)??null, removeItem:k=>values.delete(k),
    setItem:(k,v)=>{if(k===blocked)throw Error('quota');values.set(k,v)}
  }});
});
for(const n of [1,2])test('delete latest of '+n+' attempts atomically',()=>{
  const rows=Array.from({length:n},(_,i)=>({attemptId:String(i),examId:'a',answers:{q:'1'},status:'completed',startedAt:'2026-01-0'+(i+1)}));
  const id=String(n-1);
  set(A,rows);
  set(S,rows.map(({attemptId})=>({attemptId})));
  set(T,{items:{'exam:a:q':{},'exam:b:q':{}},sessions:{['exam:'+id]:{}}});
  blocked=S;
  assert.equal(deleteAttempt(id),false);
  assert.deepEqual(read(A),rows);
  blocked=null;
  assert.equal(deleteAttempt(id),true);
  assert.deepEqual(read(A),rows.slice(0,-1));
  assert.equal(read(S).length,n-1);
  assert.deepEqual(read(T),{items:{'exam:b:q':{}},sessions:{}});
});
test('feedback is saved locally only on successful writes',()=>{
  blocked=R;
  assert.equal(saveQuestionReport({}),false);
  blocked=S;
  assert.equal(saveSurvey({}),false);
  assert.equal(saveQuestionReport({questionId:'q'}),true);
  assert.equal(read(R)[0].questionId,'q');
});
test('file import protects secrets, accounts, intervening writes and rolls back on quota',()=>{
  set('jlpt_admin_secret','private');
  set('jlpt:user:other:'+A,[]);
  set(A,[]);
  const initial=snapshot(null);
  assert.deepEqual(Object.keys(initial.entries),[A]);
  const next={...initial,entries:{[R]:'[{}]'}};
  assert.throws(()=>validateBackup(next,'other'));
  assert.throws(()=>validateBackup({...next,entries:{jlpt_admin_secret:'1'}},null));
  assert.throws(()=>validateBackup({...next,entries:{[A]:'[{}]'}},null));
  blocked=R;
  assert.throws(()=>restoreProgress(next,initial),/Đã giữ lại/);
  assert.deepEqual(read(A),[]);
  set(S,[]);
  assert.throws(()=>restoreProgress(next,initial),/vừa thay đổi/);
  assert.equal(read('jlpt_admin_secret'),'private');
  assert.deepEqual(read('jlpt:user:other:'+A),[]);
});
