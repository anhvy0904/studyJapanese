// Run after a local production build, or pass --production to check the public release.
// This test uses a fresh, isolated browser profile and never connects to Turso.
const assert = require('node:assert/strict');
const http = require('node:http');
const next = require('next');
const { chromium } = require('playwright');

async function run() {
  let app,server;
  let base='https://websitereviewjlpt.vercel.app';
  const live=process.argv.includes('--production');
  if (!live) {
    app=next({dev:false,hostname:'127.0.0.1'});
    await app.prepare();
    server=http.createServer(app.getRequestHandler());
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base='http://127.0.0.1:'+server.address().port;
  }
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    await require('./check-release-bell.cjs')(browser, base);
    await require('./check-lesson-tools.cjs')(browser, base);
    const page = await browser.newPage({viewport:{width:360,height:800}});
    page.setDefaultTimeout(live?30000:16000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    const go = async path=>{
      const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});
      assert.ok([200,304].includes(response.status()),path+' HTTP '+response.status());
      assert.equal(new URL(page.url()).origin,base);
      await page.locator('main').waitFor();
    };
    const button = name=>page.getByRole('button',{name,exact:true}).first();
    const contains = text=>page.locator('main').getByText(text,{exact:false}).first().waitFor();
    const attempts = 'jlptn3:v1:attempts';
    const study = 'jlptn3:v2:study';
    for(const [id,qid] of [['n3-2021-12','q001'],['n3-2025-07','q072'],['n3-2025-12','q059']]){
      const question = id+'-'+qid;
      const path='/practice/'+id+'?mode=exam';
      await go(path);
      await button('Nộp bài').waitFor();
      await page.evaluate(({attempts,id})=>{
        const rows=JSON.parse(localStorage.getItem(attempts));
        if (rows[0].gradingRevision !== 'r1') throw new Error('Missing graded edition');
        // Simulate an unfinished attempt saved before the scoring release.
        delete rows[0].gradingRevision;
        rows[0].currentQuestionId=id+'-q031';
        localStorage.setItem(attempts,JSON.stringify(rows));
      },{attempts,id});
      await go(path);
      const usage = page.locator('main u').filter({hasText:/集合|減少|にぎっ/});
      await usage.nth(3).waitFor();
      assert.equal(await usage.count(),4);
      await page.evaluate(({attempts,question})=>{
        const rows=JSON.parse(localStorage.getItem(attempts));
        rows[0].answers={[question]:'2'};
        rows[0].currentQuestionId=question;
        rows[0].flaggedQuestionIds=[question];
        localStorage.setItem(attempts,JSON.stringify(rows));
      },{attempts,question});
      await go(path);
      await button('Nộp bài').waitFor();
      if (qid === 'q001') {
        await page.locator('main .underline').filter({hasText:'自然'}).first().waitFor();
      } else {
        const expected = qid === 'q072'
          ? ['木曜日に1時間','二人とも無料','石田さん 150円・妹 無料','石田さん 150円・妹 100円','石田さん 190円・妹 130円']
          : ['ピクニック当日に入会','事前にメールで','年会費に加え','年会費と参加費の両方','年会費を払い、飲み物を持参する。'];
        for (const text of expected) await contains(text);
        assert.doesNotMatch(await page.locator('main').innerText(), /原稿判読不可|原本PDF/);
      }
      await button('Nộp bài').click();
      await button('Nộp bài ngay').click();
      await page.waitForURL('**/results/*');
      await contains('Chưa đủ dữ liệu để chấm');
      assert.doesNotMatch(await page.locator('main').innerText(),/CHƯA ĐẠT|合格|điểm liệt/i);
      assert.equal(await page.evaluate(({study,id,question})=>
        JSON.parse(localStorage.getItem(study))?.items['exam:'+id+':'+question]?.mistakes ?? 0,
        {study,id,question}),0);
      if(id==='n3-2021-12'){
        await page.getByRole('dialog',{name:'Khảo sát sau bài thi'}).waitFor();
        await page.keyboard.press('Escape');
        await page.evaluate(()=>{
          Object.defineProperty(window,'speechSynthesis',{value:{
            getVoices:()=>[],cancel:()=>{},
            speak:u=>{window.lastSpoken=[u.text,u.lang];u.onend?.()}
          }});
          Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}}});
        });
        for (const [word,kana] of [['秒','びょう'],['通知','つうち']]){
          const group=page.locator('main details').filter({hasText:word+'（'+kana+'）'}).first();
          await group.locator('summary').click();
          await group.getByRole('button',{name:'Nghe '+word,exact:true}).click();
          assert.deepEqual(await page.evaluate(()=>window.lastSpoken),[kana,'ja-JP']);
          await group.getByRole('button',{name:'Lưu thẻ '+word,exact:true}).click();
          await group.getByRole('button',{name:'Bỏ thẻ '+word,exact:true}).waitFor();
          assert.ok(await page.evaluate(({word,kana,id})=>JSON.parse(localStorage.getItem('jlptn3:v1:flashcards_list'))
            .some(card=>card.word===word&&card.reading===kana&&card.examId===id),{word,kana,id}));
        }
        console.log('Verified draft readings, Japanese voice input and flashcard persistence');
      }
      await go('/review');
      await contains('Chờ duyệt');
      assert.doesNotMatch(await page.locator('main').innerText(),/Từng làm sai/);
      const row=page.locator('[id="exam:'+id+':'+question+'"]');
      if(qid==='q072'){
        const e=require('../public/data/exams/'+id+'.json');
        const passage=e.passages.find(p=>p.id===e.questions.find(q=>q.id===question).passageId);
        assert.ok((await row.innerText()).includes(passage.text.trim().slice(0,8)));
      }
      await row.locator('[title="Bỏ ghim"]').click();
      await go('/review');
      await page.waitForLoadState('networkidle');
      assert.equal(await row.count(),0);
      console.log('Verified submission, review, reload and unpin',id);
    }
    // Fast answer changes used to restart the countdown on every render.
    // Use a separate guest context so the test never changes the other attempts.
    const timerPage = await browser.newPage();
    try {
      const timerPath = base + '/practice/n3-2025-07?mode=exam';
      await timerPage.goto(timerPath);
      await timerPage.getByRole('button', {name:'Câu tiếp',exact:true}).waitFor();
      const elapsed = () => timerPage.evaluate(key => JSON.parse(localStorage.getItem(key))[0].elapsedSeconds, attempts);
      const before = await elapsed();
      for (let i=0; i<9; ++i) {
        await timerPage.keyboard.press('ArrowRight');
        await timerPage.waitForTimeout(250);
      }
      assert.ok(await elapsed() >= before+2, 'clock paused while navigating');
      await timerPage.evaluate(key => {
        const rows = JSON.parse(localStorage.getItem(key));
        rows[0].elapsedSeconds = 5998;
        localStorage.setItem(key,JSON.stringify(rows));
      }, attempts);
      await timerPage.reload();
      await timerPage.getByRole('button',{name:'Câu tiếp',exact:true}).waitFor();
      await timerPage.keyboard.press('2');
      await timerPage.waitForURL('**/results/*');
      const saved = await timerPage.evaluate(key => JSON.parse(localStorage.getItem(key))[0],attempts);
      assert.equal(saved.status,'completed');
      assert.equal(saved.elapsedSeconds,6000);
      assert.equal(saved.answers[saved.currentQuestionId],'2');
      console.log('Verified continuous exam timer and automatic submission at the deadline');
    } finally {
      await timerPage.close();
    }
    await go('/dashboard');
    await page.locator('summary').filter({hasText:'Chi tiết luyện đề'}).click();
    await contains('Chờ duyệt');
    assert.doesNotMatch(await page.locator('.exam-details').innerText(),/Chưa đạt|Đạt chuẩn JLPT/);
    const quota=key=>page.evaluate(key=>{
      window.originalSet ??= Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k===key)throw new DOMException('full','QuotaExceededError');
        return window.originalSet.call(this,k,v);
      };
    },key);
    const path='/practice/n3-2010-12?mode=exam';
    await go(path);
    await button('Nộp bài').waitFor();
    await page.evaluate(key=>{
      const rows=JSON.parse(localStorage.getItem(key));
      rows[0].answers={'n3-2010-12-voc-001':'3'};
      localStorage.setItem(key,JSON.stringify(rows));
    },attempts);
    await go(path);
    await button('Nộp bài').waitFor();
    await quota(attempts);
    const submit=async()=>{
      await button('Nộp bài').click();
      await button('Nộp bài ngay').click();
    };
    await submit();
    await button('Tải câu trả lời').waitFor();
    assert.ok(page.url().endsWith(path));
    await quota(null);
    await submit();
    await page.waitForURL('**/results/*');
    await page.setViewportSize({width:800,height:360});
    const dialog=page.getByRole('dialog',{name:'Khảo sát sau bài thi'});
    await dialog.waitFor();
    assert.ok((await button('Đóng khảo sát').boundingBox()).y>=0);
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await button('Đánh giá đề').click();
    await page.keyboard.press('Escape');
    assert.ok(await button('Đánh giá đề').evaluate(el=>el===document.activeElement));
    await button('Đánh giá đề').click();
    await page.addStyleTag({content:'html{font-size:125%}'});
    await page.setViewportSize({width:800,height:260});
    await quota('jlptn3:v1:surveys');
    await button('Lưu đánh giá').click();
    await dialog.getByRole('alert').waitFor();
    await quota(null);
    await page.context().setOffline(true);
    await button('Lưu đánh giá').click();
    await dialog.getByText(/Đã lưu đánh giá trong trình duyệt này/).waitFor();
    await page.context().setOffline(false);
    await go('/dashboard');
    await page.locator('summary').filter({hasText:'Chi tiết luyện đề'}).click();
    await contains('1/1 câu đã trả lời đúng · đã làm 1/74');
    console.log('Verified quota recovery, offline feedback, survey, and scoring');
    const [download]=await Promise.all([page.waitForEvent('download'),button('Tải bản sao').click()]);
    const source=await download.path();
    const backup=JSON.parse(require('fs').readFileSync(source));
    assert.equal(backup.owner,null);
    assert.ok(backup.entries[attempts] && backup.entries[study]);
    const clean=await browser.newPage();
    clean.setDefaultTimeout(live?30000:16000);
    await clean.goto(base+'/dashboard');
    const file=clean.locator('main input[type=file]').last();
    await file.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,version:0}))});
    await clean.getByText(/Sai phiên bản/).waitFor();
    await file.setInputFiles({name:'guest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
    const restore=clean.getByRole('button',{name:'Thay tiến độ trên máy này'});
    await Promise.all([clean.waitForEvent('load'),restore.click()]);
    assert.equal(await clean.evaluate(key=>localStorage.getItem(key),attempts),backup.entries[attempts]);
    await clean.close();
    console.log('Verified file preview, invalid backup, clean guest restore');
    await page.evaluate(key=>{
      const list=JSON.parse(localStorage.getItem(key));
      list.unshift({...list[0],examId:'n3-best-moshi-02',attemptId:'test-moshi',answers:{},flaggedQuestionIds:['n3-best-moshi-02-gr-019']});
      localStorage.setItem(key,JSON.stringify(list));
    },attempts);
    await go('/review');
    await contains('ちょっと変なメール');
    if(!live&&process.env.JLPT_TEST_ACCOUNTS==='1'){
      assert.equal(require('path').basename(process.cwd()),'verify-fixes');
      assert.ok(!process.env.VERCEL&&!process.env.TURSO_DATABASE_URL&&!process.env.TURSO_AUTH_TOKEN);
      const name='Kiểm thử',email='jlpt-'+Date.now()+'@example.com',password=require('crypto').randomUUID();
      async function auth(p,register){
        await p.goto(base+(register?'/register':'/login'));
        for(const [key,value] of Object.entries(register?{name,email,password,confirm:password}:{email,password}))
          await p.locator('main input[name='+key+']').fill(value);
        await p.locator('main form .study-primary').click();
        await p.waitForURL('**/profile');
      }
      await auth(page,true);
      await page.locator('main input[type=file]').last().setInputFiles({name:'guest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
      await contains('Sai phiên bản');
      await go('/learn/verb-forms/ta');
      await button('Đánh dấu đã học').click();
      await contains('Đã học bài này');
      await go('/learn/grammar/01');
      await page.locator('#m-start .try-tick input').check();
      await page.locator('#m-finish').waitFor();
      await go('/profile');
      const compare='So sánh với máy chủ',upload='Lưu bản này lên máy chủ';
      await button(compare).click();
      await button(upload).click();
      await contains('Đã lưu trên máy chủ');
      const second=await browser.newPage();
      second.setDefaultTimeout(live?30000:16000);
      await auth(second,false);
      const other=name=>second.getByRole('button',{name,exact:true});
      await other(compare).click();
      await Promise.all([second.waitForEvent('load'),other('Thay tiến độ trên máy này').click()]);
      await second.goto(base+'/learn/verb-forms/ta');
      await second.getByText('Đã học bài này').waitFor();
      await second.goto(base+'/learn/grammar/01');
      await second.getByText('Đã học 1/9 mẫu').waitFor();
      assert.ok(await second.locator('#m-start .try-tick input').isChecked());
      assert.equal(await second.locator('article[id^=m-]').count(),2);
      await second.goto(base+'/profile');
      await other(compare).click();
      await other(upload).waitFor();
      await button(compare).click();
      await button(upload).click();
      await contains('Đã lưu trên máy chủ');
      await other(upload).click();
      await second.getByText(/Thiết bị khác vừa lưu/).waitFor();
      await second.close();
      await button('Đăng xuất').click();
      await page.waitForURL(url=>url.pathname!=='/profile');
      await auth(page,false);
      console.log('Verified isolated local signup, upload, cross-device restore, conflict, logout and login');
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    for(const width of [320,360,1366]){
      await page.setViewportSize({width,height:760});
      for(const form of ['te','nai','ba','volitional','potential','passive','causative','causative-passive']){
        await go('/learn/verb-forms/'+form);
        await contains('Biến âm theo đuôi động từ');
        const rows=page.locator('span.font-japanese.whitespace-normal');
        assert.ok(await rows.evaluateAll(nodes=>nodes.length&&nodes.every(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth)),form+width);
      }
      await page.locator('footer a[href="/guide"]').first().waitFor();
    }
    console.log('Verified 24 verb displays, guide links');
    await go('/learn/verb-forms');
    await page.getByLabel('Tìm động từ',{exact:true}).waitFor();
    for(const {id} of require('../public/data/exams/index.json')){
      await go('/exams/'+id);
      const radio=name=>page.getByRole('radio',{name:'Chế độ '+name});
      await radio('Luyện tập').check();
      await radio('Luyện tập').press('ArrowRight');
      assert.match(await radio('Thi thử').ariaSnapshot(),/Chế độ Thi thử/);
      assert.ok(await radio('Thi thử').isChecked());
      await page.keyboard.press('Tab');
      assert.equal(await radio('Thi thử').evaluate(el=>el===document.activeElement),false);
    }
    for(const {id} of require('../public/data/learning/keigo/index.json').categories){
      await go('/learn/keigo/'+id);
      const audioButtons=page.getByRole('button',{name:/^Nghe cách đọc .+/});
      await audioButtons.first().waitFor();
      for (const audio of await audioButtons.all()) assert.match(await audio.ariaSnapshot(),/Nghe cách đọc .+/);
    }
    console.log('Verified role, label, keyboard and audio controls');
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    for(const [course,slug] of [['tango','tango'],['mimikara','mimikara'],['ono','onomatopoeia']]){
      const url=base+'/learn/'+slug;
      const response=await page.goto(url);
      const bytes=(await response.body()).length;
      assert.ok(bytes<240000,'HTML '+slug+' '+bytes);
      const search=page.getByLabel('Tìm bài học',{exact:true});
      await search.fill('1');
      await page.locator('.lesson-row').first().waitFor();
      assert.equal(await page.locator('.lesson-row').count(),1);
      const endpoint='**/api/lessons/'+course+'/*';
      if(course==='tango'){
        await page.route(endpoint,r=>r.abort(),{times:1});
        await page.locator('.lesson-row').first().click();
        await button('Thử lại').waitFor();
      }
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:125000,uploadThroughput:125000});
      const start=Date.now();
      const pending=page.waitForResponse(endpoint);
      await (course==='tango'?button('Thử lại'):page.locator('.lesson-row').first()).click();
      const lesson=await pending;
      await button('Flashcard').waitFor();
      console.log('Verified',slug,'HTML bytes',bytes,'lesson bytes',(await lesson.body()).length,'time ms at 1 Mbps',Date.now()-start);
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
      const word=(await lesson.json()).entries[0].word;
      await button('Flashcard').click();
      await page.getByRole('button',{name:/Lật thẻ xem nghĩa/}).click();
      await page.waitForFunction(course=>Object.keys(localStorage).some(k=>k.includes(':session:'+course+':')&&JSON.parse(localStorage[k]).flipped),course);
      await page.reload();
      await page.getByRole('button',{name:/Về mặt trước/}).waitFor();
      await go('/learn/'+slug);
      await search.fill(word);
      await page.locator('.lesson-row:enabled').first().waitFor();
    }
    const tablet=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    tablet.setDefaultTimeout(live?30000:16000);
    tablet.on('pageerror',e=>errors.push(e.message));
    await tablet.goto(base+'/learn/tango');
    await tablet.locator('.lesson-row:enabled').first().tap();
    await tablet.getByRole('button',{name:'Flashcard',exact:true}).tap();
    await tablet.getByRole('button',{name:/Lật thẻ xem nghĩa/}).tap();
    await tablet.setViewportSize({width:1024,height:768});
    await tablet.getByRole('button',{name:/Về mặt trước/}).waitFor();
    assert.ok(await tablet.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await tablet.close();
    console.log('Verified touch and rotation in tablet emulation');
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
    server?.close();
    await app?.close();
  }
}
run().then(()=>process.exit(0)).catch(error=>{console.error(error);process.exit(1)});
