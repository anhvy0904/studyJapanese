// Run after a production build on a local checkout with Playwright available.
// This test uses a fresh, isolated browser profile and never connects to Turso.
const assert = require('node:assert/strict');
const http = require('node:http');
const next = require('next');
const { chromium } = require('playwright');

async function run() {
  const app = next({ dev:false, hostname:'127.0.0.1' });
  await app.prepare();
  const server = http.createServer(app.getRequestHandler());
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const page = await browser.newPage({viewport:{width:360,height:800}});
    page.setDefaultTimeout(9500);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    const go = async path=>{
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      await page.locator('main').waitFor();
    };
    const button = name=>page.getByRole('button',{name,exact:true}).first();
    const contains = text=>page.locator('main').getByText(text,{exact:false}).first().waitFor();
    const study='jlptn3:v2:study';
    const record=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}'),study);
    await go('/learn');
    await page.locator('[data-course=patterns] a').first().click();
    await contains('Ngữ pháp theo bài');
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
    await button('Xác nhận đã xem bài').click();
    const check=button('Kiểm tra');
    await button('Bắt đầu làm gì').click();
    await check.focus();
    await page.keyboard.press('Enter');
    await contains('Chính xác');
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
    const {loadLocalModule}=await import('./project-module.mjs');
    const {grammarLessons}=loadLocalModule('grammarContent');
    const {lessonBank}=loadLocalModule('grammarChecks');
    await page.setViewportSize({width:320,height:760});
    for(const unit of grammarLessons){
      await go('/learn/grammar/'+unit.id);
      await check.waitFor();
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
    assert.equal((await record()).lessons['grammar:patterns:14'],undefined);
    await go('/learn/grammar');
    await page.locator('summary').filter({hasText:'Báo cáo theo mẫu'}).click();
    await page.locator('a[href*="target=start-form"]').waitFor();
    await go('/learn/grammar/05#m-purpose');
    await page.locator('#m-purpose a[href*=translation]').click();
    await page.locator('#sentence-2').getByRole('button',{name:'So sánh với đáp án'}).click();
    await page.locator('#sentence-2 a[href$="#m-purpose"]').click();
    await page.waitForURL('**/learn/grammar/05#m-purpose');
    console.log('OK 21 lesson routes at 320 px, star, passage, passing, draft, report, mixed review and translation');
    await page.screenshot({path:'grammar-reader.png'});
    const sample=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const mobile=await sample.context().newCDPSession(sample);
    await mobile.send('Network.enable');
    await mobile.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:450000,uploadThroughput:150000});
    await sample.addInitScript(()=>Object.defineProperty(window,'speechSynthesis',{configurable:true,value:undefined}));
    const start=Date.now();
    await sample.goto(base+'/learn/grammar/01',{waitUntil:'domcontentloaded'});
    await sample.locator('#practice button').first().waitFor({timeout:35000});
    const opened=Date.now()-start;
    await sample.locator('#m-start button').filter({hasText:'Nghe'}).first().scrollIntoViewIfNeeded();
    const spoke=Date.now();
    await sample.locator('#m-start button').filter({hasText:'Nghe'}).first().click();
    await sample.getByText('Trình duyệt chưa hỗ trợ phát âm tiếng Nhật.').waitFor();
    const warning=Date.now()-spoke;
    const tree=await mobile.send('Accessibility.getFullAXTree');
    assert.ok(tree.nodes.some(n=>n.role?.value==='heading'&&n.name?.value.includes('Bắt đầu')));
    console.log('Chromium 390x844, 120 ms latency, 450 kB/s, load and audio fallback (ms)',opened,warning);
    await sample.close();
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
    server.close();
    await app.close();
  }
}
run().then(()=>process.exit(0)).catch(error=>{console.error(error);process.exit(1)});
