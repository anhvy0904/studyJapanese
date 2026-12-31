// Isolated guest profile. Only the release marker is simulated, never the exam.
const assert = require('node:assert/strict');

module.exports = async function checkReleaseBell(browser, base) {
  // On WebKit a service worker can bypass the Playwright route mocking a release.
  const serviceWorkers = browser.browserType().name() === 'webkit' ? 'block' : 'allow';
  await checkResume(browser, base, serviceWorkers);
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, serviceWorkers });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(25000);
  try {
    const response = await page.request.get(base + '/api/release');
    assert.ok(response.ok());
    assert.match(response.headers()['cache-control'], /no-store/);
    assert.match((await response.json()).version, /^(local|[a-f0-9]{12})$/);
    const button = name => page.getByRole('button', { name, exact: true });
    const bell = button('Thông báo, có tin mới');
    const panel = page.getByRole('dialog', { name: 'Thông báo' });
    await page.goto(base + '/exams', { waitUntil: 'domcontentloaded' });
    await button('Đã xuất bản (9)').waitFor();
    assert.equal(await page.getByText(/Có chấm điểm · 73 câu kèm lời giải/).count(), 3);
    await bell.click();
    await panel.getByText('Thêm 3 đề N3 có chấm điểm').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await button('Đánh dấu đã đọc').click();
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    assert.ok(await button('Thông báo').evaluate(el => document.activeElement === el));
    await page.setViewportSize({width:1280,height:850});
    await page.reload({ waitUntil:'domcontentloaded' });
    await button('Thu gọn').click();
    assert.ok(await button('Thông báo').locator('svg').isVisible());
    await button('Thông báo').click();
    await button('Đã đọc tất cả').waitFor();
    await button('Đóng thông báo').click();
    const mock = 'a12345678901';
    await page.route('**/api/release', route => route.fulfill({json:{ version: mock }}));
    const id = 'n3-2025-07';
    await page.goto(base + '/practice/' + id + '?mode=practice', {waitUntil:'domcontentloaded'});
    await button('Câu tiếp').waitFor();
    const choose = async n => {
      const option = page.locator('main button span.font-japanese').nth(n - 1);
      await option.waitFor();
      if (browser.browserType().name() === 'webkit') await option.click();
      else await page.keyboard.press(String(n));
    };
    await choose(1);
    await page.getByText('CHÍNH XÁC!', {exact:true}).first().waitFor();
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await button('Thông báo, có bản cập nhật').click();
    await panel.getByText(/Bạn có thể tiếp tục học/).waitFor();
    await page.keyboard.press('Escape');
    await button('Câu tiếp').click();
    await choose(4);
    await page.getByText('CHƯA CHÍNH XÁC', {exact:true}).first().waitFor();
    await button('Nộp bài').click();
    await button('Nộp bài ngay').click();
    await page.getByText('Đúng 1 / 73 câu đã duyệt', {exact:true}).waitFor();
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('jlptn3:v1:attempts'))[0]);
    const attempt = await saved();
    assert.equal(attempt.status, 'completed');
    assert.equal(attempt.gradingRevision, 'r1');
    assert.equal(attempt.answers[id + '-q002'], '4');
    await page.goto(base + '/', {waitUntil:'domcontentloaded'});
    await page.locator('summary').filter({ hasText: 'Điều chỉnh mục tiêu' }).click();
    const field = page.locator('input[name="minutes"]');
    await field.fill('41');
    await button('Thông báo, có bản cập nhật').waitFor();
    assert.equal(await field.inputValue(), '41');
    await page.locator('summary').filter({ hasText: 'Điều chỉnh mục tiêu' }).click();
    await page.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload');
    await button('Thông báo, có bản cập nhật').waitFor();
    assert.deepEqual(await saved(), attempt);
    await page.evaluate(() => { window.stillHere = true; window.dispatchEvent(new Event('online')); });
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => window.stillHere), true);
    assert.deepEqual(errors, []);
    console.log('Verified release bell, 320px layout, saved results, deferred refresh and reload guard');
  } finally {
    await page.close();
  }
};

// A foreground check can finish just after a touch, before the first poll.
// The user should not need a second interaction to apply an idle update.
async function checkResume(browser, base, serviceWorkers) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers });
  try {
    await page.addInitScript(() => {
      Object.defineProperty(AbortSignal, 'timeout', { value: undefined });
      Object.defineProperty(navigator, 'standalone', { value: true });
    });
    const version = 'b12345678901';
    await page.route('**/api/release', route => route.fulfill({json:{version}}));
    await page.goto(base + '/learn', {waitUntil:'domcontentloaded'});
    await page.locator('main a').first().waitFor();
    await page.evaluate(() => {
      window.dispatchEvent(new Event('pointerdown'));
      window.dispatchEvent(new Event('online'));
    });
    await page.getByRole('button', {name:'Thông báo, có bản cập nhật'}).waitFor();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('jlpt:updates:reload')), null);
    await page.waitForFunction(expected =>
      sessionStorage.getItem('jlpt:updates:reload') === expected &&
      performance.getEntriesByType('navigation')[0]?.type === 'reload', version, {timeout:18000});
    await page.locator('main a').first().waitFor();
    console.log('Verified standalone resume after touch without AbortSignal.timeout');
  } finally {
    await page.close();
  }
}
