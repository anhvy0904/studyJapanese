import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLocalModule } from '../scripts/project-module.mjs';

const { mergeProgress } = loadLocalModule('mergeProgress');
const { emptyStudy, validStudy, STUDY_KEY } = loadLocalModule('study');
const { grammarPath } = loadLocalModule('grammarPath');
const { validateBackup, isProgressKey } = loadLocalModule('progressBackup');
const cards = 'jlptn3:v1:flashcards_list', marks = 'jlptn3:v1:bookmarks';
const notes = 'jlptn3:v2:session:grammar:notes', attempts = 'jlptn3:v1:attempts';
const encode = obj => Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,JSON.stringify(v)]));
function merge(key,old,local,remote) {
  const entry = value => value === undefined ? {} : encode({[key]:value});
  const {entries} = mergeProgress(entry(old),entry(local),entry(remote));
  validateBackup({owner:'A',version:2,exportedAt:new Date().toISOString(),entries},'A');
  return JSON.parse(entries[key]);
}

test('first login, empty browser and partial loss cannot clear existing groups or expose another account',()=>{
  const local = encode({[marks]:['web']});
  const remote = encode({[marks]:['app'],[notes]:{a:{draft:'old'}}});
  for (const [a,b] of [[{},remote],[remote,{}],[encode({[marks]:['app']}),remote]]) {
    assert.deepEqual({...mergeProgress(remote,a,b).entries},remote);
  }
  const out = mergeProgress({},local,remote).entries;
  assert.deepEqual(JSON.parse(out[marks]),['app','web']);
  assert.equal(out[notes],remote[notes]);
  assert.deepEqual(mergeProgress({},local,out).entries,out);
  for (const key of ['jlpt_admin_secret','jlpt:counter-source','jlpt:user:B:'+marks,'jlpt_session','jlpt:identity-changed']) {
    assert.equal(isProgressKey(key),false);
  }
});

test('separate grammar ticks, quiz mastery and previously unlocked lessons survive first merge',()=>{
  const key='grammar:patterns:01', a=emptyStudy(), b=emptyStudy();
  const steps=[{id:'01',points:['x','y']},{id:'02',points:['z']}];
  a.lessons[key]={id:key,exposed:false,completedPoints:['x'],updatedAt:'1',passed:true};
  b.lessons[key]={id:key,exposed:false,completedPoints:['y'],updatedAt:'2'};
  a.lessons.other={id:'other',updatedAt:'1',exposed:true};
  const result = merge(STUDY_KEY,undefined,a,b);
  assert.ok(validStudy(result));
  assert.equal(result.lessons[key].passed,true);
  assert.equal(result.lessons.other.exposed,true);
  assert.equal(grammarPath(steps,result).lookup.get('02').open,true);
  delete a.lessons[key].completedPoints;
  assert.equal(grammarPath(steps,merge(STUDY_KEY,undefined,a,b)).lookup.get('02').open,true);
});

test('same-day increments from different devices are counted once even if an upload is replayed',()=>{
  const a=emptyStudy(), b=emptyStudy();
  a.days.today={seconds:110,learned:['one'],reviewed:[],bySource:{seconds:{aaaaaaaaaaaaaaaa:10}}};
  b.days.today={seconds:115,learned:['two'],reviewed:['one'],bySource:{seconds:{bbbbbbbbbbbbbbbb:15}}};
  const out=merge(STUDY_KEY,undefined,a,b);
  assert.equal(out.days.today.seconds,125);
  assert.deepEqual(out.days.today.learned,['two','one']);
  assert.deepEqual(merge(STUDY_KEY,undefined,a,out),out);
  const report='jlptn3:v2:session:grammar:report';
  const x={q:{right:4,help:0,wrong:1,bySource:{right:{aaaaaaaaaaaaaaaa:1}}}};
  const y={q:{right:4,help:2,wrong:0,bySource:{right:{bbbbbbbbbbbbbbbb:1}}}};
  const combined=merge(report,undefined,x,y);
  assert.equal(combined.q.right,5);
  assert.equal(combined.q.help,2);
  assert.equal(combined.q.wrong,1);
  assert.deepEqual(merge(report,undefined,x,combined),combined);
});

test('explicit removal, unrelated additions, review schedules and same-word cards from different exams',()=>{
  assert.deepEqual(merge(marks,['a','b'],['b','c'],['a','b','d']),['b','d','c']);
  const card={word:'一',reading:'いち',meaning:'một',examId:'n3',addedAt:'0'};
  const other={...card,examId:'n2'};
  const next={...card,lastReviewed:'3',dueDate:'5'};
  assert.deepEqual(merge(cards,[card],[next],[card,other]),[next,other]);
  assert.deepEqual(merge(cards,[card],[],[card,other]),[other]);
  assert.deepEqual(merge(cards,[card],[],[next]),[next]);
  assert.throws(()=>merge(cards,undefined,[card,next],[other]),/Duplicate/);
  const learning='jlptn3:v1:learning_progress';
  const old={completedVerbLessons:['te'],quizHistory:[]};
  const a={completedVerbLessons:['te','ta'],quizHistory:[{timestamp:'2'}]};
  const b={completedVerbLessons:['te','ba'],quizHistory:[{timestamp:'1'}]};
  const both=merge(learning,old,a,b);
  assert.deepEqual(both.completedVerbLessons,['te','ba','ta']);
  assert.equal(both.quizHistory.length,2);
});

test('different attempts and concurrent answers merge without changing a submitted grade',()=>{
  const old={attemptId:'a',examId:'n3',mode:'exam',startedAt:'1',elapsedSeconds:20,status:'in_progress',answers:{}};
  const a={...old,answers:{a:'A'}}, b={...old,answers:{b:'B'}};
  const result=merge(attempts,[old],[a],[b,{...b,attemptId:'b'}]);
  assert.equal(result.length,2);
  assert.deepEqual(result.find(x=>x.attemptId==='a').answers,{a:'A',b:'B'});
  const final={...a,status:'completed',score:9,gradingRevision:'r1'};
  assert.deepEqual(merge(attempts,[old],[final],[b]),[final]);
});

test('notes merge by field, translations by row and randomized quiz sessions stay intact',()=>{
  const a={x:{saved:true,draft:'local'}}, b={x:{saved:false},y:{draft:'remote'}};
  assert.deepEqual(merge(notes,{x:{saved:true}},a,b),{x:{saved:false,draft:'local'},y:b.y});
  const t='vuyanh-translation-v2:lesson:vi-ja';
  const local={rows:[{answer:'猫'},{answer:''}],elapsed:45};
  const cloud={rows:[{answer:''},{answer:'犬'}],elapsed:50};
  assert.deepEqual(merge(t,undefined,local,cloud).rows,[{answer:'猫'},{answer:'犬'}]);
  const run={order:[2,1,0],answers:['A','C'],at:2,selected:null};
  const other={order:[0,1,2],answers:['C'],at:1,selected:'B'};
  assert.deepEqual(merge('jlptn3:v2:session:quiz',undefined,run,other),run);
});

test('a returning learner keeps previous scores, order, due dates, notes and unlocks after two offline devices reconnect',()=>{
  const key='jlptn3:v2:session:tango:1-1:quiz';
  const study=emptyStudy();
  study.lessons['tango:1-1']={id:'tango:1-1',passed:true,exposed:true,accuracy:.6,coverage:1,updatedAt:'1'};
  const before=encode({[key]:{queue:[3,1,2],results:[],index:0},
    [attempts]:[{attemptId:'past',examId:'2021',status:'completed',score:19,answers:{q:'1'}}],
    [cards]:[{word:'母親',meaning:'mẹ',reading:'ははおや',examId:'test',addedAt:'1',dueDate:'2027-01-01'}],
    [notes]:{g:{draft:'original'}},[STUDY_KEY]:study});
  const web={...before,...encode({[key]:{queue:[3,1,2],results:[true],index:1}})};
  const phone={...before,...encode({[notes]:{g:{draft:'original',saved:true}}})};
  for(const [a,b] of [[web,phone],[phone,web]]) {
    const after=mergeProgress(before,a,b).entries;
    assert.deepEqual({...after},{...web,[notes]:phone[notes]});
    assert.deepEqual(mergeProgress(before,a,after).entries,after);
    assert.throws(()=>validateBackup({owner:null,entries:after,version:2,exportedAt:new Date().toISOString()},'A'));
  }
});
