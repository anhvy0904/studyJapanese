// Optional assistive technology check. Requires @guidepup/virtual-screen-reader.
const { contentOrigin } = require('./content-origins.cjs');
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const origin=contentOrigin();
async function run(){
  const source=fs.readFileSync(require.resolve('@guidepup/virtual-screen-reader/browser.js'),'utf8');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({locale:'vi-VN',reducedMotion:'reduce'});
    let checked=0;
    async function verify(path,selector){
      await page.goto(origin+path,{waitUntil:'domcontentloaded'});
      const controls=page.locator('main '+selector);
      await controls.first().waitFor();
      const results=await controls.evaluateAll(async(nodes,source)=>{
        const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
        const {virtual}=await import(url);
        URL.revokeObjectURL(url);
        const results=[];
        for(const node of nodes){
          const name=node.getAttribute('aria-label');
          await virtual.start({container:node.parentElement});
          try {
            for(let n=0;n<50;n++){
              await virtual.next();
              if((await virtual.lastSpokenPhrase()).includes(name))break;
            }
            results.push([name,(await virtual.spokenPhraseLog()).join(' ')]);
          }finally{await virtual.stop();}
        }
        return results;
      },source);
      for(const [name,phrases] of results)assert.ok(name&&phrases.includes(name),path+' '+name);
      checked+=results.length;
      console.log(path,results.length,'spoken names');
    }
    await verify('/learn/verb-forms','input[aria-label="Tìm động từ"]');
    for(const e of require('../public/data/exams/index.json'))await verify('/exams/'+e.id,'input[type="radio"]');
    for(const k of require('../public/data/learning/keigo/index.json').categories)
      await verify('/learn/keigo/'+k.id,'button[aria-label^="Nghe cách đọc "]');
    console.log('Total virtual reader controls:',checked);
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
