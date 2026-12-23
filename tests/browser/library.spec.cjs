const {test, expect} = require('@playwright/test');
const modules = require('../../curriculum/learning.json');

const listen = page => {
  const issues = [];
  page.on('pageerror', err => issues.push(err.message));
  page.on('console', message => {
    if (message.type() === 'error') issues.push(message.text());
  });
  return issues;
};

async function fits(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

for (const [locale, width] of [['ru', 320], ['en', 768], ['ru', 1366]]) {
  test(locale + ' at ' + width + 'px can skim, save and review code with no setup', async ({page}) => {
    const issues = listen(page);
    await page.setViewportSize({width, height: 812});
    await page.goto('/?lang=' + locale);
    await expect(page.locator('.topic-card')).toHaveCount(modules.paths.length);
    await expect(page.locator('.topic-card').first()).toBeInViewport();
    await fits(page);
    await page.locator('.topic-card[data-open=fiori]').click();
    await expect(page.locator('.quick-row')).toHaveCount(10);
    await expect(page.locator('#quickReview')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#q-FIORI-09 .row-summary')).toContainText('JSONModel');
    await fits(page);
    await page.locator('[data-review-code=FIORI-09]').click();
    await expect(page.locator('.focused-card > h2')).toBeVisible();
    await expect(page.locator('.focused-card h3.code-example-title')).toBeVisible();
    await expect(page.locator('.code-window')).toContainText('mvc:View');
    await fits(page);
    await page.locator('#questionTopic').click();
    await page.locator('#collapseAll').click();
    await expect(page.locator('.row-summary')).toHaveCount(0);
    await page.locator('#expandAll').click();
    await expect(page.locator('.question-group article')).toHaveCount(10);
    await page.locator('#quickReview').click();
    await page.goto('/?lang=' + locale + '#topic=architect');
    await expect(page.locator('.quick-row')).toHaveCount(12);
    await page.locator('#q-ARCH-12 .question-row-link').click();
    await expect(page.locator('.focused-card .rubric')).toHaveCount(1);
    await expect(page.locator('.focused-card .question-sources a').first()).toHaveAttribute('href', /^https:/);
    await page.locator('[data-save-question=ARCH-12]').click();
    await page.reload();
    await expect(page.locator('[data-save-question=ARCH-12]')).toHaveAttribute('aria-pressed', 'true');
    await fits(page);
    expect(issues).toEqual([]);
  });
}

for (const locale of ['en', 'ru']) {
  test(locale + ' search ranks bilingual topics, technical terms, spelling and ABAP examples', async ({page}) => {
    const issues = listen(page);
    await page.setViewportSize({width: locale === 'ru' ? 360 : 1280, height: 800});
    await page.goto('/?lang=' + locale);
    await page.keyboard.press('Control+k');
    const input = page.locator('#globalSearchInput');
    const top = page.locator('[data-search-result]').first();
    for (const [query, expected] of Object.entries({
      'рап05':'RAP-05', 'RAP 5':'RAP-05', 'Fiori-9':'FIORI-09', 'SQL 8':'SQL-08',
      'Fiori':'FIORI-01', 'фиори':'FIORI-01', 'SAP UI5':'FIORI-01', 'фьори elements':'FIORI-01',
      'CDS view entity':'CDS-02', 'внутренних таблиц':'ABAP-01', 'таблицы внутренние':'ABAP-01',
      'SELECT SINGLE':'SQL-08', 'FAE':'SQL-02', '@UI.lineItem':'FIORI-03', 'submitBatch':'FIORI-10',
      'RFC vs OData':'ODATA-13', 'OData и РФЦ':'ODATA-13', 'разница одата с рфс':'ODATA-13',
      'OData $expand':'ODATA-03', '$select':'ODATA-03',
      'вопрос ODATA-13':'ODATA-13', 'о дата и рфс':'ODATA-13', 'REST vs SOAP':'HTTP-01',
      'чистое ядро':'CORE-01', 'синглтон':'OO-11', 'сап уи5':'FIORI-01', 'фьори элементы':'FIORI-01',
      'ABAP Unit':'TEST-01', '%control':'RAP-22', 'EML':'RAP-08', 'rap draft':'RAP-12',
      'оптимизация запросов':'SQL-09', 'SQL trace':'SQL-10', 'оптимизация SQL':'SQL-09',
      'вопросы для архитектора':'ARCH-01', 'архитектро':'ARCH-01', 'фоиори':'FIORI-01',
      'чем OData отличается от RFC':'ODATA-13', 'fiorri':'FIORI-01',
    })) {
      await input.fill(query);
      await expect(top, query).toHaveAttribute('data-search-result', expected);
    }
    await expect(page.locator('#globalSearchCount')).toContainText(locale === 'ru' ? 'Возможное написание' : 'Spelling suggestion');
    await input.fill('архитектор');
    const architect = await page.locator('[data-search-result]').evaluateAll(items => items.slice(0,12).map(x => x.dataset.searchResult));
    expect(architect).toHaveLength(12);
    expect(architect.every(id => id.startsWith('ARCH-'))).toBe(true);
    await input.fill('RAP-999');
    await expect(top).toHaveCount(0);
    await page.locator('#clearGlobalSearch').click();
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
    await expect(page.locator('#clearGlobalSearch')).toBeHidden();
    await input.fill('///');
    await expect(top).toHaveCount(0);
    await input.fill('разница одата с рфс');
    await input.press('ArrowDown');
    await expect(top).toBeFocused();
    await expect(top.locator('strong mark')).toHaveCount(2);
    await fits(page);
    await top.press('Enter');
    await expect(page).toHaveURL(/#q-ODATA-13$/);
    await page.locator('#backSearch').click();
    await expect(input).toHaveValue('разница одата с рфс');
    await input.fill('ZC_PurchaseOrder');
    await expect(top).toHaveAttribute('data-search-code','fiori-order-fields');
    await input.press('Enter');
    await expect(page.locator('.code-window')).toContainText('ZC_PurchaseOrder');
    await page.locator('#backSearch').click();
    await input.press('Escape');
    await expect(page.locator('#searchDialog')).not.toBeVisible();
    await page.goto('/?lang=' + locale + '#topic=integration&search=' + encodeURIComponent('одата рфц'));
    await expect(page.locator('.question-row').first()).toHaveAttribute('id','q-ODATA-13');
    await page.goto('/?lang=' + locale + '#topic=rap&search=' + encodeURIComponent('одата рфц'));
    await expect(page.locator('.question-row')).toHaveCount(0);
    expect(issues).toEqual([]);
  });

  test(locale + ' all published question summaries are visible and match their sources', async ({page}) => {
    const issues = listen(page);
    await page.goto('/?lang=' + locale + '#view=list');
    await expect(page.locator('.quick-row').first()).toBeVisible();
    const counts = await page.evaluate(() => {
      const expected = new Map(readStudioData('study-data').flatMap(m => m.questions.map(q => [q.id, q.answer])));
      const rows = [...document.querySelectorAll('.quick-row')];
      const clean = value => String(value).trim().replace(/\s+/g,' ');
      const incorrect = [];
      for (const row of rows) {
        const node = row.querySelector('.row-summary').cloneNode(true);
        node.querySelector('.row-code')?.remove();
        const key = row.id.slice(2);
        if (!expected.has(key) || clean(node.textContent) !== clean(expected.get(key))) incorrect.push(key);
        expected.delete(key);
      }
      return {incorrect, missing: [...expected.keys()]};
    });
    expect(counts).toEqual({incorrect:[], missing:[]});
    expect(issues).toEqual([]);
  });
}

for (const [locale,width] of [['ru',320],['en',1440]]) {
  test(locale + ' topic families, sorting, subtopics and inline reading preserve context', async ({page}) => {
    const issues = listen(page);
    await page.setViewportSize({width,height:830});
    await page.goto('/?lang=' + locale);
    const order = page.locator('#topicOrder');
    const cards = page.locator('.topic-card');
    const ids = () => cards.evaluateAll(links => links.map(link => link.dataset.open));
    const library = modules.paths.map(path=>path.topic).sort();
    await expect(page.locator('.subject-group')).toHaveCount(4);
    expect((await ids()).sort()).toEqual(library);
    await expect(cards.first()).toHaveAttribute('data-open','abap');
    await order.selectOption('title');
    await expect(order).toBeFocused();
    const titles = await cards.locator('strong').allTextContents();
    expect(titles).toEqual([...titles].sort(new Intl.Collator(locale,{numeric:true,sensitivity:'base'}).compare));
    expect((await ids()).sort()).toEqual(library);
    await fits(page);
    await order.selectOption('count');
    const counts = (await cards.locator('.card-count').allTextContents()).map(s=>parseInt(s,10));
    expect(counts).toEqual([...counts].sort((a,b)=>b-a));
    await page.reload();
    await expect(order).toHaveValue('count');
    const sidebar = await page.locator('.nav-topic').evaluateAll(all=>all.map(x=>x.dataset.topic));
    expect(await ids()).toEqual(sidebar);
    await order.selectOption('subject');
    await page.locator('[data-open=abap]').click();
    await page.locator('#learnFilters summary').click();
    await page.locator('#section').selectOption('abap-tables');
    await expect(page).toHaveURL(/section=abap-tables/);
    await page.locator('#learnFilters summary').click();
    const button = page.locator('#q-ABAP-01 .row-more');
    const block = page.locator('#brief-ABAP-01');
    await expect(block).toBeHidden();
    await button.focus();
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded','true');
    await expect(button).toBeFocused();
    const question = await page.evaluate(()=>readStudioData('study-data').flatMap(x=>x.questions).find(q=>q.id==='ABAP-01'));
    await expect(block).toContainText(question.detail.split('\n')[0]);
    await expect(block).toContainText(question.pitfall);
    await expect(page.locator('.brief-detail:visible')).toHaveCount(1);
    await fits(page);
    await page.locator('[data-review-code=ABAP-01]').click();
    await page.locator('#questionTopic').click();
    await expect(block).toBeVisible();
    await button.press('Space');
    await expect(block).toBeHidden();
    await page.emulateMedia({reducedMotion:'reduce'});
    await button.click();
    await expect(block).toBeVisible();
    const animations = await page.locator('#q-ABAP-01').evaluate(row=>row.getAnimations({subtree:true})
      .map(animation=>animation.animationName||animation.transitionProperty));
    expect(animations).not.toContain('explain-rule');
    expect(animations).not.toContain('transform');
    await button.click();
    await button.click();
    await expect(block.locator('.brief-pitfall')).toHaveCount(1);
    expect(issues).toEqual([]);
  });
}
