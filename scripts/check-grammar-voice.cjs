// Measure the browser's actual speech start event, leaving system audio settings untouched.
const { contentOrigin } = require('./content-origins.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
async function run(){
  const browser=await chromium.launch({channel:process.env.GRAMMAR_BROWSER||'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    page.setDefaultTimeout(24000);
    await page.addInitScript(()=>{
      const speech=window.speechSynthesis;
      if(!speech)return;
      const play=speech.speak.bind(speech);
      speech.speak=utterance=>{
        const request=performance.now();
        const result=window.voiceTest={language:utterance.lang,voice:utterance.voice?.name};
        utterance.addEventListener('start',()=>{result.latency=Math.round(performance.now()-request)});
        utterance.addEventListener('end',()=>{result.ended=true});
        utterance.addEventListener('error',e=>{result.error=e.error});
        play(utterance);
      };
    });
    const start=Date.now();
    await page.goto(contentOrigin() + '/learn/grammar/01#m-start',{waitUntil:'domcontentloaded'});
    await page.locator('#contents button').first().waitFor();
    console.log('Desktop 1366x768, lesson ready (ms)',Date.now()-start);
    await page.waitForFunction(()=>speechSynthesis.getVoices().some(v=>v.lang.startsWith('ja')&&v.localService));
    const button=page.locator('#m-start button').filter({hasText:'Nghe'}).first();
    await button.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>window.voiceTest?.ended||window.voiceTest?.error);
    const info=await page.evaluate(()=>window.voiceTest);
    console.log(info);
    assert.ok(info.ended&&info.language==='ja-JP'&&Number.isFinite(info.latency));
  } finally {
    await browser.close();
  }
}
run().catch(err=>{console.error(err);process.exitCode=1});
