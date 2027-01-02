// Disposable production build only, with a local SQLite database and synthetic browser profiles.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const path=require('node:path');
const http=require('node:http');
const {chromium,webkit}=require('playwright');
process.chdir(path.join(__dirname,'..'));
assert.equal(path.basename(process.cwd()),'verify-fixes');
assert.ok(!process.env.TURSO_DATABASE_URL && !process.env.TURSO_AUTH_TOKEN && !process.env.VERCEL);
const app=require('next')({dev:false,hostname:'127.0.0.1'});
let disconnect=false;
async function check(browser,base,part) {
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(24000);
  const settle=async()=>{if(browser.browserType().name()==='webkit')await p.waitForLoadState('networkidle');};
  const go=async route=>{await settle();await p.goto(base+route);await p.locator('main').waitFor();await settle();};
  const btn=name=>p.getByRole('button',{name,exact:true}).first();
  const visible=s=>p.locator('main').getByText(s).first().waitFor();
  const read=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
  const fit=async selector=>{
    await p.locator(selector).first().waitFor();
    const {y,height}=await p.locator(selector).first().boundingBox();
    assert.ok(y>=0 && y+height<=p.viewportSize().height+2,selector+' outside screen '+[y,height]);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),selector+' overflow');
  };
  const study='jlptn3:v2:study',cards='jlptn3:v1:flashcards_list';
  try{
    if(part==='ux'){
      await go('/learn/tango?lesson=1-1&mode=quiz');
      const pick=word=>p.locator('.activity-surface button').filter({hasText:word}).first().click();
      await pick(/người mẹ|mẹ,/);
      await visible(/Bạn chọn 母親.*父親/);
      await fit('.answer-next button');
      await btn('+ Thẻ cá nhân').click();
      await visible(/Đã lưu 父親/);
      await p.setViewportSize({width:844,height:390});
      await p.addStyleTag({content:'html{font-size:21px!important}'});
      await p.locator('.activity-surface h2').scrollIntoViewIfNeeded();
      await fit('.answer-next button');
      await p.setViewportSize({width:320,height:640});
      if(browser.browserType().name()==='webkit'){
        await btn('Câu tiếp theo').click();
        await visible('Câu 2 / 26');
      }
      await go('/review');
      await p.locator('.review-row').filter({hasText:'父親'}).filter({hasText:'Tango'}).getByText('Ôn ngay').click();
      await pick('người cha');await btn('Xem kết quả').click();
      await visible('Đã ôn 1/1');await visible('Đang học · 1/26 từ');
      const d=await read(study);
      assert.ok(!d.lessons['tango:1-1'].exposed);
      assert.ok(!Object.values(d.days).some(row=>row.lessons?.includes('tango:1-1')));
      await p.getByText('Tiếp tục câu 2/26').click();
      await visible('Câu 2 / 26');
      await go('/');await visible('Tiếp tục học');
      for(const width of [320,390]){
        await p.setViewportSize({width,height:width===320?640:844});
        await fit('.lesson-pick .study-primary');
        assert.equal(await p.locator('.install-dock').count(),0);
      }
      await go('/dashboard');await visible('1/26 từ đã luyện');
      await go('/learn/tango');await visible('1/26 từ đã luyện');
      assert.ok(await p.locator('.lesson-row').nth(1).isDisabled());
      console.log('UX01 UX02 UX03 OK');
      await go('/learn/grammar');
      for(const word of ['うちに','という']){
        await p.locator('main input:not([type=checkbox])').first().fill(word);
        await p.locator('.lookup-note').filter({hasText:word}).first().waitFor();
        assert.ok(await p.locator('.lookup-note p[lang=ja]').count()>=2);
        await btn('Lưu để xem sau').click();
        await btn('Bỏ lưu').waitFor();
      }
      assert.ok(!Object.keys((await read(study)).lessons).some(k=>k.includes('grammar')));
      await go('/learn/tango?lesson=1-1&mode=list');
      await btn('+ Thẻ cá nhân').click();await visible(/Đã lưu 父親/);
      assert.equal((await read(cards)).length,1);
      console.log('UX04 UX06 OK');
      await go('/register');
      const password=randomUUID();
      for(const [name,value] of Object.entries({name:'Test',email:randomUUID()+'@example.test',password,confirm:password})){
        await p.locator('input[name='+name+']').fill(value);
      }
      await btn('Tạo tài khoản').click();await visible('Hồ sơ của tôi');
      const guest=await read(cards);
      const count=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('jlpt:user:')&&k.endsWith('flashcards_list')).flatMap(k=>JSON.parse(localStorage[k])).length);
      assert.equal(await count(),0);
      await btn('Xem trước dữ liệu khách').click();await btn('Giữ riêng').click();
      assert.equal(await count(),0);
      for(let i=0;i<2;i++){
        await btn('Xem trước dữ liệu khách').click();
        await settle();
        await Promise.all([p.waitForEvent('load'),btn('Xác nhận gộp vào tài khoản').click()]);
        await settle();
        await visible('Hồ sơ của tôi');
        assert.equal(await count(),1);assert.deepEqual(await read(cards),guest);
      }
      console.log('UX05 OK');
    }
    if(part==='reading'){
      await p.setViewportSize({width:1366,height:800});
      const path='/practice/n3-2021-12?mode=exam';
      await go(path);await btn('Nộp bài').waitFor();
      await p.evaluate(()=>{
        const key='jlptn3:v1:attempts',rows=JSON.parse(localStorage.getItem(key));
        rows[0].currentQuestionId='n3-2021-12-q058';localStorage.setItem(key,JSON.stringify(rows));
      });
      await go(path);
      await p.locator('summary').filter({hasText:'Thẻ cá nhân từ bài đọc'}).first().click();
      const form=p.locator('main form').filter({hasText:'Từ trong đoạn đọc'}).first();
      await form.locator('[name=word]').fill('人気');await form.locator('[name=reading]').fill('にんき');
      await form.locator('[name=meaning]').fill('sự nổi tiếng');
      await btn('Lưu thẻ').click();await btn('Lưu thẻ').click();
      await form.locator('[name=meaning]').fill('bóng người');await form.locator('[name=reading]').fill('ひとけ');
      await btn('Lưu thẻ').click();
      const rows=await read(cards);
      assert.equal(rows.length,2);assert.ok(rows.every(c=>c.examTitle.includes('Bài đọc')));
      assert.equal(rows[0].examId,rows[1].examId);
      await go('/flashcards');await visible('Thẻ cá nhân');
      console.log('UX06 passage, separate senses, shared source, repeated save OK');
    }
    if(part==='extra'){
      await go('/learn/tango?lesson=1-1&mode=dictation');
      const input=p.locator('#onomatopoeia-answer');
      await input.fill('かな');await input.press('Enter');
      await visible('Chưa đúng');
      await fit('.answer-next button');
      await input.press('Enter');
      await visible('Câu 2 / 26');
      await go('/exams');await btn('Chưa làm (9)').waitFor();
      await p.evaluate(()=>{
        const row={startedAt:new Date().toISOString(),mode:'exam',checkedQuestionIds:[],flaggedQuestionIds:[],elapsedSeconds:10,
          gradingRevision:'r1',answers:{'n3-2021-12-q001':'4'}};
        localStorage.setItem('jlptn3:v1:attempts',JSON.stringify([
          {...row,attemptId:'done',examId:'n3-2021-12',status:'completed',submittedAt:row.startedAt},
          {...row,attemptId:'open',examId:'n3-2025-07',status:'in_progress',submittedAt:null}
        ]));
      });
      await p.reload();
      for(const name of ['Đang làm (1)','Đã nộp (1)','Cần ôn (1)','Chưa làm (7)']){
        await btn(name).click();
        assert.equal(await btn(name).getAttribute('aria-pressed'),'true');
      }
      await go('/register');
      const email=randomUUID()+'@example.test',password=randomUUID(),updated=randomUUID();
      const fill=async values=>{
        for(const [name,value] of Object.entries(values))await p.locator('main input[name='+name+']').fill(value);
      };
      await fill({name:'Test',email,password,confirm:password});
      await btn('Tạo tài khoản').click();await visible('Hồ sơ của tôi');
      await p.getByText('Mã khôi phục và đổi mật khẩu').click();
      await fill({current:password});await btn('Tạo mã mới').click();
      const recovery=await p.locator('main code').first().innerText();
      assert.equal(recovery.length,48);
      await btn('Đăng xuất').click();await p.waitForURL(base+'/');
      await go('/login');
      await p.getByText('Quên mật khẩu?').click();
      await fill({resetEmail:email,recovery,newPassword:updated,confirm:updated});
      await btn('Xác nhận đổi mật khẩu').click();await visible('Đã đặt mật khẩu mới');
      await fill({email,password:updated});
      await p.locator('main form').first().getByRole('button',{name:'Đăng nhập'}).click();
      await visible('Hồ sơ của tôi');
      console.log('Verified keyboard, completed, unfinished, due filters, one-use reset and fresh login');
    }
    if(part==='learn'){
      await go('/');
      await btn('5 phút').waitFor();
      await p.evaluate(study=>{
        const items=Array.from({length:7},(_,n)=>['id'+n,{id:'id'+n,label:'猫'+n,topic:'Tango N3',lessonId:'tango:1-1',href:'/learn/tango',
          correct:false,mistakes:2,streak:0,due:'2020-01-01',updatedAt:new Date().toISOString(),recall:{meaning:'mèo '+n,reading:'ねこ'}}]);
        localStorage.setItem(study,JSON.stringify({version:2,items:Object.fromEntries(items),days:{},lessons:{},sessions:{}}));
      },study);
      await go('/');
      await btn('5 phút').click();await btn('Bước tiếp').click();await btn('Tạm dừng').click();
      await p.reload();await btn('Tiếp tục buổi học').click();await visible('Bước 2/3');
      await btn('Kết thúc sớm').click();await visible('Đã luyện 0 mục');
      await go('/review');await btn('Kiểm tra lại 5 từ').click();
      for(let i=0;i<5;i++){
        await p.locator('#mistakes input').fill(i?'ねこ':'いぬ');
        await p.locator('#mistakes').getByText('Kiểm tra',{exact:true}).click();
        await p.locator('#mistakes').getByText('Tiếp',{exact:true}).click();
        if(i===1)await p.reload();
      }
      await visible('Đúng 4/5');
      assert.equal(Object.keys((await read(study)).lessons).length,0);
      console.log('HT01 HT02 OK');
      await go('/exams');
      await btn('Chưa làm (9)').click();
      await btn('10 câu').click();await visible('Câu 1/10');
      const quick=p.locator('#quick-exam');
      await quick.locator('button').filter({hasText:/^1\./}).first().click();
      await quick.getByText('Tiếp',{exact:true}).click();await p.reload();
      await visible('Câu 2/10');
      await btn('Chấm lượt ngắn · 1/10').click();
      await visible('Lượt ngắn · Đúng');
      await p.getByLabel('Kỹ năng luyện nhanh').selectOption('reading');
      await btn('15 phút').click();await visible('Đọc hiểu · Câu 1/30');
      assert.equal(await read('jlptn3:v1:attempts'),null);
      await p.evaluate(()=>{
        const key='jlptn3:v2:session:quick-exam',r=JSON.parse(localStorage[key]);
        localStorage[key]=JSON.stringify({...r,end:Date.now()-100});
      });
      await p.reload();await visible('Lượt ngắn · Đúng 0/30');
      console.log('HT03 OK');
      // Intercept inside the page, before WebKit can route a request to a service worker.
      await p.addInitScript(()=>{
        const original=window.fetch.bind(window);
        window.fetch=(input,options)=>input==='/api/ai/translation'
          ?Promise.resolve(new Response(JSON.stringify({error:'Thử lỗi chấm'}),{status:503})):original(input,options);
      });
      await go('/learn/translation');
      await p.locator('#sentence-input-0').fill('わたし');
      await btn('Chấm câu này').click();await visible('Thử lỗi chấm');
      await btn('So sánh với đáp án').click();await visible('Đáp án tham khảo');
      await btn('Tiếp').click();await btn('Tiếp').click();
      await p.locator('#sentence-input-2').fill('ねこ');
      await p.reload();
      await p.locator('#sentence-input-2').waitFor();
      assert.equal(await p.locator('#sentence-input-2').inputValue(),'ねこ');
      await btn('Toàn bài').click();
      assert.equal(await p.locator('#sentence-input-0').inputValue(),'わたし');
      await btn('Từng câu').click();
      await btn('Trước').click();await p.locator('#sentence-input-1').waitFor();
      console.log('HT05 OK');
      await go('/dashboard');
      await p.locator('input[name=date]').fill('2038-01-01');
      await p.locator('select[name=skill]').selectOption('Nghe');
      await btn('Lưu kế hoạch').click();await p.reload();await visible('Nghe một hội thoại');
      await go('/');
      for(const level of ['N2','N1']){
        await p.locator('.level-switch button').filter({hasText:level}).first().click();
        await visible('Chọn N3 để về khóa chính');
        assert.equal((await read(study)).level,level);
      }
      await p.locator('.level-switch button').filter({hasText:'N3'}).first().click();
      assert.equal((await read(study)).level,'N3');
      assert.equal((await read(study)).examGoal.skill,'Nghe');
      console.log('HT06 HT08 OK');
    }
    if(part==='offline'){
      await go('/learn/listening');
      await btn('Nghe hội thoại').waitFor();
      const files=await p.evaluate(async()=>{
        const result=[];
        if(typeof AudioContext==='undefined'){
          // Playwright WebKit for Windows provides media elements but no Web Audio API.
          for(let i=1;i<=10;i++){
            const player=new Audio();
            await new Promise((resolve,reject)=>{
              const timer=setTimeout(()=>reject(Error('No MP3 metadata for clip '+i)),7000);
              player.onloadedmetadata=()=>{clearTimeout(timer);resolve();};
              player.onerror=()=>{clearTimeout(timer);reject(Error('Could not open clip '+i));};
              player.preload='metadata';player.src='/listening/'+i+'.mp3';player.load();
            });
            result.push([player.duration,player.readyState>=1]);
          }
          return result;
        }
        const audio=new AudioContext();
        for(let i=1;i<=10;i++){
          const clip=await audio.decodeAudioData(await (await fetch('/listening/'+i+'.mp3')).arrayBuffer());
          const signal=clip.getChannelData(0);
          result.push([clip.duration,signal.some(x=>Math.abs(x)>0.02)]);
        }
        await audio.close();return result;
      });
      assert.ok(files.every(([duration,loud])=>duration>8&&loud));
      await btn('Nghe hội thoại').click();
      await btn('Lùi 5 giây').click();await p.getByLabel('Tốc độ nghe').selectOption('1.25');
      assert.equal(await p.getByText('Lời thoại',{exact:true}).count(),0);
      await p.getByRole('button',{name:/^3\. 住所/}).click();await visible('Chính xác');
      await p.getByText('Lời thoại',{exact:true}).click();await visible('引っ越し');
      await btn('Tải bài ngoại tuyến').click();await visible('Đã tải bài');
      p.once('dialog',d=>d.accept());await btn('Lượt mới').click();
      await p.getByLabel('Chế độ nghe').selectOption('exam');
      await btn('Nghe hội thoại').click();
      assert.equal(await p.locator('audio').count(),1);
      await p.locator('audio').evaluate(a=>{a.currentTime=a.duration-0.1;});
      await btn('Đã phát một lần').waitFor();
      await p.reload();await btn('Đã phát một lần').waitFor();
      assert.ok(await btn('Đã phát một lần').isDisabled());
      console.log('HT04 OK',files.map(x=>Math.round(x[0])));
      await go('/learn/tango?lesson=1-1');
      await btn('Tải bài ngoại tuyến').click();await visible('Đã tải bài');
      const keys=await p.evaluate(async()=>{const cache=await caches.open('jlpt-public-lessons-v1');return (await cache.keys()).map(r=>r.url);});
      assert.equal(keys.length,2);assert.ok(keys.every(k=>k.includes('/offline-packs/')));
      // WebKit's emulated offline flag can abort navigation before the worker.
      // Cut the loopback server connection instead, including subresource requests.
      await settle();
      if(browser.browserType().name()==='webkit')disconnect=true;
      else await p.context().setOffline(true);
      console.log('Disconnected, opening the offline reader');
      await go('/learn/tango');
      await visible('Kho học ngoại tuyến');
      console.log('Reader available');
      await p.getByRole('button',{name:/Nghe N3/}).click();
      const range=await p.evaluate(async()=>{
        const r=await fetch('/offline-audio/0.mp3',{headers:{Range:'bytes=0-19'}});
        return [r.status,(await r.arrayBuffer()).byteLength];
      });
      assert.deepEqual(range,[206,20]);
      try{
        await p.locator('audio').evaluate(a=>Promise.race([a.play(),new Promise((_,reject)=>
          setTimeout(()=>reject(Error('Audio state '+[a.networkState,a.readyState,a.error?.code])),8000))]));
        console.log('Offline playback started');
      }catch(err){
        if(browser.browserType().name()!=='webkit'||!String(err).includes('NotSupportedError'))throw err;
        await visible('Trình duyệt chưa phát được âm thanh');
        const [download]=await Promise.all([p.waitForEvent('download'),p.getByText('Lưu MP3 để nghe bằng trình phát của máy').click()]);
        const readBytes=require('node:fs').readFileSync;
        assert.ok(readBytes(await download.path()).equals(readBytes('public/listening/1.mp3')));
        await download.delete();
        console.log('LIMIT Windows WebKit native player cannot play a local URL. Verified offline MP3 export byte for byte.');
      }
      await p.getByText('住所を書く',{exact:true}).click();
      await visible('Đã lưu trên máy');
      await p.reload();console.log('Offline reload OK');await p.getByRole('button',{name:/Tango N3/}).click();
      await p.getByText(/bố, người cha/).click();await visible('Đã lưu trên máy');
      if(browser.browserType().name()==='webkit')disconnect=false;
      else await p.context().setOffline(false);
      console.log('Reconnected');await go('/');await btn('5 phút').waitFor();
      const after=await read(study);
      assert.ok(after.items['tango:word:c1_u1_1'].correct);
      assert.equal(after.items['listening:0'].history.length,2);
      assert.equal(Object.keys(after.lessons).length,0);
      await p.reload();await btn('5 phút').waitFor();
      assert.equal((await read(study)).items['listening:0'].history.length,2);
      console.log('HT07 OK');
    }
    assert.deepEqual(errors,[]);
  }catch(e){console.log(part==='extra'?p.url():(await p.locator('main').innerText().catch(()=> '')).slice(0,520),errors);throw e;}
  finally{await p.close();}
}
(async()=>{
  await app.prepare();const handle=app.getRequestHandler();
  const server=http.createServer((req,res)=>disconnect?req.socket.destroy():handle(req,res));
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=process.argv.includes('webkit')?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{await check(browser,'http://127.0.0.1:'+server.address().port,process.argv[2]||'ux');}
  finally{await browser.close();server.close();await app.close();}
})().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)});
