import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLocalModule} from '../scripts/project-module.mjs';
const {reviewExam,reviewQuestion}=loadLocalModule('examCorrections');
const {reviewGrammar}=loadLocalModule('grammarPractice');
const read=p=>JSON.parse(readFileSync('public/data/'+p+'.json','utf8'));
test('preview is identical to learner view, including subsequent edits',()=>{
  const ids=['kr_15','kw_05','n3-best-moshi-02-gr-001'];
  let tested=0;
  for(const {id} of read('exams/index')){
    const source=read('exams/'+id);
    const displayed=reviewExam(source);
    for(const q of source.questions.filter(q=>ids.includes(q.id))){
      const preview=reviewQuestion(q);
      const learned=displayed.questions.find(p=>p.id===q.id);
      assert.deepEqual(preview.options,learned.options);
      assert.equal(preview.questionText,learned.questionText);
      assert.equal(preview.explanation.summaryVi,learned.explanation.summaryVi);
      const edited={...preview,editedContent:true,questionText:'edited',explanation:{...preview.explanation,summaryVi:'changed'}};
      assert.deepEqual(reviewQuestion(edited),edited);
      tested++;
    }
  }
  assert.equal(tested,3);
  const list=reviewGrammar('keigo',read('learning/quizzes/keigo-quizzes'));
  assert.equal(list.find(q=>q.id==='q-keigo-001').topicId,'kenjougo');
  assert.deepEqual(reviewGrammar('keigo',list),list);
  const edited=list.map(q=>({...q,editedContent:true,promptVi:'edited'}));
  assert.deepEqual(reviewGrammar('keigo',edited),edited);
});
