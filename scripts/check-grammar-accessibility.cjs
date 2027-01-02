// Optional browser audit with Playwright, axe-core and @guidepup/virtual-screen-reader.
// The virtual reader checks the live DOM. It does not stand in for physical devices.
const { contentOrigin } = require('./content-origins.cjs');
const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');

async function run(){
  const iphone=process.argv.includes('--webkit');
  const browser=iphone?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const issues=[];
  try{
    const profile=iphone?{...devices['iPhone 13'],locale:'vi-VN'}:{viewport:{width:360,height:820}};
    const page=await browser.newPage({...profile,reducedMotion:'reduce'});
    console.log(iphone?'WebKit / iPhone 13 emulation, virtual reader':'Chromium / 360px, virtual reader');
    const guidepup=fs.readFileSync(require.resolve('@guidepup/virtual-screen-reader/browser.js'),'utf8');
    const base=process.env.GRAMMAR_LOCAL==='1'?'http://127.0.0.1:3128':contentOrigin();
    const audit=async(path,selector,expected)=>{
      await page.goto(base+'/learn/grammar'+path,{waitUntil:'domcontentloaded'});
      await page.locator(path?selector+' button':'#grammar-query').first().waitFor();
      await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
      const results=await page.evaluate(async()=>{
        const scan=await window.axe.run('main',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
        return scan.violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary]);
      });
      if(results.length)issues.push([path,results]);
      const phrases=await page.evaluate(async({selector,source})=>{
        const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
        const {virtual}=await import(url);
        URL.revokeObjectURL(url);
        const container=document.querySelector(selector);
        await virtual.start({container});
        try{
          for(let i=0;i<350;i++){
            await virtual.next();
            if(virtual.activeNode===container||virtual.activeNode===null||await virtual.lastSpokenPhrase()==='end of document')break;
          }
          return await virtual.spokenPhraseLog();
        }finally{
          await virtual.stop();
        }
      },{selector,source:guidepup});
      for (const text of expected)assert.ok(phrases.join(' ').includes(text),text+' missing '+phrases.slice(0,14).join(' | '));
      console.log(path||'directory',selector,phrases.length,'reader phrases, axe violations',results.length);
    };
    await audit('','main',['Ngữ pháp Try N3','Tra mẫu','Đã lưu']);
    await audit('/01','#m-start',['Bắt đầu làm gì','Lưu mẫu','Nghe','Bản dịch','Trắc nghiệm 20 câu','Đã học mẫu này']);
    const {loadLocalModule}=await import('./project-module.mjs');
    const {grammarLessons}=loadLocalModule('grammarContent');
    const {finishReading}=require('./grammar-path-steps.cjs');
    const example=page.locator('#m-start button').filter({hasText:'Nghe'}).first();
    const ref=await example.getAttribute('aria-describedby');
    assert.ok(ref&&await page.locator('#'+ref).innerText());
    await finishReading(page,grammarLessons[0]);
    await page.goto(base+'/learn/grammar/02');
    await finishReading(page,grammarLessons[1]);
    await audit('/01?target=start-drill#practice','#practice',['Điền khuyết','Kiểm tra']);
    await audit('/01?target=tell-star#practice','#practice',['Chọn bốn mảnh','Kiểm tra','Bỏ qua']);
    await audit('/02?target=tara-passage#practice','#practice',['Đọc đoạn văn','Kiểm tra']);
    await audit('/review?ids=start-meaning,finish-form','#practice',['Phần tô đậm','Kiểm tra']);
    if(issues.length){console.log(JSON.stringify(issues));process.exitCode=1;}
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
