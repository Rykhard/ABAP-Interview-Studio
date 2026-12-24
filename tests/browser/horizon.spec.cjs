const {test, expect} = require('@playwright/test');
const reading = require('../../content/reading.json');
const topicQuestions = id => require('../../content/ru/topics.json').find(topic=>topic.id===id)
  .sections.flatMap(section=>section.questionIds);
const fioriQuestions = topicQuestions('fiori');
const skills = require('../../content/curriculum.json').skills;

async function fits(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

for (const [locale, width] of [['ru', 360], ['en', 1366]]) {
  test(locale + ' directory, focused reading, uninterrupted answers and Zen', async ({page}) => {
    await page.setViewportSize({width, height: 812});
    await page.goto('/?lang=' + locale);
    const list = page.locator('.subject-group');
    await expect(list).toHaveCount(skills.length);
    for (const [i, skill] of skills.entries()) {
      expect(await list.nth(i).locator('[data-open]').evaluateAll(links => links.map(a => a.dataset.open)))
        .toEqual(skill.topics);
    }
    const advanced = page.locator('[data-level-filter="Advanced"]');
    await advanced.click();
    await expect(advanced).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#scope')).toHaveValue('Advanced');
    await page.locator('[data-level-filter="all"]').click();
    await page.locator('[data-open="rap"]').click();
    await page.locator('[data-explain="RAP-08"]').click();
    await expect(page.locator('#brief-RAP-08 .question-sources')).toBeVisible();
    await expect(page.locator('#brief-RAP-08 .connections,#brief-RAP-08 [data-related]')).toHaveCount(0);
    await page.locator('.row-focus[data-open-question="RAP-08"]').click();
    const card = page.locator('.focused-card');
    await expect(card).toHaveId('answer-RAP-08');
    await page.locator('#zenMode').click();
    await expect(page.locator('#zenMode')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('aside')).toBeHidden();
    await expect(page.locator('#mobileNav')).toBeHidden();
    await expect(card.locator('[data-related],.connections,.self-check')).toHaveCount(0);
    await expect(card.locator('.question-sources')).toBeVisible();
    await card.locator('#nextQuestion').click();
    await expect(card).not.toHaveId('answer-RAP-08');
    const next = await card.getAttribute('data-answer-id');
    expect(next).toBeTruthy();
    await page.reload();
    await expect(page.locator('#zenMode')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#zenMode').click();
    if (width < 700) await page.locator('#menuToggle').click();
    await expect(page.locator('#sequenceNav h2').first()).toBeVisible();
    const current = page.locator('#sequenceNav [aria-current=page]');
    await expect(current).toHaveAttribute('data-sequence', next);
    await page.locator('#sequenceNav [data-switch-rail]').click();
    await expect(page.locator('#segments .nav-home')).toBeVisible();
    await page.locator('#segments [data-switch-rail]').click();
    await expect(current).toBeVisible();
    if (width < 700) {
      await page.keyboard.press('Escape');
      await expect(page.locator('#mainContent')).not.toHaveAttribute('inert', '');
      await expect(page.locator('#menuToggle')).toBeFocused();
    }
    await fits(page);
  });

  test(locale + ' quick view preserves search until the full question is opened', async ({page}) => {
    await page.setViewportSize({width, height: 780});
    await page.goto('/?lang=' + locale + '#topic=cds');
    await page.locator('#openSearch').click();
    const input = page.locator('#globalSearchInput');
    for (const [query, expected] of [
      ['левый джойн', 'SQL-04'], ['селект с джойном', 'SQL-03'], ['хэшированная таблица', 'ABAP-01'],
      ['емл рид енти', 'RAP-08'], ['емл модифай энтити', 'RAP-08'], ['бинарный поиск', 'ABAP-03'],
      ['архитектор SAP', 'ARCH-01'], ['внутрених таблиц', 'ABAP-01'], ['APIs vs BAPIs', 'RFC-03'],
      ['$count', 'ODATA-04'], ['%is_draft', 'RAP-10'], ['draft', 'RAP-12'],
      ['SELECT', 'SQL-08'], ['$select', 'ODATA-03'], ['%control', 'RAP-22'],
      ['центр затрат', 'CDS-08'], ['IDoc МВЗ', 'INTF-09'], ['массовое чтение', 'LEAD-05'],
      ['AI-assisted development', 'AI-01'], ['SELECT JOIN', 'SQL-03'], ['left join', 'SQL-04'],
      ['ключ таблицы', 'ABAP-02'], ['разница одата с рфс', 'ODATA-13'], ['транзакционный буфер', 'RAP-03'],
    ]) {
      await input.fill(query);
      await expect(page.locator('[data-search-result]').first(), query).toHaveAttribute('data-search-result', expected);
      if (query === '$select') await expect(page.locator('[data-search-result="SQL-08"]')).toHaveCount(0);
    }
    await input.fill('OData RFC');
    const trigger = page.locator('[data-preview="ODATA-13"]');
    await trigger.click();
    const preview = page.locator('#preview-ODATA-13');
    await expect(preview).toBeVisible();
    await expect(preview).toContainText('RFC');
    await expect(page).toHaveURL(/#topic=cds$/);
    await expect(page.locator('#answer-ODATA-13')).toHaveCount(0);
    await input.press('Escape');
    await expect(preview).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.press('Enter');
    await preview.locator('[data-preview-open]').click();
    await expect(page.locator('.focused-card')).toHaveId('answer-ODATA-13');
    await page.locator('#backSearch').click();
    await expect(input).toHaveValue('OData RFC');
    await input.press('Escape');
    await expect(page.locator('#searchDialog')).toBeHidden();
    await fits(page);
  });

  test(locale + ' reference tables and a custom question pair are usable by keyboard', async ({page}) => {
    await page.setViewportSize({width, height: 780});
    await page.goto('/?lang=' + locale + '#q-RAP-08');
    const button = page.locator('.detail-tools [data-compare]');
    const dialog = page.locator('#compareDialog');
    await button.click();
    const choice = dialog.locator('#comparisonChoice');
    await expect(choice).toHaveValue('RAP-08');
    for (const item of reading.comparisons) {
      await choice.selectOption(item.ids[0]);
      const rows = dialog.locator('.comparison tr');
      await expect(rows).toHaveCount(item[locale].length);
      expect(await rows.first().locator('th').allTextContents()).toEqual(item[locale][0]);
      await expect(dialog.locator('[data-compared]')).toHaveCount(item.ids.length);
    }
    await choice.selectOption('ODATA-13');
    await dialog.locator('#customPair').click();
    await dialog.locator('[data-change-pair="1"]').click();
    const field = dialog.locator('#pairField');
    await field.fill('ODATA-13');
    await expect(dialog.locator('[data-pair-id="ODATA-13"]')).toHaveCount(0);
    await field.press('Escape');
    await expect(dialog.locator('[data-change-pair="1"]')).toBeFocused();
    await dialog.locator('[data-change-pair="1"]').click();
    await field.fill('RAP-08');
    await field.press('Enter');
    await expect(dialog.locator('[data-compared="RAP-08"]')).toBeVisible();
    expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await dialog.locator('[data-compared="ODATA-13"]').click();
    await expect(page.locator('.focused-card')).toHaveId('answer-ODATA-13');
    await expect(dialog).toBeHidden();
    await button.click();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await fits(page);
  });
}

test('the mobile drawer closes on resize and can open a comparison without hiding the dialog', async ({page}) => {
  await page.setViewportSize({width: 320, height: 730});
  await page.goto('/?lang=en');
  const menu = page.locator('#menuToggle');
  await menu.click();
  await page.locator('#segments [data-compare]').click();
  await expect(page.locator('#compareDialog')).toBeVisible();
  await page.locator('#closeCompare').click();
  await expect(menu).toBeFocused();
  await menu.click();
  await page.setViewportSize({width: 1280, height: 800});
  await expect(page.locator('body')).not.toHaveClass(/drawer-open/);
  await expect(page.locator('#mainContent')).not.toHaveAttribute('inert', '');
  await expect(page.locator('.app-bar #openSearch')).toBeVisible();
  await fits(page);
  await page.setViewportSize({width: 320, height: 730});
  await fits(page);
  await expect(page.locator('#mobileNav #openSearch')).toBeVisible();
  await expect(page.locator('#mobileNav #menuToggle')).toBeVisible();
  await fits(page);
});

test('practice paths run SQL and EML locally, retain drafts and fit a narrow screen', async ({page}) => {
  await page.setViewportSize({width: 320, height: 800});
  await page.goto('/coding?lang=ru');
  const editor = page.locator('#source');
  await editor.fill('result = 2.');
  await expect(page.locator('[data-code-path="tables"]')).toHaveAttribute('aria-pressed', 'true');
  for (const [key, id] of [['sql', 'DBQ-03'], ['eml', 'EMLX-03']]) {
    await page.locator('[data-code-path="' + key + '"]').click();
    await expect(page.locator('.problem .badge')).toHaveText(id.replace(/03$/, '01'));
    await page.locator('#nextTask').click();
    await expect(page.locator('.problem .badge')).toHaveText(id.replace(/03$/, '02'));
    await page.locator('#nextTask').click();
    await expect(page.locator('.problem .badge')).toHaveText(id);
    await expect(page.locator('.mock-info')).toBeVisible();
    await expect(page.locator('.fixture').first()).toBeVisible();
    await fits(page);
    const solution = await page.evaluate(id => JSON.parse(document.querySelector('#toolData').textContent)
      .tasks.find(q => q.id === id).solution, id);
    await editor.fill(solution);
    await editor.press('Control+Enter');
    await expect(page.locator('#runSummary .good')).toContainText('8 / 8');
    await page.locator('[data-code-path="tables"]').click();
    await expect(editor).toHaveValue('result = 2.');
    await page.locator('[data-code-path="' + key + '"]').click();
    await expect(editor).toHaveValue(solution);
    await fits(page);
  }
  await page.goto('/coding?lang=ru&mode=interview#EMLX-02');
  await expect(page.locator('.mock-info')).toBeVisible();
  await expect(page.locator('[data-code-path],#showSolution,#taskHint,#browseTasks')).toHaveCount(0);
});

test('a direct question opens the entire topic in reading order and respects keyboard ownership', async ({page}) => {
  await page.goto('/?lang=en#q-FIORI-03');
  const links = page.locator('#sequenceNav [data-sequence]');
  await expect(links).toHaveCount(fioriQuestions.length);
  const ids = await links.evaluateAll(items => items.map(el => el.dataset.sequence));
  const index = ids.indexOf('FIORI-03');
  await page.locator('.focused-card h2').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.focused-card')).toHaveId('answer-' + ids[index + 1]);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.focused-card')).toHaveId('answer-FIORI-03');
  await page.locator('#openSearch').click();
  await page.locator('#globalSearchInput').fill('SAP');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.focused-card')).toHaveId('answer-FIORI-03');
  await page.keyboard.press('Escape');
  await page.locator('#questionTopic').click();
  await expect(page.locator('.question-row')).toHaveCount(fioriQuestions.length);
  await expect(page.locator('#q-FIORI-03 .question-row-link')).toBeFocused();
});

test('the last short answer is reachable and retained after leaving a long topic', async ({page}) => {
  await page.goto('/?lang=ru#topic=abap');
  const rows = page.locator('#view .quick-row');
  const last = rows.last();
  const id = await last.getAttribute('id');
  await last.locator('[data-explain]').click();
  await expect(last.locator('.brief-notes')).toBeVisible();
  await last.locator('.row-focus').click();
  await expect(page.locator('.focused-card')).toHaveId('answer-' + id.slice(2));
  await expect(page.locator('#sequenceNav [aria-current=page]')).toBeInViewport();
  await page.locator('#questionTopic').click();
  await expect(last.locator('.question-row-link')).toBeFocused();
  await expect(last.locator('.question-row-link')).toBeInViewport();
  await expect(last.locator('.brief-notes')).toBeVisible();
});

test('task search recognizes techniques in both languages and keeps exact task IDs', async ({page}) => {
  await page.goto('/coding?lang=ru');
  await page.locator('#browseTasks').click();
  const input = page.locator('#taskSearch');
  const results = page.locator('#tasks [data-task]');
  for (const [query, pattern] of [
    ['внутренние таблицы', /^TAB-/], ['internal table', /^TAB-/],
    ['селекты на джоины', /^DBQ-0[345]$/], ['джойн', /^DBQ-0[345]$/],
    ['левый джойн', /^DBQ-0[45]$/], ['JOIN-01', /^JOIN-01$/],
    ['хешированная таблица', /^JOIN-0[36789]$/], ['EML read', /^EMLX-0[123]$/],
    ['емл модифай энтити', /^EMLX-0[3456]$/],
  ]) {
    await input.fill(query);
    await expect(results.first(), query).toHaveAttribute('data-task', pattern);
  }
  await input.press('Enter');
  await expect(page).toHaveURL(/#EMLX-0[3456]$/);
});

for (const locale of ['en','ru']) {
  test(locale + ' header actions use named icons and search keeps mouse and keyboard access', async ({page}) => {
    await page.setViewportSize({width:1536,height:830});
    await page.goto('/?lang=' + locale);
    const trigger = page.locator('#openSearch');
    const hint = page.locator('.shell-head .shell-hint');
    const icons = ['openSearch','zenMode','readingOptions','themeSwitch','prepareJob','accountMenu'];
    for (const name of icons) {
      const button = page.locator('.shell-head #' + name);
      await expect(button).toBeVisible();
      await expect(button).toHaveAccessibleName(/\S/);
      expect((await button.innerText()).trim()).toBe('');
      const box = await button.boundingBox();
      expect(box.width).toBe(42);
      expect(box.height).toBe(42);
      await button.hover();
      await expect(hint).toBeVisible();
      const tip = await hint.boundingBox();
      expect(tip.x).toBeGreaterThanOrEqual(0);
      expect(tip.x + tip.width).toBeLessThanOrEqual(1536);
      if (name==='openSearch') await expect(hint).toContainText(/Ctrl K|⌘ K/);
    }
    await page.keyboard.press('Escape');
    await expect(hint).toBeHidden();
    await trigger.click();
    await expect(page.locator('#globalSearchInput')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#zenMode')).toBeFocused();
    await expect(hint).toBeVisible();
    await page.keyboard.press('Control+k');
    await expect(page.locator('#globalSearchInput')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    if (locale === 'ru') {
      // The physical K key maps to the letter л in the Russian layout.
      await trigger.dispatchEvent('keydown',{code:'KeyK',key:'л',ctrlKey:true});
      await expect(page.locator('#globalSearchInput')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }
    await page.setViewportSize({width:360,height:720});
    await expect(page.locator('#mobileNav #openSearch .search-mobile-label')).toBeVisible();
    await trigger.click();
    await expect(page.locator('#searchDialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
}
