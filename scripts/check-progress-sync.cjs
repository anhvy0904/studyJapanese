// Only run against a disposable local database. Never sign in to a public deployment.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { devices } = require('playwright');

module.exports = async function checkProgressSync(browser,base,guest,iosBrowser=browser) {
  assert.equal(require('path').basename(process.cwd()),'verify-fixes');
  assert.ok(!process.env.VERCEL && !process.env.TURSO_DATABASE_URL && !process.env.TURSO_AUTH_TOKEN);
  assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
  const pages=[],errors=[];
  const marks='jlptn3:v1:bookmarks',notes='jlptn3:v2:session:grammar:notes';
  const email=randomUUID()+'@example.test', password=randomUUID();
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const saved=p=>p.locator('[data-sync=saved]').waitFor();
  const wake=p=>p.evaluate(()=>window.dispatchEvent(new Event('online')));
  const post=r=>r.url().endsWith('/api/progress') && r.request().method()==='POST';
  const read=(p,key)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const write=(p,key,value)=>p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,value]);
  async function open(engine,profile) {
    const p=await engine.newPage({...profile,serviceWorkers:'block',reducedMotion:'reduce'});
    pages.push(p);
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(22000);
    return p;
  }
  // WebKit can report cancelled Next.js prefetches as page errors during
  // immediate full-page test navigations. Finish loading before leaving.
  async function settle(p) {
    if (p.context().browser().browserType().name()==='webkit') await p.waitForLoadState('networkidle');
  }
  async function auth(p,register=false,address=email) {
    await p.goto(base+(register?'/register':'/login'));
    const values=register?{name:'Kiểm thử',email:address,password,confirm:password}:{email:address,password};
    for(const [key,value] of Object.entries(values)) await p.locator('main input[name='+key+']').fill(value);
    await settle(p);
    await p.locator('main form .study-primary').click();
    await p.waitForURL('**/profile');
    await saved(p);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  async function logout(p) {
    await button(p,'Đăng xuất').click();
    await p.waitForURL(url=>url.pathname!=='/profile');
    await p.locator('main').waitFor();
  }
  try {
    const web=await open(browser,{viewport:{width:1250,height:850}});
    const android=await open(browser,devices['Pixel 7']);
    const ios=await open(iosBrowser,devices['iPhone 13']);
    await auth(web,true);
    if (guest) {
      await web.locator('main input[type=file]').last().setInputFiles({
        name:'guest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(guest)),
      });
      await web.getByText(/Sai phiên bản/).waitFor();
    }
    const id=(await (await web.request.get(base+'/api/account')).json()).user.id;
    const prefix='jlpt:user:'+id+':';
    const cloud=async()=> {
      const r=await web.request.get(base+'/api/progress',{headers:{'X-Learner-Id':id}});
      assert.equal(r.status(),200);
      return r.json();
    };
    const waitForMark=(p,mark)=>p.waitForFunction(([key,value])=>JSON.parse(localStorage.getItem(key)||'[]').includes(value),[prefix+marks,mark]);
    await web.goto(base+'/learn/verb-forms/ta');
    await button(web,'Đánh dấu đã học').click();
    await web.getByText('Đã học bài này').waitFor();
    await web.goto(base+'/learn/grammar/01');
    await web.locator('#m-start .try-tick input').check();
    await web.locator('#m-finish').waitFor();
    await web.goto(base+'/profile');
    await saved(web);
    await web.goto(base+'/');
    await button(web,'15 phút').click();
    await web.locator('#short-study button').filter({hasText:'Tạm dừng'}).click();
    await web.goto(base+'/profile');
    await saved(web);
    const first=await cloud();
    assert.ok(first.backup.entries['jlptn3:v2:study']);
    await android.goto(base+'/login');
    await write(android,marks,['guest']);
    await write(android,prefix+marks,['older-phone']);
    await write(android,prefix+'jlpt_admin_secret','excluded');
    await auth(android);
    const initial=(await cloud()).backup.entries;
    assert.deepEqual(JSON.parse(initial[marks]),['older-phone']);
    assert.ok(!Object.keys(initial).some(k=>k.includes('secret')));
    await auth(ios);
    for (const p of [ios,android]) {
      await settle(p);
      await p.goto(base+'/');
      await p.locator('#short-study').getByText('Tiếp tục buổi học').waitFor();
      assert.deepEqual((await read(p,prefix+'jlptn3:v2:study')).agenda,JSON.parse(first.backup.entries['jlptn3:v2:study']).agenda);
      await settle(p);
      await p.goto(base+'/learn/verb-forms/ta');
      await p.getByText('Đã học bài này').waitFor();
      await settle(p);
      await p.goto(base+'/learn/grammar/01');
      await p.getByText('Đã học 1/9 mẫu').waitFor();
      assert.ok(await p.locator('#m-start .try-tick input').isChecked());
      assert.equal(await p.locator('article[id^=m-]').count(),2);
      await settle(p);
      await p.goto(base+'/profile');
      await saved(p);
      await waitForMark(p,'older-phone');
    }
    console.log('Verified automatic web to mobile login, legacy device data and guest isolation');
    await wake(web);
    await waitForMark(web,'older-phone');
    // Hold two writes until both have read the same revision, then let SQLite arbitrate.
    let release,arrivals=0,conflicts=0;
    const barrier=new Promise(resolve=>{release=resolve});
    const intercept=async route=>{
      if (route.request().method()==='POST' && ++arrivals<=2) {
        if (arrivals===2) release();
        await barrier;
      }
      await route.continue();
    };
    const devicesToRace=[web,android];
    const collision=r=>{if(post(r)&&r.status()===409)conflicts++};
    for(const [i,p] of devicesToRace.entries()) {
      await p.route('**/api/progress',intercept);
      p.on('response',collision);
      await write(p,prefix+marks,['older-phone',i?'mobile':'desktop']);
      await write(p,prefix+notes,{[i?'m':'w']:{draft:i?'犬':'猫'}});
    }
    const timeout=setTimeout(()=>release(),10000);
    try {
      await Promise.all(devicesToRace.map(async p=>{
        const accepted=p.waitForResponse(r=>post(r)&&r.status()===200);
        await wake(p);
        await accepted;
        await p.unroute('**/api/progress',intercept);
      }));
    } finally {clearTimeout(timeout);release();}
    assert.ok(conflicts>0);
    await wake(ios);
    await waitForMark(ios,'desktop');
    await waitForMark(ios,'mobile');
    assert.deepEqual(await read(ios,prefix+notes),{m:{draft:'犬'},w:{draft:'猫'}});
    console.log('Verified automatic 409 retry, combined notes and bookmarks');
    // Keep typing while a connection is lost. Simulate only the sync endpoint failing.
    await ios.route('**/api/progress**',r=>r.abort());
    await write(ios,prefix+marks,[...await read(ios,prefix+marks),'offline']);
    await wake(ios);
    await ios.locator('[data-sync=retry],[data-sync=offline]').waitFor();
    await ios.unroute('**/api/progress**');
    await settle(ios);
    await ios.reload();
    await saved(ios);
    await wake(web);
    await waitForMark(web,'offline');
    await android.goto(base+'/learn/grammar/01');
    await android.locator('#m-start .try-tick input').waitFor();
    const accepted=web.waitForResponse(r=>post(r)&&r.ok());
    await write(web,prefix+marks,[...await read(web,prefix+marks),'later']);
    await wake(web);
    await accepted;
    await wake(android);
    await android.getByText(/Dữ liệu từ máy khác sẽ hiện/).waitFor();
    assert.ok(!(await read(android,prefix+marks)).includes('later'));
    await android.goto(base+'/profile');
    await saved(android);
    await waitForMark(android,'later');
    await button(android,'Xem các bản trước khi gộp').click();
    await android.getByText(/Tải bản máy chủ #1 ·/).waitFor();
    await android.getByText(/Tải bản trên thiết bị/).first().waitFor();
    const revision=(await cloud()).revision;
    await android.reload();
    await saved(android);
    assert.equal((await cloud()).revision,revision);
    assert.deepEqual(await read(android,marks),['guest']);
    await logout(android);
    await auth(android,true,'second-'+randomUUID()+'@example.test');
    await android.goto(base+'/learn/grammar/01');
    await android.locator('#m-start .try-tick input').waitFor();
    assert.ok(!await android.locator('#m-start .try-tick input').isChecked());
    await android.goto(base+'/profile');
    await saved(android);
    await logout(android);
    await auth(android);
    await waitForMark(android,'later');
    assert.deepEqual(await read(android,marks),['guest']);
    // Lost reply: the server wrote the update, but the client saw a network error.
    let dropped=false;
    await web.route('**/api/progress',async route=>{
      if (!dropped && route.request().method()==='POST') {
        dropped=true;
        const result=await route.fetch();
        assert.equal(result.status(),200);
        return route.abort();
      }
      await route.continue();
    });
    await write(web,prefix+marks,[...await read(web,prefix+marks),'ack-lost']);
    await wake(web);
    await web.locator('[data-sync=retry],[data-sync=offline]').waitFor();
    await web.unroute('**/api/progress');
    const acknowledged=(await cloud()).revision;
    // Wait for automatic retry without simulating a focus or online event.
    await saved(web);
    assert.equal((await cloud()).revision,acknowledged);
    assert.equal(JSON.parse((await cloud()).backup.entries[marks]).filter(v=>v==='ack-lost').length,1);

    // A write while the previous POST is in flight must be uploaded on the next pass.
    let edited=false;
    await web.route('**/api/progress',async route=>{
      if (!edited && route.request().method()==='POST') {
        edited=true;
        await write(web,prefix+marks,[...await read(web,prefix+marks),'during-request']);
      }
      await route.continue();
    });
    await write(web,prefix+marks,[...await read(web,prefix+marks),'before-request']);
    const secondSave=web.waitForResponse(r=>post(r) && r.ok() && r.request().postData().includes('during-request'));
    await wake(web);
    await secondSave;
    await web.unroute('**/api/progress');
    await saved(web);
    const afterEdit=JSON.parse((await cloud()).backup.entries[marks]);
    assert.ok(afterEdit.includes('during-request') && afterEdit.includes('before-request'));

    // Fail the second storage write. Verify the first was rolled back, then retry.
    await wake(ios);
    await waitForMark(ios,'during-request');
    await saved(ios);
    const previousMarks=await read(ios,prefix+marks);
    const previousNotes=await read(ios,prefix+notes);
    await ios.evaluate(key=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if (k===key) throw new DOMException('Test quota','QuotaExceededError');
        return set.call(this,k,v);
      };
    },prefix+notes);
    await write(web,prefix+marks,[...afterEdit,'after-quota']);
    await write(web,prefix+notes,{...previousNotes,q:{draft:'花'}});
    const updated=web.waitForResponse(r=>post(r)&&r.ok());
    await wake(web);
    await updated;
    await wake(ios);
    await ios.locator('[data-sync=storage]').waitFor();
    assert.deepEqual(await read(ios,prefix+marks),previousMarks);
    assert.deepEqual(await read(ios,prefix+notes),previousNotes);
    await settle(ios);
    await ios.reload();
    await saved(ios);
    await waitForMark(ios,'after-quota');
    assert.equal((await read(ios,prefix+notes)).q.draft,'花');
    const stable=(await cloud()).revision;
    await ios.evaluate(k=>localStorage.setItem(k,'{broken'),prefix+notes);
    await wake(ios);
    await ios.locator('[data-sync=invalid]').waitFor();
    assert.equal((await cloud()).revision,stable);
    assert.equal(await ios.evaluate(k=>localStorage.getItem(k),prefix+notes),'{broken');
    await write(ios,prefix+notes,{...previousNotes,q:{draft:'花'}});
    await wake(ios);
    await saved(ios);
    console.log('Verified lost reply, in-flight edits, quota rollback, retry and malformed data protection');
    // The same draft was edited off-line on two devices using the same account.
    // Only one text can be displayed. The other must still be downloadable.
    await write(ios,prefix+notes,{...previousNotes,q:{draft:'local alternate'}});
    const beforeConflict=await cloud();
    const revisedNotes={...previousNotes,q:{draft:'cloud alternate'}};
    const edit=await web.request.post(base+'/api/progress',{
      headers:{'X-Learner-Id':id,'X-JLPT-Client':'web','Content-Type':'application/json'},
      data:{revision:beforeConflict.revision,backup:{...beforeConflict.backup,
        entries:{...beforeConflict.backup.entries,[notes]:JSON.stringify(revisedNotes)}}},
    });
    assert.equal(edit.status(),200);
    await wake(ios);
    await ios.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).q.draft==='cloud alternate',prefix+notes);
    await saved(ios);
    await button(ios,'Xem các bản trước khi gộp').click();
    const [version]=await Promise.all([
      ios.waitForEvent('download'),
      ios.getByText(/Tải bản trên thiết bị/).first().click(),
    ]);
    const recovered=JSON.parse(require('node:fs').readFileSync(await version.path()));
    assert.equal(recovered.owner,id);
    assert.equal(JSON.parse(recovered.entries[notes]).q.draft,'local alternate');
    await version.delete();
    assert.equal(JSON.parse((await cloud()).backup.entries[notes]).q.draft,'cloud alternate');
    console.log('Verified same-note collision preserves readable private pre-merge content');
    assert.deepEqual(errors,[]);
    console.log('Verified network recovery, safe delayed refresh, version history, idempotent restart and account switching');
  } finally {
    await Promise.all(pages.map(p=>p.close()));
  }
};
