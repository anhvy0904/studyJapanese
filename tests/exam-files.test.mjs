import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLocalModule} from '../scripts/project-module.mjs';
const {syncExams} = loadLocalModule('examFiles');
const {examDetailSchema} = loadLocalModule('validation');
const {reviewExam} = loadLocalModule('examCorrections');
test('draft PDF publication requires signed source review and legible options',()=>{
  const draft=JSON.parse(fs.readFileSync('public/data/exams/n3-2025-07.json','utf8'));
  const result=examDetailSchema.safeParse({...draft,status:'published'});
  assert.ok(result.error.issues.some(issue=>issue.path[0]==='source'));
  assert.ok(result.error.issues.some(issue=>issue.path.join('.')==='questions.71.options'));
});
test('save and re-read all source files, including legacy fields, without changing review status', t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jlpt-exams-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const f of fs.readdirSync('public/data/exams').filter(n=>n.endsWith('.json')))
    fs.copyFileSync('public/data/exams/'+f,path.join(dir,f));
  for(const {id} of syncExams(dir)){
    const file=id+'.json';
    const original=read(file);
    const normalized=examDetailSchema.parse(original);
    assert.equal(normalized.status,original.status);
    assert.deepEqual(normalized.questions.map(q=>q.review.status),original.questions.map(q=>q.review.status));
    syncExams(dir,normalized);
    const saved=read(file);
    const expected=JSON.parse(JSON.stringify(normalized));
    assert.deepEqual(saved,{...expected,updatedAt:saved.updatedAt});
    const displayed=reviewExam(saved);
    assert.deepEqual(reviewExam(displayed),displayed);
    if(id==='n3-2021-12'){
      const vocab=saved.questions.flatMap(q=>q.explanation.vocabulary||[]);
      assert.equal(vocab.filter(v=>v.reading && v.hiragana===v.reading).length,35);
    }
  }
  const exam=read('n3-2010-12.json'), before=read('index.json');
  const rename=fs.renameSync;
  try {
    fs.renameSync=(from,to)=>{if(to===path.join(dir,'index.json'))throw Error('simulate index failure');return rename(from,to)};
    assert.throws(()=>syncExams(dir,{...exam,title:'Changed'}),/simulate index failure/);
  } finally {fs.renameSync=rename}
  assert.deepEqual(read('n3-2010-12.json'),exam);
  assert.deepEqual(read('index.json'),before);
  assert.deepEqual(syncExams(dir),before);
});
