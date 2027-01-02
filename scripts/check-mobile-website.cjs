// Run against the local production build, or pass --production for the public site.
// Each run uses an ephemeral guest profile. No account or external AI calls.
const { contentOrigin } = require('./content-origins.cjs');
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');

async function run() {
  const iphone = process.argv.includes('--webkit');
  const base = process.argv.includes('--production')
    ? contentOrigin() : 'http://127.0.0.1:3128';
  const browser = iphone ? await webkit.launch() : await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  try {
    const page = await browser.newPage({
      ...devices[iphone ? 'iPhone 13' : 'Pixel 5'], locale: 'vi-VN', reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const button = name => page.getByRole('button', { name, exact: true }).first();
    const go = async path => {
      const response = await page.goto(base + path, { waitUntil: 'domcontentloaded' });
      assert.ok(response.ok(), path);
      await page.locator('main').waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => true));
    };
    await go('/');
    await page.locator('.garden-link').waitFor();
    const install = button('Cài ứng dụng');
    await install.waitFor();
    const manifest = await page.evaluate(async () => {
      const response = await fetch(document.querySelector('link[rel=manifest]').href);
      const { start_url, display, icons } = await response.json();
      const sizes = await Promise.all([...icons.map(i => i.src),
        document.querySelector('link[rel=apple-touch-icon]').href].map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }));
      return { start_url, display, sizes };
    });
    assert.deepEqual(manifest, {
      start_url: '/', display: 'standalone', sizes: [[192,192],[512,512],[512,512],[180,180]],
    });
    for (const [width, height] of [[320, 730], [390, 844], [412, 786], [412, 811]]) {
      await page.setViewportSize({ width, height });
      const blockers = await page.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const pill = document.querySelector('.install-entry').getBoundingClientRect();
        return [...document.querySelectorAll('main :is(a,button,input,select,textarea,summary)')]
          .filter(el => {
            const r = el.getBoundingClientRect();
            return r.width && r.height && r.right > pill.left && r.left < pill.right &&
              r.top < pill.bottom && r.bottom > pill.top;
          }).map(el => el.className);
      });
      assert.deepEqual(blockers, [], 'install button collision at ' + width + 'x' + height);
    }
    await page.locator('.garden-link').tap();
    await button('Đóng vườn cây').tap();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    if (!iphone) {
      await page.evaluate(() => {
        const event = new Event('beforeinstallprompt', { cancelable: true });
        window.prompts = 0;
        event.prompt = async () => { window.prompts++; };
        event.userChoice = Promise.resolve({ outcome: 'dismissed' });
        window.dispatchEvent(event);
      });
      await install.tap();
      assert.equal(await page.evaluate(() => window.prompts), 1);
    }
    await install.tap();
    await page.getByRole('dialog', { name: 'Cài Học cùng VuyAnh' }).waitFor();
    await page.getByText(iphone ? 'Thêm vào Màn hình chính' : 'Thêm vào màn hình chính', { exact: true }).waitFor();
    await button('Đóng hướng dẫn cài đặt').tap();
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
    await install.waitFor({ state: 'detached' });
    console.log('PASS install assets, touch targets, garden, install guide and installed state');

    await page.setViewportSize({ width: 320, height: 730 });
    // Inject one failed request at the page boundary. A service worker can
    // otherwise handle the request before Playwright sees it on WebKit.
    await page.addInitScript(() => {
      if (location.pathname !== '/exams') return;
      const fetchFile = window.fetch.bind(window);
      window.fetch = (input, init) => {
        if (input === '/data/exams/index.json') {
          window.fetch = fetchFile;
          return Promise.reject(new TypeError('Simulated network failure'));
        }
        return fetchFile(input, init);
      };
    });
    await go('/exams');
    const retry = page.getByRole('alert').getByRole('button', { name: 'Thử lại' });
    await retry.waitFor();
    const query = page.getByRole('searchbox', { name: 'Tìm đề thi' });
    await query.fill('2010');
    await retry.tap();
    await page.getByRole('link', { name: /Xem chi tiết .*2010/ }).first().waitFor();
    assert.equal(await query.inputValue(), '2010');
    for (const route of ['/exams', '/learn/translation']) {
      if (route !== '/exams') await go(route);
      await page.locator('main select').first().waitFor();
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route);
    }
    console.log('PASS exam retry, retained query and long select options at 200%');

    await page.setViewportSize({ width: 667, height: 320 });
    await go('/practice/n3-2010-12?mode=exam');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.locator('button[title="Mở danh sách câu hỏi"]').tap();
    await page.locator('dialog[open] button[title="Câu 2"]').tap();
    await button('Nộp bài').tap();
    await button('Làm tiếp').tap();
    await button('Nộp bài').tap();
    await button('Nộp bài ngay').tap();
    await page.waitForURL('**/results/*');
    await page.locator('main h1').waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS exam navigation, cancel, submit and result in landscape');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
