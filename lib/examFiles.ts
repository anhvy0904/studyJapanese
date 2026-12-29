import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { examDetailSchema, type ValidatedExamDetail } from './validation';

function summarize(e: ValidatedExamDetail, lastUpdated: string) {
  const { id,title,description,level,status,questions,passages,settings } = e;
  const sectionCounts = { vocabulary:0, grammar:0, reading:0 };
  for (const q of questions) sectionCounts[q.section]++;
  const verifiedQuestions = questions.filter(q=>q.correctOptionId && q.review.status==='verified').length;
  return {
    id,title,description,level,status,questionCount:questions.length,
    timeLimitMinutes:settings.timeLimitMinutes, allowedModes:settings.allowedModes,sectionCounts,
    subtypes:Array.from(new Set(questions.map(q=>q.subtype))),
    tags:Array.from(new Set(questions.flatMap(q=>q.tags ?? []))),
    hasUnverifiedAnswers:status==='draft' || verifiedQuestions !== questions.length,
    stats:{
      questionsWithText:questions.filter(q=>q.questionText.trim()).length,
      verifiedQuestions,totalQuestions:questions.length,
      passagesWithText:passages.filter(p=>p.text.trim()).length,totalPassages:passages.length,
    },
    lastUpdated,
  };
}

// Both CLI and local admin validate the entire prospective catalog before any replacement.
export function syncExams(directory: string, change?: ValidatedExamDetail) {
  fs.mkdirSync(directory,{recursive:true});
  const lock = path.join(directory,'.catalog.lock');
  const handle = fs.openSync(lock,'wx');
  const temp = path.join(directory,'.'+randomUUID());
  const nextIndex = temp+'.index';
  const rollback = temp+'.previous';
  try {
    const index = path.join(directory,'index.json');
    const previous = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index,'utf8')) : [];
    const files = new Set(fs.readdirSync(directory).filter(f=>f.endsWith('.json') && f!=='index.json'));
    const replacement = change ? change.id+'.json' : '';
    if (change) {
      if (change.id === 'index' || !/^[a-z0-9-]+$/.test(change.id)) throw Error('ID đề không hợp lệ');
      files.add(replacement);
    }
    const catalog = Array.from(files).sort().map(file=>{
      const target = path.join(directory,file);
      const updating = file === replacement;
      const raw = updating ? {...change, updatedAt:new Date().toISOString()} : JSON.parse(fs.readFileSync(target,'utf8'));
      const exam = examDetailSchema.parse(raw);
      if (file !== exam.id+'.json') throw Error('ID không khớp tên tệp '+file);
      const date = typeof raw.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw.updatedAt)
        ? raw.updatedAt.slice(0,10) : previous.find((i:{id:string})=>i.id===exam.id)?.lastUpdated ??
          fs.statSync(target).mtime.toISOString().slice(0,10);
      if (updating) fs.writeFileSync(temp,JSON.stringify(exam,null,2));
      return summarize(exam,date);
    });
    fs.writeFileSync(nextIndex,JSON.stringify(catalog,null,2));
    const target = path.join(directory,replacement);
    const existed = !!change && fs.existsSync(target);
    if (existed) fs.copyFileSync(target,rollback);
    if (change) fs.renameSync(temp,target);
    try {
      fs.renameSync(nextIndex,index);
    } catch (err) {
      if (existed) fs.renameSync(rollback,target);
      else if (change) fs.unlinkSync(target);
      throw err;
    }
    if (existed) fs.rmSync(rollback,{force:true});
    return catalog;
  } finally {
    fs.closeSync(handle);
    for (const file of [lock,temp,nextIndex]) fs.rmSync(file,{force:true});
  }
}
