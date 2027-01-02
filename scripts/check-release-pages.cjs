// Public pages only. Results, stored answers and modified progress have their own UI test.
const { contentOrigin } = require('./content-origins.cjs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=contentOrigin();
async function run(){
  const {loadLocalModule}=await import('./project-module.mjs');
  const {grammarLessons}=loadLocalModule('grammarContent');
  const exams=require('../public/data/exams/index.json');
  const verbs=require('../public/data/learning/verb-forms/index.json');
  const keigo=require('../public/data/learning/keigo/index.json').categories;
  const paths=['/','/dashboard','/exams','/flashcards','/guide','/learn','/login','/register','/profile','/review',
    '/learn/grammar','/learn/grammar/review?ids=start-meaning,about-form','/learn/keigo','/learn/mimikara',
    '/learn/onomatopoeia','/learn/tango','/learn/translation','/learn/verb-forms','/learn/mimikara/1',
    ...grammarLessons.map(l=>'/learn/grammar/'+l.id), ...verbs.map(l=>'/learn/verb-forms/'+l.id),
    ...keigo.map(l=>'/learn/keigo/'+l.id), ...exams.flatMap(e=>['/exams/'+e.id,'/practice/'+e.id+'?mode=practice'])];
  const total=paths.length;
  const errors=[];
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    async function worker(){
      const page=await browser.newPage({viewport:{width:320,height:800},reducedMotion:'reduce',locale:'vi-VN'});
      page.on('pageerror',err=>errors.push([page.url(),err.message]));
      while(paths.length){
        const path=paths.shift();
        try{
          await page.setViewportSize({width:320,height:800});
          const res=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:40000});
          assert.ok([200,304].includes(res.status()),'HTTP '+res.status());
          await page.locator('main').first().waitFor();
          if(path==='/profile')await page.waitForURL(url=>url.pathname==='/login');
          if(path.startsWith('/practice/'))await page.getByRole('button',{name:'Nộp bài',exact:true}).first().waitFor();
          if(path==='/learn/mimikara/1'){
            await page.waitForURL(url=>url.pathname==='/learn/mimikara'&&url.searchParams.get('lesson')==='1');
            await page.getByRole('button',{name:'Flashcard',exact:true}).first().waitFor();
          }
          if(path==='/learn')await page.locator('#grammar-title').waitFor();
          if(path==='/learn/grammar')await page.locator('#grammar-query').waitFor();
          assert.equal(new URL(page.url()).origin,origin);
          await page.evaluate(()=>document.fonts.ready.then(()=>true));
          for(const width of [320,360,1366]){
            await page.setViewportSize({width,height:width===1366?850:800});
            // Measure after CSS has switched from the desktop sidebar to the mobile header, or vice versa.
            await page.waitForFunction(width=>{
              const frame=document.querySelector('.app-frame');
              return window.innerWidth===width&&frame&&
                (parseFloat(getComputedStyle(frame).paddingLeft)>0)===(width>=1024);
            },width,{timeout:5000});
            const metrics=await page.evaluate(async()=>{
              await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
              return [document.documentElement.scrollWidth,document.querySelector('main').innerText.trim()];
            });
            assert.ok(metrics[0]<=width+1,'overflow '+metrics[0]+' at '+width);
            assert.ok(metrics[1].length>3,'blank main');
            assert.doesNotMatch(metrics[1],/Application error|This page could not be found|Internal Server Error/i);
          }
        }catch(e){errors.push([path,e.message.slice(0,240)]);}
      }
      await page.close();
    }
    await Promise.all([worker(),worker(),worker()]);
    console.log('Public pages checked:',total,'x 3 widths. Issues:',errors.length);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
