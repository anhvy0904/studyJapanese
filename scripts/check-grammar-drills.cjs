// Isolated guest browser. Runs locally after build, or against the live site with --production.
const assert=require('node:assert/strict');
const http=require('node:http');
const next=require('next');
const {chromium,webkit}=require('playwright');
const {finishReading}=require('./grammar-path-steps.cjs');

async function run(){
  const {loadLocalModule}=await import('./project-module.mjs');
  const {grammarLessons}=loadLocalModule('grammarContent');
  const {drillFile,drillTarget}=loadLocalModule('grammarDrill');
  const {quizUrl}=loadLocalModule('grammar');
  const read=point=>require('../public'+drillFile(point));
  const useTouch=process.argv.includes('--webkit');
  const browser=useTouch?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const live=process.argv.includes('--production');
  let app,server;
  let root='https://websitereviewjlpt.vercel.app';
  try{
    if(!live){
      app=next({dev:false,hostname:'127.0.0.1'});
      await app.prepare();
      server=http.createServer(app.getRequestHandler());
      await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
      root='http://127.0.0.1:'+server.address().port;
    }
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:useTouch});
    page.setDefaultTimeout(live?35000:18000);
    const errors=[],loaded=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',r=>{if(r.url().includes('/data/grammar-practice/'))loaded.push(new URL(r.url()).pathname)});
    const dialog=page.getByRole('dialog');
    const button=name=>dialog.getByRole('button',{name,exact:true});
    const trigger=point=>page.locator('#m-'+point).getByRole('button',{name:'Trắc nghiệm 20 câu',exact:true});
    const choose=l=>dialog.locator('.drill-choice').nth('ABCD'.indexOf(l));
    const click=el=>useTouch?el.tap():el.click();
    const first=read('start');
    const answer=i=>first.questions[i].answer;
    const shot=async name=>{
      if(process.env.DRILL_SHOTS==='1')await page.screenshot({path:'../drill-'+name+'.png'});
    };
    await page.goto(root+'/learn/grammar/01#m-start');
    await trigger('start').waitFor();
    assert.deepEqual(loaded,[]);
    await page.route('**'+drillFile('start'),r=>r.abort(),{times:1});
    await click(trigger('start'));
    await click(button('Thử lại'));
    await button('Kiểm tra').waitFor();
    assert.ok(await button('Kiểm tra').isDisabled());
    assert.deepEqual(loaded,[drillFile('start'),drillFile('start')]);
    await shot('question');
    const bad=answer(0)==='A'?'B':'A';
    await click(choose(bad));
    await click(button('Kiểm tra'));
    await dialog.getByText('Chưa đúng.',{exact:false}).first().waitFor();
    await shot('wrong');
    await click(dialog.locator('summary'));
    assert.equal(await dialog.locator('.drill-feedback details p').count(),4);
    await click(button('Câu tiếp'));
    await click(choose(answer(1)));
    await click(button('Đóng'));
    await dialog.waitFor({state:'detached'});
    await click(trigger('start'));
    await dialog.getByText(/Câu 2\/20/).waitFor();
    await page.reload();
    await dialog.getByText(/Câu 2\/20/).waitFor();
    assert.equal(await choose(answer(1)).getAttribute('aria-pressed'),'true');
    for(let index=1;index<20;index++){
      if(index>1)await click(choose(answer(index)));
      if(index===19)await shot('matching');
      await click(button('Kiểm tra'));
      await dialog.getByText('Chính xác!',{exact:false}).first().waitFor();
      await click(button(index===19?'Xem kết quả':'Câu tiếp'));
    }
    await dialog.getByText(/Đúng 19\/20 câu/).waitFor();
    await shot('result');
    await click(button('Làm lại 1 câu sai'));
    await dialog.getByText(/Câu 1\/1 ·/).waitFor();
    await click(choose(answer(0)));
    await click(button('Kiểm tra'));
    await click(button('Xem kết quả'));
    await dialog.getByText(/Đúng 1\/1 câu/).waitFor();
    await click(button('Làm lại 20 câu'));
    await button('Kiểm tra').waitFor();
    assert.ok(await button('Kiểm tra').isDisabled());
    await click(button('Đóng'));
    assert.equal(await page.locator('article[id^=m-]').count(),1);
    assert.ok(!await page.locator('#m-start .try-tick input').isChecked());
    await page.goto(root+'/learn/grammar');
    await page.locator('summary').filter({hasText:'Báo cáo theo mẫu'}).click();
    await page.locator('a[href*="target=start-drill"]').waitFor();
    console.log('PASS load on demand, network retry, all 9 types, explanations, resume, feedback, retry, report and locks');
    if(!process.argv.includes('--all')){
      assert.deepEqual(errors,[]);
      return;
    }
    await page.setViewportSize({width:320,height:780});
    let total=0;
    for(const unit of grammarLessons){
      await page.goto(root+'/learn/grammar/'+unit.id);
      await finishReading(page,unit);
      for(const point of unit.points){
        const bank=read(point.id);
        await trigger(point.id).dispatchEvent('click');
        await dialog.locator('.drill-choice').first().waitFor();
        assert.ok(page.url().endsWith(quizUrl(unit.id,drillTarget(point.id))));
        await dialog.evaluate(async(d,questions)=>{
          const find=s=>d.querySelector(s);
          const press=async el=>{el.click();await Promise.resolve()};
          const plain=s=>s.replace(/【([^】\s][^】]*)】/g,'$1');
          for(const q of questions){
            const check=(ok,reason)=>{if(!ok)throw Error(q.id+' '+reason)};
            const prompt=Array.from(d.querySelectorAll('#drill-question p'),p=>p.textContent).join('\n');
            check(prompt===plain(q.question),'prompt');
            const choices=Array.from(d.querySelectorAll('.drill-choice'));
            check(choices.length===4,'options');
            for(const [i,l] of [...'ABCD'].entries()){
              check(choices[i].querySelector('span').textContent===plain(q.options[l]),'choice '+l);
            }
            await press(choices['ABCD'.indexOf(q.answer)]);
            await press(find('.drill-actions button'));
            check(find('.drill-result.is-right'),'grade');
            const feedback=find('.drill-feedback').textContent;
            check(feedback.includes(q.solution_ja)&&feedback.includes(q.note_vi),'solution');
            for(const why of Object.values(q.explanations))check(feedback.includes(plain(why)),'explanation');
            const panel=find('#practice');
            check(panel.scrollWidth<=panel.clientWidth+1,'overflow');
            await press(find('.drill-actions button'));
          }
        },bank.questions);
        await dialog.getByText(/Đúng 20\/20 câu/).waitFor();
        await button('Quay lại mẫu').dispatchEvent('click');
        await dialog.waitFor({state:'detached'});
        total+=bank.questions.length;
      }
      console.log('PASS',unit.id,total);
    }
    assert.equal(total,3140);
    assert.equal(new Set(loaded).size,157);
    const sessions=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('jlptn3:v2:study')).sessions)
      .filter(s=>s.drill&&s.finished&&s.drill.checked===20&&s.drill.correct===20).length);
    assert.equal(sessions,157);
    console.log('PASS 157 unique question banks, 3140 correct answers and 157 finished sessions');
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    server?.close();
    await app?.close();
  }
}
run().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)});
