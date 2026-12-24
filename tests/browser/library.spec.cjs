const {test, expect} = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const topicQuestions = id => require('../../content/ru/topics.json').find(topic=>topic.id===id)
  .sections.flatMap(section=>section.questionIds);
const fioriQuestions = topicQuestions('fiori');
const ui5Questions = topicQuestions('ui5');
const modules = require('../../content/curriculum.json');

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
    await page.locator('.topic-card[data-open=ui5]').click();
    await expect(page.locator('.quick-row')).toHaveCount(ui5Questions.length);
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
    const full = page.locator('.question-group article');
    await expect(full).toHaveCount(Math.min(20, ui5Questions.length));
    for (let count=20; count<ui5Questions.length; count+=20) {
      await page.locator('#moreAnswers').click();
      await expect(full).toHaveCount(Math.min(count+20, ui5Questions.length));
    }
    await expect(page.locator('#moreAnswers')).toHaveCount(0);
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
      'user exit vs BAdI':'RICEFW-03', 'отличие юзер экзитов от бади':'RICEFW-03',
      'явные и неявные расширения':'RICEFW-04', 'имплисит эксплисит':'RICEFW-04',
      'sy-subrc':'BASE-05', 'screen exit':'ENH-04', 'screen exit field resets':'ENH-16',
      'BAdI filter':'ENH-08', 'BAdI filter changes':'ENH-17', 'post method return':'ENH-24',
      'Flexible Column Layout':'FIORI-27', 'UI.FieldGroup':'FIORI-28', 'i18n':'FIORI-32',
      '$$updateGroupId':'FIORI-35', 'createCompleted':'FIORI-36',
      'customer exit':'ENH-03', 'бади':'ENH-05', 'SMOD CMOD':'ENH-03', 'EXIT_SAPMV45A_003':'ENH-04',
      'ENHANCEMENT-SECTION':'ENH-10', 'энхансменты':'ENH-01', 'SPAU_ENH':'ENH-13',
      'справка по значениям':'FIORI-06', 'список значений':'FIORI-06',
      'фильтр по другому полю':'FIORI-06', 'additionalBinding':'FIORI-06',
      '@Consumption.valueHelpDefinition':'FIORI-06', '#FILTER':'FIORI-06',
      'OneWay vs TwoWay':'FIORI-21', 'requestContexts':'FIORI-23', 'OPA5':'FIORI-26',
      'RFC vs OData':'ODATA-13', 'OData и РФЦ':'ODATA-13', 'разница одата с рфс':'ODATA-13',
      'OData $expand':'ODATA-03', '$select':'ODATA-03',
      'вопрос ODATA-13':'ODATA-13', 'о дата и рфс':'ODATA-13', 'REST vs SOAP':'HTTP-01',
      'чистое ядро':'CORE-01', 'синглтон':'OO-11', 'сап уи5':'FIORI-01', 'фьори элементы':'FIORI-01',
      'бд':'SQL-10', 'индекс для таблиц':'SQL-11', 'ST22':'ABAP-14', 'короткий дамп':'ABAP-14',
      'RAISE ENTITY EVENT':'ADV-11', 'use side effects':'ADV-07', 'duplicate posting':'TEST-09',
      'ABAP Unit':'TEST-01', '%control':'RAP-22', 'EML':'RAP-08', 'rap draft':'RAP-12',
      'оптимизация запросов':'SQL-09', 'SQL trace':'SQL-10', 'оптимизация SQL':'SQL-09',
      'вопросы для архитектора':'ARCH-01', 'архитектро':'ARCH-01', 'фоиори':'FIORI-01',
      'MCP':'AI-04', 'МСП':'AI-04', 'App Authorization Variants':'IAM-08', 'Groovy':'CPI-05',
      'ProcessDirect':'CPI-07','Планвиз':'HANA-01','Adobe Forms':'FORM-01','E2E':'INTF-12',
      'BAPI':'RFC-03','DCL':'CDS-07','BOPF':'BOPF-01','SDD':'LEAD-01','CI/CD':'DELIV-01',
      'объекты полномочий':'IAM-04','свои проверки ATC':'ATC-02','iFlow':'CPI-01',
      'S4 HANA переход':'ARCH-10', 'CSRF 403':'ODATA-09', '403 CSRF':'ODATA-09',
      'тестовые двойники':'TEST-04','READ ENTITIES':'RAP-08','READ ENTITIES BY':'RAP-21',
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
    await page.goto('/?lang=' + locale + '#topic=integration&section=integration-odata');
    await expect(page.locator('#topic')).toHaveValue('odata');
    await expect(page.locator('.quick-row')).toHaveCount(13);
    await page.goto('/?lang=' + locale + '#topic=integration&search=' + encodeURIComponent('одата рфц'));
    await expect(page.locator('.question-row').first()).toHaveAttribute('id','q-ODATA-13');
    await page.goto('/?lang=' + locale + '#topic=rap&search=' + encodeURIComponent('одата рфц'));
    await expect(page.locator('.question-row')).toHaveCount(0);
    expect(issues).toEqual([]);
  });

  test(locale + ' all published answers, explanations and sources match the authoring files', async ({page}) => {
    const issues = listen(page);
    const dir = path.join(__dirname, '../../content', locale, 'questions');
    const questions = fs.readdirSync(dir).filter(file => file.endsWith('.json'))
      .flatMap(file => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).questions);
    expect(questions.length).toBe(Object.keys(modules.questions).length);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/?lang=' + locale + '#view=list');
    await expect(page.locator('.quick-row').first()).toBeVisible();

    const result = await page.evaluate(async questions => {
      const expected = new Map(questions.map(q => [q.id, q]));
      const seen = new Set(), incorrect = [];
      const clean = text => String(text).trim().replace(/\s+/g,' ');
      // Numbered stages become semantic list items. Reconstruct the authored
      // paragraph before comparison, excluding UI labels and code buttons.
      function paragraphs(block) {
        const parts = [];
        for (const child of block.children) {
          if (child.matches('p:not(.brief-pitfall)')) parts.push(child.textContent);
          if (child.matches('ol.explanation-steps')) {
            for (const item of child.children) {
              parts.push(item.value + '. ' + item.querySelector('strong').textContent +
                ' - ' + item.querySelector('p').textContent);
            }
          }
        }
        return parts.join(' ');
      }

      for (const row of document.querySelectorAll('.quick-row')) {
        const id = row.id.slice(2), q = expected.get(id);
        if (!q || seen.has(id)) { incorrect.push([id, 'unexpected question']); continue; }
        seen.add(id);
        const compare = (name, value, original) => {
          if (clean(value) !== clean(original)) incorrect.push([id, name]);
        };
        compare('title', row.querySelector('.question-row-link > span:nth-child(2)').textContent, q.question);
        compare('answer', paragraphs(row.querySelector('.row-summary')), q.answer);
        const expand = row.querySelector('[data-explain]');
        expand.click();
        await Promise.resolve();
        compare('expanded', expand.getAttribute('aria-expanded'), 'true');
        const notes = row.querySelector('.brief-notes');
        compare('detail', paragraphs(notes), q.detail);
        const pitfall = notes.querySelector('.brief-pitfall').cloneNode(true);
        pitfall.querySelector('strong').remove();
        compare('pitfall', pitfall.textContent, q.pitfall);
        const sources = [...notes.querySelectorAll('.source-more li')];
        compare('sources', sources.length, q.references.length);
        sources.forEach((source, i) => {
          compare('URL', source.querySelector('a').getAttribute('href'), q.references[i]?.url);
          compare('note', source.querySelector('p').textContent, q.references[i]?.note);
        });
        const links = [...notes.querySelectorAll('[data-related]')];
        const targets = new Set(links.map(a => a.dataset.related));
        if (!links.length || links.length > 3 || targets.size !== links.length || targets.has(id) ||
            links.some(a => !expected.has(a.dataset.related) || a.hash !== '#q-' + a.dataset.related)) {
          incorrect.push([id, 'related questions']);
        }
        expand.click();
        compare('collapsed', expand.getAttribute('aria-expanded'), 'false');
      }
      return {incorrect, missing: [...expected.keys()].filter(id => !seen.has(id))};
    }, questions);
    expect(result).toEqual({incorrect:[], missing:[]});
    expect(issues).toEqual([]);
  });
}

test('skill groups fit one, two or three columns with no isolated fourth column', async ({page})=>{
  await page.goto('/?lang=ru');
  const groups=page.locator('.subject-group');
  await expect(groups).toHaveCount(modules.skills.length);
  for(const [width,columns] of [[320,1],[768,2],[1366,3],[1600,3],[1920,3]]){
    await page.setViewportSize({width,height:900});
    const rows=await groups.evaluateAll(nodes=>nodes.map(el=>({
      top:Math.round(el.getBoundingClientRect().top),
      links:Math.round(el.querySelector('.topic-index').getBoundingClientRect().top),
      min:Math.min(...Array.from(el.querySelectorAll('.topic-card'),a=>a.getBoundingClientRect().height))
    })));
    expect(rows.filter(row=>row.top===rows[0].top),String(width)).toHaveLength(columns);
    expect(rows.every(row=>row.min>=44),String(width)).toBe(true);
    for(let i=0;i<rows.length;i+=columns){
      expect(new Set(rows.slice(i,i+columns).map(row=>row.links)).size).toBe(1);
    }
    await fits(page);
  }
});

for (const [locale,width] of [['ru',320],['en',1440]]) {
  test(locale + ' topic families, sorting, subtopics and inline reading preserve context', async ({page}) => {
    const issues = listen(page);
    await page.setViewportSize({width,height:830});
    await page.goto('/?lang=' + locale);
    const order = page.locator('#topicOrder');
    const cards = page.locator('.topic-card');
    const ids = () => cards.evaluateAll(links => links.map(link => link.dataset.open));
    const library = modules.paths.map(path=>path.topic).sort();
    await expect(page.locator('.subject-group')).toHaveCount(modules.skills.length);
    for(const skill of modules.skills){
      const group=page.locator('.subject-group[data-skill="'+skill.id+'"]');
      await expect(group.locator('h3')).toHaveText(locale==='ru'?skill.titleRu:skill.title);
      await expect(group.locator('.skill-summary')).toHaveText(locale==='ru'?skill.summaryRu:skill.summary);
      expect(await group.locator('[data-open]').evaluateAll(nodes=>nodes.map(el=>el.dataset.open))).toEqual(skill.topics);
    }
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

for (const locale of ['en','ru']) {
  test(locale+' navigation respects level counts and keeps the selected topic when cleared',async({page})=>{
    const issues=listen(page);
    await page.setViewportSize({width:1366,height:768});
    await page.goto('/?lang='+locale+'#scope=Core');
    await page.locator('#topicOrder').selectOption('count');
    const cards=page.locator('.topic-card');
    const visible=await cards.evaluateAll(nodes=>nodes.map(node=>[node.dataset.open,parseInt(node.querySelector('.card-count').textContent,10)]));
    const menu=await page.locator('.nav-topic').evaluateAll(nodes=>nodes.map(node=>[node.dataset.topic,Number(node.querySelector('.nav-count').textContent)]));
    expect(menu.filter(([,n])=>n>0)).toEqual(visible);
    const coreCount=fioriQuestions.filter(id=>modules.questions[id].level==='Core').length;
    expect(menu).toContainEqual(['fiori',coreCount]);
    expect(menu).toContainEqual(['architect',0]);
    await page.locator('.nav-topic[data-topic=fiori]').click();
    await expect(page.locator('.quick-row')).toHaveCount(coreCount);
    expect((await page.locator('#subtopics-fiori .nav-count').allTextContents()).reduce((a,b)=>a+Number(b),0)).toBe(coreCount);
    await page.locator('.nav-topic[data-topic=architect]').click();
    await expect(page.locator('.topic-start')).toHaveCount(0);
    await page.locator('.empty [data-clear-catalog-level]').click();
    await expect(page.locator('#topic')).toHaveValue('architect');
    await expect(page.locator('.quick-row')).toHaveCount(12);
    await expect(page.locator('.nav-topic[data-topic=fiori] .nav-count')).toHaveText(String(fioriQuestions.length));
    expect(issues).toEqual([]);
  });

  test(locale+' retired bookmarks, collections and deep links keep valid study material',async({page})=>{
    const issues=listen(page);
    await page.addInitScript(()=>{
      localStorage.setItem('abap-studio-bookmarks-v1',JSON.stringify(['STORY-03','ABAP-01']));
      localStorage.setItem('abap-studio-last-question-v1','STORY-03');
      localStorage.setItem('studio.jobCollections.v1',JSON.stringify({version:1,collections:[
        {id:'legacy',title:'Review',questionIds:['STORY-04','ABAP-01']}
      ]}));
    });
    await page.goto('/?lang='+locale+'#topic=interview');
    await expect(page.locator('.topic-card')).toHaveCount(modules.paths.length);
    await expect(page.locator('#continueReading')).toHaveCount(0);
    await page.locator('#savedQuestionsNav').click();
    await expect(page.locator('.question-row')).toHaveCount(1);
    await expect(page.locator('#q-ABAP-01')).toBeVisible();
    await page.locator('#jobCollectionsNav').click();
    await page.locator('[data-id=legacy] [data-action=learn]').click();
    await expect(page.locator('#q-ABAP-01')).toBeVisible();
    await expect(page.locator('#view')).not.toContainText('STORY-');
    await page.goto('/?lang='+locale+'#q-STORY-01');
    await page.reload();
    await expect(page.locator('.topic-card')).toHaveCount(modules.paths.length);
    expect(issues).toEqual([]);
  });
}

for (const width of [320,390]) {
  test('expanded code uses more room and one scroll area at '+width+'px',async({page})=>{
    const issues=listen(page);
    await page.setViewportSize({width,height:800});
    await page.goto('/?lang='+(width===320?'ru':'en')+'#topic=fiori');
    await page.locator('[data-review-code=FIORI-03]').click();
    const inline=page.locator('#view .code-window');
    const opener=page.locator('#view [data-enlarge-code]');
    const before=(await inline.boundingBox()).width;
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    const preview=page.locator('#codeDialog .code-window');
    await expect(preview).toBeVisible();
    expect((await preview.boundingBox()).width).toBeGreaterThan(before);
    expect(await preview.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1);
    await page.locator('#codeDialog [data-code-step="1"]').click();
    await expect(page.locator('#closeCode')).toBeInViewport();
    await expect(page.locator('#codeDialog .code-focus').first()).toBeInViewport();
    await fits(page);
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await expect(page.locator('#view [data-code-step="1"]')).toHaveAttribute('aria-pressed','true');
    expect(issues).toEqual([]);
  });
}
