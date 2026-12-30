// Runs in a fresh guest context with no account or remote study records.
const assert = require('node:assert/strict');

module.exports = async function checkLessonTools(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const button = name => page.getByRole('button', { name, exact: true });
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const ids = state => state.queue.map(item => item.id);
  function checkOrder(before, after, start) {
    assert.deepEqual(after.slice(0, start), before.slice(0, start));
    assert.notEqual(after[start], before[start]);
    assert.deepEqual([...before].sort(), [...after].sort());
  }
  try {
    for (const [course, slug] of [['tango','tango'], ['mimikara','mimikara'], ['ono','onomatopoeia']]) {
      const snapshot = mode => page.evaluate(({ course, mode }) => {
        const key = Object.keys(localStorage).find(k => k.includes(':session:' + course + ':') && k.endsWith(':' + mode));
        return JSON.parse(localStorage.getItem(key));
      }, { course, mode });
      await page.goto(base + '/learn/' + slug, { waitUntil: 'domcontentloaded' });
      const pending = page.waitForResponse('**/api/lessons/' + course + '/*');
      await page.locator('.lesson-row:enabled').first().tap();
      const { entries } = await (await pending).json();
      await button('Danh sách').tap();
      const search = page.getByLabel('Tìm từ trong bài');
      await button('Tùy chọn danh sách').tap();
      await page.locator('#word-display select').selectOption('learned');
      await button('Tùy chọn danh sách').tap();
      const word = entries.at(-1).word;
      await search.fill(word);
      await page.locator('#lesson-activity h2').filter({hasText: word}).first().waitFor();
      if (course === 'tango') {
        for (const text of ['ちちおや', 'チチオヤ', 'nguoi cha']) {
          await search.fill(text);
          await page.locator('#lesson-activity h2').filter({hasText:'父親'}).first().waitFor();
        }
      }
      await search.fill('xxx-no-match-xxx');
      await page.getByText('Không tìm thấy từ này trong bài.').waitFor();
      await button('Xóa tìm kiếm').tap();
      assert.equal(await search.inputValue(), '');
      assert.equal(await page.locator('#lesson-activity article').count(), Math.min(10, entries.length));
      await fits();

      await button('Flashcard').tap();
      await page.getByRole('button', { name: /Lật thẻ xem nghĩa/ }).click();
      const initial = await snapshot('flashcards');
      await button('Xáo thẻ').tap();
      const deck = await snapshot('flashcards');
      assert.notEqual(deck.active, initial.active);
      assert.equal(deck.active, deck.order[0]);
      assert.equal(deck.flipped, false);
      assert.deepEqual([...deck.order].sort(), entries.map(e => e.id).sort());
      assert.equal(await page.getByLabel('Tiến độ flashcard').getAttribute('value'), '0');
      await page.reload({waitUntil: 'domcontentloaded'});
      await button('Xáo thẻ').waitFor();
      assert.deepEqual(await snapshot('flashcards'), deck);
      await fits();
      if (course === 'tango') {
        await button('Tự động').tap();
        await button('Tạm dừng').tap();
        const card = page.locator('dialog .study-card [lang=ja]').first();
        const first = await card.textContent();
        await button('Xáo thẻ tự động').tap();
        assert.notEqual(await card.textContent(), first);
        await button('Tiếp tục').waitFor();
        await button('Đóng trình phát').tap();
        assert.deepEqual(await snapshot('flashcards'), deck);
        await page.getByRole('button', { name: /Lật thẻ xem nghĩa/ }).tap();
        await page.getByRole('button', { name: /^Dễ/ }).tap();
        await button('Xáo thẻ').tap();
        const reviewed = await snapshot('flashcards');
        assert.equal(reviewed.order.length, entries.length - 1);
        assert.ok(!reviewed.order.includes(deck.active));
        assert.equal(await page.getByLabel('Tiến độ flashcard').getAttribute('value'), '1');
      }

      for (const [mode, label] of [['quiz','Trắc nghiệm'], ['dictation','Chép chính tả'], ['exercise','Bài tập']]) {
        await button(label).tap();
        const shuffle = button('Xáo câu');
        await shuffle.waitFor();
        const before = await snapshot(mode);
        assert.ok(before.queue.length >= 3, course + ' ' + mode);
        await shuffle.tap();
        const shuffled = await snapshot(mode);
        checkOrder(ids(before), ids(shuffled), 0);
        if (mode === 'quiz') {
          await page.locator('.activity-surface .grid button').first().tap();
          await button('Câu tiếp theo').waitFor();
        } else {
          await page.locator('#onomatopoeia-answer').fill('にほん');
        }
        const pendingAnswer = await snapshot(mode);
        await shuffle.tap();
        const saved = await snapshot(mode);
        checkOrder(ids(shuffled), ids(saved), 1);
        assert.deepEqual(saved.results, pendingAnswer.results);
        assert.equal(saved.input, pendingAnswer.input);
        assert.equal(saved.checked, mode === 'quiz');
        await fits();
        if (course === 'tango') {
          await page.reload({waitUntil:'domcontentloaded'});
          await shuffle.waitFor();
          assert.deepEqual(await snapshot(mode), saved);
        }
        if (mode !== 'quiz') await button('Kiểm tra').tap();
        await button('Câu tiếp theo').tap();
        const next = await snapshot(mode);
        assert.equal(next.index, 1);
        assert.equal(next.results.length, 1);
        assert.deepEqual(ids(next), ids(saved));
      }
      console.log('Verified search, shuffle and progress for', slug);
    }

    await page.goto(base + '/learn/grammar/01#m-start');
    const toggle = page.locator('.contents-toggle');
    const panel = page.locator('#contents-panel');
    await toggle.tap();
    assert.equal(await panel.locator('a').count(), 1);
    assert.ok(await panel.locator('.is-locked').count() > 0);
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    await page.locator('#m-start input[type=checkbox]').check();
    await page.locator('#m-finish').waitFor();
    await toggle.tap();
    const query = page.getByLabel('Tìm trong bài ngữ pháp');
    await query.fill('lam xong mot viec');
    assert.equal(await panel.locator('a').count(), 1);
    await panel.locator('a[href="#m-finish"]').tap();
    await panel.waitFor({state:'hidden'});
    await page.locator('#contents a[href="#m-finish"][aria-current]').waitFor({state:'attached'});
    assert.ok((await page.locator('#m-finish').boundingBox()).y > (await toggle.boundingBox()).height);
    await fits();
    await page.setViewportSize({width:1280, height:720});
    await panel.waitFor();
    await button('Xóa tìm kiếm').click();
    const rail = await panel.boundingBox();
    assert.ok(rail.x + rail.width < (await page.locator('#m-finish').boundingBox()).x);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('#contents a[href="#m-start"][aria-current]').waitFor();
    await panel.locator('a[href="#m-finish"]').click();
    await page.locator('#contents a[href="#m-finish"][aria-current]').waitFor();
    assert.ok((await panel.boundingBox()).y < 40);
    await fits();
    assert.deepEqual(errors, []);
    console.log('Verified sticky grammar contents, search, progress and mobile navigation');
  } finally {
    await page.close();
  }
};
