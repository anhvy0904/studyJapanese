// Compare the public lesson payloads and image bytes to the checked-out build.
import { readFileSync, readdirSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { origins } from './content-origins.mjs';
import { loadLocalModule } from './project-module.mjs';

const read = name => JSON.parse(readFileSync('public/data/'+name+'.json','utf8'));
const { fromTango, fromMimikara } = loadLocalModule('vocabulary');
const { onomatopoeiaBookSchema } = loadLocalModule('onomatopoeia');
const { withPractice, lessonSlice } = loadLocalModule('lessonPractice');
const { grammarLessons } = loadLocalModule('grammarContent');
const { lessonBank } = loadLocalModule('grammarChecks');
const contexts = read('flashcard-context');
const courses = {
  tango:fromTango(read('tango_n3')),
  mimikara:fromMimikara(read('learning/mimikara-n3')),
  ono:onomatopoeiaBookSchema.parse(read('learning/onomatopoeia/index'))
};

const tasks = [];
function compareJson(group, path, value){
  const expected = JSON.parse(JSON.stringify(value));
  tasks.push({group,path,check:async response=>isDeepStrictEqual(expected,await response.json())});
}
for(const [id,source] of Object.entries(courses)){
  const book=withPractice(source,contexts);
  for(const section of book.sections)
    compareJson(id,'/api/lessons/'+id+'/'+section.id,lessonSlice(book,section.id));
}
for(const lesson of grammarLessons)
  compareJson('Try N3','/api/grammar/'+lesson.id,lessonBank(lesson));
const dir='/data/exams/assets/';
for(const file of readdirSync('public'+dir,{recursive:true})){
  if(!file.endsWith('.webp'))continue;
  const path=dir+file.replaceAll('\\','/');
  tasks.push({group:'WebP',path,check:async response=>
    readFileSync('public'+path).equals(Buffer.from(await response.arrayBuffer()))});
}
for(const origin of origins){
  const pending=tasks.slice();
  const totals={};
  async function worker(){
    while(pending.length){
      const {group,path,check}=pending.pop();
      const status=totals[group]??={all:0,matched:0};
      status.all++;
      for(let attempt=0;attempt<2;attempt++){
        try {
          const r=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(22000)});
          if(!r.ok){await r.body?.cancel();throw new Error('HTTP '+r.status);}
          if(!await check(r))throw new Error('Content differs');
          status.matched++;
          break;
        }catch(error){
          if(attempt){console.error(origin+path,error.message);process.exitCode=1;}
        }
      }
    }
  }
  await Promise.all(Array.from({length:4},worker));
  console.log(origin,totals);
}
