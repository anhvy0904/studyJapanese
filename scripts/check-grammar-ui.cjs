// Run after a local production build, or pass --production to check the public release.
// This test uses a fresh, isolated browser profile and never connects to Turso.
const { contentOrigin } = require('./content-origins.cjs');
const assert = require('node:assert/strict');
const http = require('node:http');
const next = require('next');
const { chromium } = require('playwright');

async function run() {
  let app,server;
  const live=process.argv.includes('--production');
  let base=live ? contentOrigin() : undefined;
  if (!live) {
    app=next({dev:false,hostname:'127.0.0.1'});
    await app.prepare();
    server=http.createServer(app.getRequestHandler());
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base='http://127.0.0.1:'+server.address().port;
  }
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const page = await browser.newPage({viewport:{width:360,height:800}});
    page.setDefaultTimeout(24000);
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
    const study='jlptn3:v2:study';
    const record=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}'),study);
    await go('/learn');
    const group=page.getByRole('region',{name:'Ngữ pháp N3',exact:true});
    await group.getByRole('heading',{name:'Try N3',exact:true}).waitFor();
    assert.equal(await page.locator('[data-course=patterns]').count(),1);
    await group.locator('[data-course=patterns] a').first().click();
    await contains('Ngữ pháp Try N3');
    const dialog=page.getByRole('dialog');
    const exercise=async(trigger,title)=>{
      // Anchor navigation and Playwright may both scroll the page before the
      // pointer reaches the button. Capture the actual pre-activation position.
      const measure=()=>[scrollY, document.querySelector('main .study-page').clientWidth];
      await trigger.evaluate(el=>{
        el.scrollIntoView({block:'center',behavior:'instant'});
        el.addEventListener('pointerdown',()=>{
          window.beforeGrammarPopup=[scrollY, document.querySelector('main .study-page').clientWidth];
        },{once:true,capture:true});
        window.beforeGrammarPopup=null;
      });
      await trigger.click();
      const at=await page.evaluate(()=>window.beforeGrammarPopup);
      assert.ok(at,'The exercise button must receive the pointer event');
      await page.getByRole('dialog',{name:title}).waitFor();
      await dialog.getByRole('button',{name:'Kiểm tra',exact:true}).waitFor();
      assert.ok(await dialog.evaluate(d=>d.contains(document.activeElement)&&d.scrollWidth<=d.clientWidth+1));
      assert.deepEqual(await page.evaluate(measure),at);
      return async escape=>{
        if(escape)await page.keyboard.press('Escape');
        else await dialog.getByRole('button',{name:'Đóng',exact:true}).click();
        await dialog.waitFor({state:'detached'});
        assert.deepEqual(await page.evaluate(measure),at);
        assert.ok(await trigger.evaluate(el=>document.activeElement===el));
      };
    };
    const {loadLocalModule}=await import('./project-module.mjs');
    const {grammarLessons}=loadLocalModule('grammarContent');
    const {lessonBank}=loadLocalModule('grammarChecks');
    const {finishReading}=require('./grammar-path-steps.cjs');
    const first=page.locator('[data-unit="01"]');
    const second=page.locator('[data-unit="02"]');
    const add=first.getByRole('button',{name:'Thêm vào tổng ôn',exact:true});
    await second.getByText('Chưa mở').waitFor();
    assert.equal(await first.locator('a.try-step').count(),1);
    assert.equal(await add.count(),0);
    await page.locator('#grammar-query').fill('bài 02');
    await first.waitFor({state:'hidden'});
    // Locked search results expose read-only reference material and bookmarks only.
    assert.equal(await second.locator('a, input, button:not(.lookup-note button)').count(),0);
    const saves=second.getByRole('button',{name:'Lưu để xem sau',exact:true});
    assert.equal(await saves.count(),grammarLessons.find(l=>l.id==='02').points.length);
    assert.equal(await second.locator('button').count(),await saves.count());
    await saves.first().click();
    await second.getByRole('button',{name:'Bỏ lưu',exact:true}).click();
    assert.equal(await second.locator('a,input').count(),0);
    await go('/learn/grammar/02?target=tara-passage#practice');
    await contains('Bài 02 đang khóa');
    assert.equal(await dialog.count(),0);
    assert.equal(await page.locator('#contents').count(),0);
    await go('/learn/grammar/01?target=finish-drill#practice');
    await contains('Chưa mở bài luyện này');
    assert.equal(await dialog.count(),0);
    await go('/learn/grammar/01?target=finish-form#practice');
    await contains('Chưa mở bài luyện này');
    assert.equal(await dialog.count(),0);
    await page.getByRole('link',{name:'Học tiếp mẫu 1'}).click();
    await page.waitForURL('**/01#m-start');
    assert.equal(await dialog.count(),0);
    await go('/learn/grammar/review?ids=start-meaning,finish-form');
    await contains('Tổng ôn chỉ gồm');
    await go('/learn/grammar/01#m-finish');
    await contains('Mẫu này chưa mở');
    await contains('Đã học 0/9 mẫu');
    await button('Lưu mẫu').click();
    await button('Bỏ lưu').click();
    assert.equal(await page.locator('article[id^=m-]').count(),1);
    const tick=page.locator('#m-start input[type=checkbox]');
    await tick.check();
    await page.locator('#m-finish').waitFor();
    await page.locator('#m-start .try-tick a').click();
    await page.waitForURL('**/01#m-finish');
    await page.reload();
    await contains('Đã học 1/9 mẫu');
    assert.ok(await tick.isChecked()&&await tick.isDisabled());
    assert.equal(await page.locator('article[id^=m-]').count(),2);
    await go('/');
    await page.locator('main a.study-primary[href$="#m-finish"]').first().waitFor();
    await go('/learn');
    await page.locator('[data-course=patterns] a[href$="#m-finish"]').waitFor();
    await go('/dashboard');
    const resume=page.getByRole('link',{name:'Học tiếp Try N3'});
    await resume.waitFor();
    assert.equal(await resume.getAttribute('href'),'/learn/grammar/01#m-finish');
    await go('/learn/grammar');
    await first.getByText('Đang học · 1/9 mẫu').waitFor();
    assert.equal(await first.getByRole('button',{name:'Luyện bài'}).count(),0);
    await page.locator('#help-01').waitFor();
    await add.click();
    const review=first.getByRole('link',{name:/Bắt đầu ôn 1 câu/});
    assert.equal(await review.getAttribute('href'),'/learn/grammar/review?ids=start-meaning');
    await review.click();
    await contains('1 câu · Lượt này');
    await button('Kiểm tra').waitFor();
    await go('/learn/grammar/01#practice');
    await contains('Chưa mở bài luyện này');
    await page.getByRole('link',{name:'Học tiếp mẫu 2'}).click();
    await page.waitForURL('**/01#m-finish');
    // The URL changes before hashchange removes the locked-practice notice
    // and scrolls to the reading anchor. Do not measure that navigation as a popup jump.
    await page.getByText('Chưa mở bài luyện này',{exact:false}).waitFor({state:'detached'});
    const partial=await exercise(page.locator('#m-finish').getByRole('button',{name:'Trắc nghiệm 20 câu'}),'Trắc nghiệm 20 câu · 終わる');
    assert.equal(await dialog.getByRole('button',{name:'Về bài đầy đủ'}).count(),0);
    await partial(true);
    await finishReading(page,grammarLessons[0]);
    await page.getByRole('link',{name:/Tiếp theo · Bài 02/}).click();
    await page.waitForURL('**/learn/grammar/02');
    await page.locator('#contents').waitFor();
    assert.equal(new URL(page.url()).pathname,'/learn/grammar/02');
    await go('/learn/grammar');
    await contains('Đã học 1/21 bài');
    await page.setViewportSize({width:1000,height:780});
    await add.hover();
    await page.locator('#help-01').waitFor();
    await page.mouse.move(0,0);
    await add.focus();
    await page.locator('#help-01').waitFor();
    await add.click();
    console.log('OK locked links, sequential ticks, reload, resume, limited review, tooltip and lesson unlock');
    await first.getByText('Đã chọn 1 bài để tổng ôn').waitFor();
    const practiceButton=first.getByRole('button',{name:'Luyện bài'});
    await page.route('**/api/grammar/01',route=>route.abort(),{times:1});
    await practiceButton.click();
    await dialog.getByRole('button',{name:'Thử lại'}).click();
    await dialog.getByRole('button',{name:'Kiểm tra',exact:true}).waitFor();
    await page.setViewportSize({width:800,height:300});
    await dialog.getByRole('button',{name:'Kiểm tra',exact:true}).scrollIntoViewIfNeeded();
    assert.ok(await dialog.evaluate(d=>{
      const close=d.querySelector('header button').getBoundingClientRect();
      const panel=d.querySelector('#practice');
      return close.top>=0&&close.bottom<=innerHeight&&panel.scrollTop>0&&d.getBoundingClientRect().bottom<=innerHeight;
    }));
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    await page.setViewportSize({width:360,height:800});
    const end=await exercise(practiceButton,/Luyện bài · Bài 01/);
    await end(true);
    await first.getByRole('button',{name:'Bỏ khỏi tổng ôn'}).click();
    await page.locator('main input[type=search]').fill('bat dau lam');
    await page.locator('a[href$="#m-start"]').first().click();
    await button('Ẩn furigana').click();
    assert.equal(await page.locator('main ruby').count(),0);
    await button('Hiện furigana').click();
    assert.ok(await page.locator('main ruby').count());
    for(const width of [320,360,768,1366]){
      await page.setViewportSize({width,height:840});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
    }
    await button('Lưu mẫu').click();
    await button('Bỏ lưu').click();
    const point=page.locator('#m-start');
    const startDrill=point.getByRole('button',{name:'Trắc nghiệm 20 câu',exact:true});
    assert.equal(await point.getByRole('button',{name:/Ôn nghĩa|Luyện cách nối/}).count(),0);
    const closeDrill=await exercise(startDrill,'Trắc nghiệm 20 câu · 始める');
    await dialog.getByText('Câu 1/20 · Điền khuyết').waitFor();
    await closeDrill(false);
    assert.ok(page.url().endsWith('#m-start'));
    await contains('Đã học 9/9 mẫu');
    await button('Luyện bài').click();
    await dialog.waitFor();
    console.log('OK Try N3 directory, scope, exercise dialogs, scroll position, focus and Escape');
    const check=button('Kiểm tra');
    await button('Bắt đầu làm gì').click();
    await check.focus();
    await page.keyboard.press('Enter');
    await contains('Chính xác');
    await page.waitForFunction(()=>document.activeElement?.matches('#practice [role=status]'));
    await page.reload();
    await contains('Chính xác');
    assert.equal((await record()).items['grammar:patterns:start-meaning'].streak,1);
    await button('Câu tiếp').click();
    await page.locator('#practice button[aria-pressed]').last().click();
    await check.click();
    await contains('Chưa đúng');
    await button('Câu tiếp').click();
    await button('Bỏ qua').click();
    await contains('Câu 4/');
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-describedby')==='grammar-instruction');
    await go('/review');
    const wrong=lessonBank(grammarLessons[0])[1];
    await page.locator('main a[href*="target='+wrong.id+'"]').first().waitFor();
    await go('/learn/grammar/01?target=finish-meaning#practice');
    await button('Làm xong một việc').click();
    await check.click();
    await button('Xem kết quả').click();
    await contains('1/1 tự làm đúng');
    const state=await record();
    assert.equal(state.items['grammar:patterns:finish-meaning'].correct,true);
    assert.equal(state.lessons['grammar:patterns:01'].accuracy,undefined);
    await go('/learn/grammar/01#practice');
    await contains('Câu 4/');
    await go('/learn/grammar/01?target=start-form#practice');
    await button('Tự điền tiếng Nhật').click();
    const input=page.locator('#practice input');
    await input.fill('始めた');
    await input.dispatchEvent('keydown',{key:'Enter',isComposing:true});
    await check.waitFor();
    await button('Gợi ý 1/3').click();
    await check.click();
    await contains('Có trợ giúp');
    assert.equal((await record()).items['grammar:patterns:start-form'],undefined);
    await go('/learn/grammar/01?target=withdrawn');
    await contains('Câu này đã được cập nhật');
    for (const path of ['keigo','verb-forms']){
      await go('/learn/'+path);
      await page.locator('main h1').first().waitFor();
    }
    console.log('OK grammar reading, filter, ruby, progress, resume, review, IME, retired question, legacy links and widths');
    await page.setViewportSize({width:320,height:760});
    for(const unit of grammarLessons){
      await go('/learn/grammar/'+unit.id);
      await finishReading(page,unit);
      assert.equal(await page.locator('article[id^=m-]').count(),unit.points.length, unit.id);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow unit '+unit.id);
    }
    await go('/learn/grammar/01?target=tell-star#practice');
    await button('明日は').click();
    await button('Gỡ mảnh cuối').click();
    for(const t of ['明日は','遅れない','ように','言われた'])await button(t).click();
    await check.click();
    await contains('★ ように');
    await go('/learn/grammar/02?target=tara-passage#practice');
    await button('たら').click();
    await check.click();
    await contains('Chính xác');
    await button('Xem kết quả').click();
    assert.ok((await page.locator('#practice').textContent()).includes('友達を駅まで迎え'));
    await go('/learn/grammar/07#practice');
    const q7=lessonBank(grammarLessons.find(u=>u.id==='07'));
    for (const [i,q] of q7.entries()){
      if(q.order)for(const part of q.order)await button(part).click();
      else await button(q.answer).click();
      await check.click();
      await contains('Chính xác');
      await button(i===q7.length-1?'Xem kết quả':'Câu tiếp').click();
    }
    assert.equal((await record()).lessons['grammar:patterns:07'].passed,true);
    await go('/learn/grammar/14#m-chance');
    const chance=page.locator('#m-chance');
    await chance.locator('summary').filter({hasText:'Tự đặt câu'}).click();
    await chance.locator('textarea').fill('若いうちに旅行したい。');
    await chance.locator('summary').filter({hasText:'Xem câu tham khảo'}).click();
    await chance.locator('button').filter({hasText:'Lưu mẫu'}).click();
    await page.reload();
    await chance.locator('summary').filter({hasText:'Tự đặt câu'}).click();
    assert.equal(await chance.locator('textarea').inputValue(),'若いうちに旅行したい。');
    await go('/learn/grammar');
    await button('Đã lưu').click();
    await page.locator('a[href$="#m-chance"]').waitFor();
    await button('Tất cả').click();
    await page.locator('#grammar-query').fill('うちに');
    await page.locator('a[href$="#m-gradual"]').waitFor();
    await page.locator('summary').filter({hasText:'Tổng ôn theo bài'}).click();
    await page.getByRole('link',{name:'Ôn 2 câu',exact:true}).click();
    await contains('2 câu · Lượt này');
    await check.waitFor();
    await page.locator('#practice button[aria-pressed]').first().click();
    await check.click();
    await button('Câu tiếp').click();
    await page.reload();
    await contains('Câu 2/2');
    assert.equal((await record()).lessons['grammar:patterns:14'].accuracy,undefined);
    await go('/learn/grammar');
    await page.locator('summary').filter({hasText:'Báo cáo theo mẫu'}).click();
    await page.locator('a[href*="target=start-form"]').waitFor();
    await go('/learn/grammar/05#m-purpose');
    await page.locator('#m-purpose a[href*=translation]').click();
    await page.locator('#sentence-2').getByRole('button',{name:'So sánh với đáp án'}).click();
    await page.locator('#sentence-2 a[href$="#m-purpose"]').click();
    await page.waitForURL('**/learn/grammar/05#m-purpose');
    console.log('OK 21 lesson routes at 320 px, star, passage, passing, draft, report, mixed review and translation');
    await page.locator('#m-purpose').waitFor();
    await go('/dashboard');
    const download=page.waitForEvent('download');
    await button('Tải bản sao').click();
    const source=await (await download).path();
    const fresh=await browser.newPage();
    fresh.setDefaultTimeout(24000);
    await fresh.goto(base+'/dashboard',{waitUntil:'domcontentloaded'});
    await fresh.locator('input[type=file]').setInputFiles(source);
    await fresh.getByRole('button',{name:'Thay tiến độ trên máy này'}).click();
    await fresh.waitForFunction(()=>JSON.parse(localStorage.getItem('jlptn3:v2:study'))?.lessons['grammar:patterns:07']?.passed===true);
    await fresh.goto(base+'/learn/grammar/14#m-chance',{waitUntil:'domcontentloaded'});
    await fresh.locator('#m-chance button').filter({hasText:'Bỏ lưu'}).waitFor();
    assert.ok(await fresh.locator('#m-chance input[type=checkbox]').isChecked());
    await fresh.locator('#m-chance summary').filter({hasText:'Tự đặt câu'}).click();
    assert.equal(await fresh.locator('#m-chance textarea').inputValue(),'若いうちに旅行したい。');
    await fresh.close();
    console.log('OK backup import in second isolated guest profile');
    await go('/practice/n3-best-moshi-01?mode=exam');
    await button('Nộp bài').waitFor();
    assert.equal(await page.locator('a[href*="/learn/grammar/14"]').count(),0);
    await button('Nộp bài').click();
    await button('Nộp bài ngay').click();
    await page.waitForURL('**/results/*');
    const qid='n3-best-moshi-01-gr-010';
    await page.getByText('Khảo sát sau bài thi',{exact:true}).waitFor();
    await button('Bỏ qua').click();
    await page.locator('#answer-'+qid+' a[href*="m-chance"]').click();
    await page.locator('#m-chance a[href*="/results/"]').click();
    await page.waitForFunction(id=>{
      const y=document.getElementById('answer-'+id)?.getBoundingClientRect().top;
      return y>=-15&&y<innerHeight;
    },qid);
    console.log('OK result to grammar point and back to exam question');
    const sample=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await sample.clock.install();
    const mobile=await sample.context().newCDPSession(sample);
    await mobile.send('Network.enable');
    await mobile.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:450000,uploadThroughput:150000});
    await sample.addInitScript(()=>Object.defineProperty(window,'speechSynthesis',{configurable:true,value:undefined}));
    const start=Date.now();
    await sample.goto(base+'/learn/grammar/01',{waitUntil:'domcontentloaded'});
    await sample.locator('#contents button').first().waitFor({timeout:35000});
    const opened=Date.now()-start;
    await sample.locator('#m-start button').filter({hasText:'Nghe'}).first().scrollIntoViewIfNeeded();
    const spoke=Date.now();
    await sample.locator('#m-start button').filter({hasText:'Nghe'}).first().click();
    await sample.getByText('Trình duyệt chưa hỗ trợ phát âm tiếng Nhật.').waitFor();
    const warning=Date.now()-spoke;
    const tree=await mobile.send('Accessibility.getFullAXTree');
    assert.ok(tree.nodes.some(n=>n.role?.value==='heading'&&n.name?.value.includes('Bắt đầu')));
    console.log('Chromium 390x844, 120 ms latency, 450 kB/s, load and audio fallback (ms)',opened,warning);
    // Reproduce an Android engine that accepts a phrase but emits no events.
    await sample.evaluate(()=>{
      window.audioProbe={played:0,cancelled:0};
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
        getVoices:()=>[{lang:'ja-JP'}],
        cancel(){window.audioProbe.cancelled++},
        speak(voice){
          if(++window.audioProbe.played===2){voice.onstart();voice.onend()}
        },
      }});
      Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {}});
    });
    const secondAudio=sample.locator('#m-start button[aria-describedby="example-start-1"]');
    await secondAudio.tap();
    const warningText=sample.getByText('Giọng Nhật chưa phản hồi. Nhấn Nghe để thử lại.',{exact:true});
    // Advance browser time only. Verify both sides of the startup deadline.
    await sample.clock.fastForward(9000);
    assert.equal(await warningText.count(),0);
    await sample.clock.fastForward(3100);
    await warningText.waitFor();
    assert.ok(await secondAudio.evaluate(el=>el.parentElement.parentElement.querySelector('[role=status]')!==null));
    await secondAudio.tap();
    await warningText.waitFor({state:'detached'});
    assert.deepEqual(await sample.evaluate(()=>window.audioProbe),{played:2,cancelled:1});
    console.log('OK silent mobile speech timeout and retry on the same example');
    await sample.close();
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
    server?.close();
    await app?.close();
  }
}
run().then(()=>process.exit(0)).catch(error=>{console.error(error);process.exit(1)});
