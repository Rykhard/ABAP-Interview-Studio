const {test, expect} = require('@playwright/test');

async function expectLayout(page) {
  const clipped = await page.evaluate(() => {
    const selectors = '.guide-filters, .guide-summary, .guided-library-card button, .lesson-intro, .guide-progress, .lesson-state-values, .scene-board';
    const overflow = [...document.querySelectorAll(selectors)].filter(el => el.scrollWidth > el.clientWidth + 1);
    if (document.documentElement.scrollWidth > innerWidth + 1) overflow.push(document.body);
    return overflow.map(el => el.className);
  });
  expect(clipped).toEqual([]);
}

for (const [lang, width] of [['ru', 320], ['en', 1366]]) {
  test(lang + ' guide search, topic filter and return to the same entry', async ({page}) => {
    await page.setViewportSize({width, height: 900});
    await page.goto('/?lang=' + lang + '#view=lessons');
    const entries = page.locator('[data-open-lesson]');
    const search = page.locator('#guideSearch');
    const topic = page.locator('#guideTopic');
    await expect(entries).toHaveCount(32);
    await expectLayout(page);
    await expect(page.locator('#guideResultCount')).toBeHidden();
    const introBox = await page.locator('#intro').boundingBox();
    const searchBox = await search.boundingBox();
    expect(searchBox.y - introBox.y - introBox.height).toBeGreaterThanOrEqual(10);
    const icon = await page.locator('.guide-search .topic-icon').boundingBox();
    expect(icon.width).toBeLessThan(25);
    await topic.selectOption('extensions');
    await expect(entries).toHaveCount(2);
    await expect(page.locator('#guideResultCount')).toHaveText(lang === 'ru' ? '2 из 32' : '2 of 32');
    await search.fill('ENH-17');
    await expect(entries).toHaveCount(1);
    await entries.click();
    await expect(page.locator('[data-lesson="lesson-badi-filter"]')).toBeVisible();
    const intro = page.locator('.lesson-intro');
    const title = await intro.locator('h3').boundingBox();
    const scenario = await intro.locator('p').boundingBox();
    expect(scenario.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
    await page.locator('.lesson-navigation .primary').click();
    await expect(page.locator('.lesson-step-list [aria-current=step]')).toHaveText('2');
    await expectLayout(page);
    await page.locator('#questionTopic').click();
    await expect(search).toHaveValue('ENH-17');
    await expect(topic).toHaveValue('extensions');
    await expect(entries).toHaveCount(1);
    await expect(entries).toBeFocused();
    await entries.press('Enter');
    await expect(page.locator('.lesson-step-list [aria-current=step]')).toHaveText('2');
    await page.locator('#questionTopic').click();
    await search.fill('no-such-lesson-3289571');
    await expect(entries).toHaveCount(0);
    await page.locator('[data-reset-guides]').click();
    await expect(entries).toHaveCount(32);
    await expect(search).toBeFocused();
    await expect(topic).toHaveValue('');
  });

  test(lang + ' lesson state, keyboard focus and references survive every step', async ({page}) => {
    await page.setViewportSize({width, height: 920});
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/?lang=' + lang + '#q-FIORI-10');
    await page.locator('button[data-study-view="guided"]').click();
    const guide = page.locator('.lesson-player');
    const step = guide.locator('[aria-current=step]');
    const next = guide.locator('.lesson-navigation .primary');
    const back = guide.locator('.lesson-navigation button:first-child');
    await expect(back).toBeDisabled();
    await guide.locator('.lesson-sources summary').click();
    await next.focus();
    for (let i = 1; i <= 5; i++) {
      await expect(step).toHaveText(String(i));
      await expect(guide.locator('.lesson-sources')).toHaveAttribute('open', '');
      await expect(next).toBeFocused();
      await expect(guide.locator('.lesson-takeaway')).toHaveCount(i === 5 ? 1 : 0);
      if (i === 3) {
        await expect(guide.locator('.lesson-explanation')).toContainText('createCompleted');
        await expect(guide.locator('.state-before').first()).toBeVisible();
      }
      expect(await guide.evaluate(el => el.getAnimations({subtree: true}).length)).toBe(0);
      await expectLayout(page);
      await next.press('Enter');
    }
    await expect(step).toHaveText('1');
    await expect(back).toBeDisabled();
    await expect(guide.locator('.state-before')).toHaveCount(0);
    await next.press('Enter');
    await back.press('Enter');
    await expect(next).toBeFocused();
    await expect(step).toHaveText('1');
  });
}

test('switch between a simulation and its worked example without losing either position', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/?lang=en#q-ABAP-01');
  await page.locator('button[data-study-view="guided"]').click();
  const choice = page.locator('[data-lesson-choice]');
  await choice.selectOption('lesson-internal-tables-text');
  await page.locator('.lesson-step-list button').nth(1).click();
  await choice.selectOption('lesson-internal-tables');
  await page.locator('[data-scene-option="type"]').selectOption('hashed');
  await page.locator('[data-scene-option="task"]').selectOption('customer');
  await page.locator('.scene-step-nav button').last().click();
  await expect(page.locator('.scene-hash-members .is-match')).toHaveCount(2);
  await expectLayout(page);
  await page.locator('[data-language="ru"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('[data-scene-option="type"]')).toHaveValue('hashed');
  await expect(page.locator('.scene-hash-members .is-match')).toHaveCount(2);
  await choice.selectOption('lesson-internal-tables-text');
  await expect(page.locator('.lesson-step-list [aria-current=step]')).toHaveText('2');
  await choice.selectOption('lesson-internal-tables');
  await expect(page.locator('.scene-hash-members .is-match')).toHaveCount(2);
  await page.locator('[data-scene-action="restart"]').click();
  await expect(page.locator('.scene-step-nav [aria-current=step]')).toHaveText('1');
  await expect(page.locator('[data-scene-option="type"]')).toHaveValue('hashed');
});

test('both RAP save paths are reachable, independent and reversible', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  await page.goto('/?lang=en#q-RAP-05');
  await page.locator('button[data-study-view="guided"]').click();
  const choice = page.locator('[data-lesson-choice]');
  await choice.selectOption('lesson-rap-save');
  await expect(choice.locator('option:checked')).toHaveText('Successful save');
  await expect(page.locator('.lesson-step-list button')).toHaveCount(6);
  await page.locator('.lesson-step-list button').last().click();
  await expect(page.locator('.save-flow-stop')).toHaveCount(0);
  await choice.selectOption('lesson-rap-save-rejected');
  await expect(page.locator('.lesson-step-list button')).toHaveCount(4);
  await page.locator('.lesson-navigation .primary').click();
  await expect(page.locator('.save-flow-stop')).toContainText('ADJUST_NUMBERS');
  await page.locator('.lesson-navigation button:first-child').click();
  await expect(page.locator('.save-flow-stop')).toHaveCount(0);
  await choice.selectOption('lesson-rap-save');
  await expect(page.locator('.lesson-step-list [aria-current=step]')).toHaveText('6');
});

test('an interaction stays local and resets the simulated transaction when its inputs change', async ({page}) => {
  await page.setViewportSize({width: 360, height: 820});
  await page.goto('/?lang=ru#q-RAP-16');
  await page.locator('button[data-study-view="guided"]').click();
  const last = page.locator('.scene-step-nav button').last();
  const saved = page.locator('.scene-order .scene-value:first-child strong');
  const sent = [];
  page.on('request', request => sent.push(request.method()));
  await last.click();
  await expect(saved).toHaveText(['11','10','11']);
  await page.locator('[data-scene-option="grouping"]').selectOption('shared');
  await expect(page.locator('.scene-step-nav [aria-current=step]')).toHaveText('1');
  await last.click();
  await expect(saved).toHaveText(['10','10','10']);
  await page.locator('[data-scene-option="validity"]').selectOption('valid');
  await last.click();
  await expect(saved).toHaveText(['11','11','11']);
  await page.locator('.scene-comparison-panel summary').click();
  await expect(page.locator('.scene-comparison.is-current')).toHaveAttribute('data-scene-comparison','valid');
  await expectLayout(page);
  expect(sent).toEqual([]);
});

test('a conflict keeps the local edit and the saved value distinct until refresh', async ({page}) => {
  await page.goto('/?lang=en#q-ADV-01');
  await page.locator('button[data-study-view="guided"]').click();
  for (const [first, other, tried, saved] of [['ana','ben','4','3'],['ben','ana','3','4']]) {
    const client = page.locator('[data-scene-node="' + other + '"] strong');
    const server = page.locator('[data-scene-node="server"] strong');
    await page.locator('[data-scene-option="first"]').selectOption(first);
    await page.locator('.scene-step-nav button').nth(2).click();
    await expect(client).toHaveText([tried,'V1']);
    await expect(server).toHaveText([saved,'V2']);
    await expect(page.locator('.lesson-explanation')).toContainText('HTTP 412');
    await page.locator('.scene-navigation .primary').click();
    await expect(client).toHaveText([saved,'V2']);
    await page.locator('.scene-navigation .primary').click();
    await expect(server).toHaveText([tried,'V3']);
  }
});
