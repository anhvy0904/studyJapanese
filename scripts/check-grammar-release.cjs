// End-to-end verification against the public site, with isolated guest storage.
// Run with the same Playwright runtime as check-grammar-ui.cjs. Add --webkit for touch coverage.
const assert = require('node:assert/strict');
const {chromium, webkit, devices} = require('playwright');
const {finishReading}=require('./grammar-path-steps.cjs');
const origin = process.env.GRAMMAR_LOCAL==='1'?'http://127.0.0.1:3128':'https://websitereviewjlpt.vercel.app';
const useWebKit = process.argv.includes('--webkit');
const mode = useWebKit ? 'WebKit / iPhone emulation' : 'Chromium / Android emulation';

async function run() {
  const {loadLocalModule} = await import('./project-module.mjs');
  const {grammarLessons} = loadLocalModule('grammarContent');
  const {lessonBank} = loadLocalModule('grammarChecks');
  const browser = useWebKit ? await webkit.launch() :
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const page = await browser.newPage({
      ...devices[useWebKit?'iPhone 13':'Pixel 5'], locale:'vi-VN', reducedMotion:'reduce'
    });
    page.setDefaultTimeout(20000);
    const errors=[];
    const prefetchedLessons=[];
    const track=req=>{
      if(/^\/learn\/grammar\/[^/]+$/.test(new URL(req.url()).pathname))prefetchedLessons.push(req.url());
    };
    page.on('request',track);
    page.on('pageerror',err=>errors.push(err.message));
    const visited=new Set();
    const open=async path=>{
      const res=await page.goto(origin+path,{waitUntil:'domcontentloaded'});
      assert.ok(res.status()===200||(res.status()===304&&visited.has(path)),path+' HTTP '+res.status());
      visited.add(path);
      assert.equal(new URL(page.url()).origin,origin);
    };
    await open('/learn/grammar');
    await page.locator('#grammar-query').fill('trong luc');
    await page.locator('[data-unit="14"]').getByText('Chưa mở').waitFor();
    assert.equal(await page.locator('a[href$="#m-chance"]').count(),0);
    page.off('request',track);
    assert.deepEqual(prefetchedLessons,[],'Directory should not fetch lessons before selection');
    const quiz=page.locator('#practice');
    const button=name=>quiz.getByRole('button',{name,exact:true});
    let total=0, points=0;
    for(const unit of grammarLessons) {
      const start=Date.now();
      await open('/learn/grammar/'+unit.id);
      await page.locator('#contents').waitFor();
      const load=Date.now()-start;
      await finishReading(page,unit);
      await page.getByRole('button',{name:'Luyện bài',exact:true}).first().tap();
      await button('Kiểm tra').waitFor();
      const rows=await page.locator('article[id^="m-"]').evaluateAll(cards=>cards.map(card=>({
        id:card.id.slice(2),source:card.textContent,
        examples:Array.from(card.querySelectorAll('span[lang="ja"]')).filter(e=>!e.closest('h2')).map(e=>{
          const clone=e.cloneNode(true);
          clone.querySelectorAll('rt').forEach(n=>n.remove());
          return clone.textContent;
        })
      })));
      assert.equal(rows.length,unit.points.length,unit.id);
      for (const [i,p] of unit.points.entries()){
        assert.equal(rows[i].id,p.id);
        for(const s of [p.meaning,p.form,p.usage,p.source,...p.examples.map(e=>e.vi)])
          assert.ok(rows[i].source.includes(s),unit.id+'/'+p.id+' '+s);
        assert.deepEqual(rows[i].examples,p.examples.map(e=>e.ja));
      }
      points+=rows.length;
      const bank=lessonBank(unit);
      // Exercise every released prompt in Chromium, the first item per unit by touch in WebKit.
      for(const [i,q] of bank.entries()){
        if(useWebKit && i>0)break;
        await quiz.getByText('Câu '+(i+1)+'/'+bank.length+' ·',{exact:false}).first().waitFor();
        const choices=await quiz.locator('button[aria-pressed]').allTextContents();
        assert.deepEqual(choices,q.options.map(o=>o.text),q.id);
        const pick=async text=>{
          const b=button(text);
          if(useWebKit)await b.tap();
          else await b.dispatchEvent('click');
        };
        for(const part of q.order||[q.answer])await pick(part);
        await pick('Kiểm tra');
        await quiz.getByRole('status').filter({hasText:'Chính xác'}).waitFor();
        const content=await quiz.textContent();
        assert.ok(content.includes(q.example.ja)&&content.includes(q.example.vi),q.id);
        for(const o of q.options) assert.ok(content.includes(o.reason),q.id);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+q.id);
        await pick(i===bank.length-1?'Xem kết quả':'Câu tiếp');
        total++;
      }
      if(!useWebKit){
        await quiz.getByRole('status').filter({hasText:bank.length+'/'+bank.length+' tự làm đúng'}).waitFor();
        const lesson=await page.evaluate(id=>JSON.parse(localStorage.getItem('jlptn3:v2:study')).lessons['grammar:patterns:'+id],unit.id);
        assert.ok(lesson.passed&&lesson.accuracy===1&&lesson.questions===bank.length,unit.id);
      }
      console.log(mode,unit.id,load+' ms',points+' senses',total+' answers');
    }
    await open('/learn/grammar');
    await page.locator('#grammar-query').waitFor();
    await page.getByText('Đã học 21/21 bài',{exact:false}).waitFor();
    await page.locator('#grammar-query').fill('trong luc');
    await page.locator('a[href$="#m-chance"]').tap();
    await page.waitForURL('**/14#m-chance');
    await page.locator('#m-chance button').filter({hasText:'Lưu mẫu'}).tap();
    await page.locator('#m-chance button').filter({hasText:'Bỏ lưu'}).waitFor();
    assert.equal(total,useWebKit?21:330);
    assert.equal(points,157);
    assert.deepEqual(errors,[]);
    console.log('PASS',mode,points,'senses',total,'answers');
  } finally {
    await browser.close();
  }
}
run().catch(err=>{console.error(err);process.exitCode=1});
