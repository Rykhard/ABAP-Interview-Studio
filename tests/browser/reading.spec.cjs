const {test, expect} = require('@playwright/test');

const fits = async page => {
  const size = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(size).toBeLessThanOrEqual(1);
};

test('topic reordering keeps the sidebar position and Back to top follows the document', async ({page})=>{
  await page.setViewportSize({width:1280,height:630});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?lang=ru');
  const top=page.locator('#backToTop');
  const rail=page.locator('body > aside');
  await expect(top).toBeDisabled();
  await rail.evaluate(node=>{node.scrollTop=100;});
  const position=await rail.evaluate(node=>node.scrollTop);
  expect(position).toBeGreaterThan(0);
  await page.locator('#topicOrder').selectOption('count');
  await expect(page.locator('#topicOrder')).toHaveValue('count');
  expect(await rail.evaluate(node=>node.scrollTop)).toBe(position);
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(top).toBeEnabled();
  await expect(top).toHaveAttribute('data-visible','true');
  await top.click();
  await expect(top).toBeDisabled();
  await expect(page.locator('#heading')).toBeFocused();
  expect(await page.evaluate(()=>window.scrollY)).toBe(0);
  expect(await rail.evaluate(node=>node.scrollTop)).toBe(position);
});

test('navigation and paused practice leave the answer unobstructed across breakpoints',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:320,height:760});
  await page.goto('/?lang=ru#topic=abap');
  await page.locator('#trainTab').click();
  await page.locator('#startPractice').click();
  const session = page.locator('.session-card .meta').first();
  await expect(session).toBeVisible();
  const progress = await session.innerText();
  await page.locator('#brandHome').click();
  const resume = page.locator('#resumePractice');
  await expect(resume).toBeVisible();
  await page.locator('.topic-card[data-open=abap]').click();
  await page.locator('#quickReview').click();
  const top = page.locator('#backToTop');
  for (const width of [320,390,700,701,900,1440,390]) {
    await page.setViewportSize({width,height:760});
    const nav = page.locator(width<=700 ? '#mobileNav' : '.shell-head');
    await expect(nav.locator('#backToTop')).toHaveCount(1);
    await page.evaluate(()=>window.scrollTo(0,760));
    await expect(top).toBeEnabled();
    await expect(top).toHaveAccessibleName('Наверх');
    await expect(resume).not.toBeInViewport();
    const bounds = await nav.boundingBox();
    const icon = await top.boundingBox();
    expect(icon.y).toBeGreaterThanOrEqual(bounds.y);
    expect(icon.y + icon.height).toBeLessThanOrEqual(bounds.y + bounds.height + 1);
    const brand = await page.locator('#brandHome').boundingBox();
    if (width>700) {
      expect(icon.x).toBeGreaterThanOrEqual(brand.x + brand.width);
    } else {
      const row = await nav.locator('button').evaluateAll(buttons =>
        buttons.map(button => button.getBoundingClientRect().left));
      expect(row).toHaveLength(5);
      expect(row.every((left,index) => index===0 || left>row[index-1])).toBe(true);
    }
    await top.click();
    await expect(top).toBeDisabled();
    await expect(page.locator('#heading')).toBeFocused();
    await expect(resume).toBeInViewport();
    const action = await resume.boundingBox();
    const title = await page.locator('#heading').boundingBox();
    expect(action.y + action.height).toBeLessThanOrEqual(title.y);
    await fits(page);
  }
  await resume.click();
  await expect(session).toBeVisible();
  expect(await session.innerText()).toBe(progress);
  await expect(resume).toBeHidden();
});

for (const [locale,width] of [['en',1536],['ru',390]]) {
  test(locale + ' can toggle individual ABAP sections repeatedly at a stable pointer location', async ({page}) => {
    await page.setViewportSize({width,height:912});
    await page.goto('/?lang='+locale);
    if (width<900) await page.locator('#menuToggle').click();
    const abap=page.locator('[data-expand-topic="abap"]');
    const toggle=page.locator('[data-expand-topic="extensions"]');
    await abap.click();
    await expect(abap).toHaveAttribute('aria-expanded','true');
    await toggle.evaluate(element=>element.scrollIntoView({block:'center',behavior:'instant'}));
    await expect(toggle).toBeInViewport();
    const original=await toggle.elementHandle();
    const pos=await toggle.boundingBox();
    for(let i=0;i<4;i++){
      await page.mouse.click(pos.x+pos.width/2,pos.y+pos.height/2);
      await expect(toggle).toHaveAttribute('aria-expanded',String(i%2===0));
    }
    await expect(abap).toHaveAttribute('aria-expanded','true');
    expect(await original.evaluate(button=>button.isConnected)).toBe(true);
    await toggle.focus();
    await toggle.press('Enter');
    await expect(toggle).toBeFocused();
    const sections=page.locator('#subtopics-extensions .nav-section');
    await expect(sections).toHaveCount(7);
    await expect(sections.first()).toBeInViewport();
    await sections.filter({hasText:locale==='ru'?'Явные и неявные':'Explicit & implicit'}).click();
    await expect(page.locator('.quick-row')).toHaveCount(6);
    await expect(page.locator('#q-RICEFW-04')).toBeVisible();
    await expect(page.locator('#q-ENH-11')).toBeVisible();
    await fits(page);
  });

  test(locale + ' shows a child of the last topic without scrolling the document', async ({page})=>{
    await page.setViewportSize({width,height:724});
    await page.goto('/?lang='+locale);
    if(width<900)await page.locator('#menuToggle').click();
    const rail=page.locator('body > aside');
    const toggle=rail.locator('[data-expand-topic]').last();
    await rail.evaluate(node=>{node.scrollTop=node.scrollHeight});
    const child=page.locator('#'+await toggle.getAttribute('aria-controls')+' .nav-section').first();
    const before=await page.evaluate(()=>window.scrollY);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded','true');
    await expect(child).toBeInViewport({ratio:.98});
    await expect(toggle).toBeInViewport({ratio:.98});
    expect(await page.evaluate(()=>window.scrollY)).toBe(before);
    await toggle.focus();
    await toggle.press('Space');
    await expect(child).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test(locale + ' explains CDS bindings, opens the matching code and restores the same answer', async ({page})=>{
    await page.setViewportSize({width,height:850});
    await page.goto('/?lang='+locale+'#q-FIORI-06');
    const answer=page.locator('.focused-card .answer-summary');
    const tokens=answer.locator('code.term');
    const detail=page.locator('.focused-card .answer-details');
    await detail.locator('summary').click();
    const original=await answer.elementHandle();
    await expect(tokens).toHaveText(['@Consumption.valueHelpDefinition','additionalBinding','#FILTER']);
    await expect(page.locator('.trap')).toBeVisible();
    await expect(page.locator('.answer-reasoning')).toBeVisible();
    await fits(page);
    await page.locator('button[data-study-view="developer"]').click();
    const code=page.locator('.focused-card .code-window');
    await expect(code).toContainText('additionalBinding');
    await expect(code).toContainText('#FILTER');
    expect((await code.boundingBox()).y).toBeLessThan((await answer.boundingBox()).y);
    await page.locator('button[data-study-view="calm"]').click();
    await expect(code).toHaveCount(0);
    await expect(tokens).toHaveCount(3);
    expect(await original.evaluate(el=>el.isConnected)).toBe(true);
    expect(await detail.evaluate(el=>el.open)).toBe(true);
    const link=page.locator('.focused-card .question-sources > a');
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(24);
    await fits(page);
    await page.locator('#openSearch').click();
    await page.locator('#globalSearchInput').fill('#FILTER');
    await page.locator('[data-preview=FIORI-06]').click();
    await expect(page.locator('.preview-answer:visible code.term').first()).toHaveText('@Consumption.valueHelpDefinition');
  });

  test(locale + ' previous workflow bookmarks preserve the requested section', async ({page})=>{
    await page.goto('/?lang='+locale+'#topic=extensions&section=extensions-workflow');
    await expect(page.locator('#topic')).toHaveValue('extensions');
    await expect(page.locator('#section')).toHaveValue('extensions-workflow');
    await expect(page.locator('#q-RICEFW-09')).toBeVisible();
    await expect(page.locator('#q-ENH-01')).toHaveCount(0);
    await page.goto('/?lang='+locale+'#topic=workflow');
    await expect(page.locator('#q-RICEFW-09')).toBeVisible();
    await expect(page.locator('#section')).toHaveValue('extensions-workflow');
    await page.goto('/?lang='+locale+'#topic=fiori&section=fiori-ui5');
    await expect(page.locator('#topic')).toHaveValue('ui5');
    await expect(page.locator('#q-FIORI-09')).toBeVisible();
    await expect(page.locator('#q-FIORI-01')).toHaveCount(0);
  });
}

async function expectBalancedGutters(page, selector) {
  const box = await page.locator(selector).first().evaluate(element => {
    const nav = document.querySelector('body > aside').getBoundingClientRect();
    const area = element.getBoundingClientRect();
    return { left: area.left - nav.right, right: document.documentElement.clientWidth - area.right };
  });
  expect(Math.abs(box.left - box.right), selector).toBeLessThanOrEqual(1);
  expect(box.left, selector).toBeGreaterThanOrEqual(20);
  return box.left;
}

test('topic content and overview share balanced gutters beside the navigation',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [1280,1536,1920,2560]){
    await page.setViewportSize({width,height:945});
    await page.goto('/?lang=en');
    const left=await expectBalancedGutters(page,'.subject-index');
    await page.goto('/?lang=en#topic=sql&section=sql-queries');
    for (const selector of ['#mainContent > header', '#view', '.quick-row']) {
      const current = await expectBalancedGutters(page,selector);
      expect(Math.abs(left-current)).toBeLessThanOrEqual(1);
    }
    if (width <= 1536) expect(left).toBeLessThanOrEqual(60);
    await expect(page.locator('.question-group > .section-heading:visible')).toHaveCount(0);
    await expect(page.locator('#q-SQL-05 .row-summary code.term')).toContainText(['NULL','IS NULL']);
    const menu=page.locator('[data-expand-topic="extensions"]');
    await menu.click();
    const active=await page.locator('#segments').evaluate(nav=>nav.getAnimations({subtree:true}).length);
    expect(active).toBe(0);
    await fits(page);
  }
});

for (const locale of ['en','ru']) {
  test(locale + ' saved questions stay aligned and level badges fit their text', async ({page}) => {
    await page.setViewportSize({width:1536,height:840});
    await page.goto('/?lang=' + locale);
    const start = await expectBalancedGutters(page,'.subject-index');
    await page.locator('#savedQuestionsNav').click();
    await expect(page.locator('#view .empty')).toBeVisible();
    const emptyGutter = await expectBalancedGutters(page,'#view .empty');
    expect(emptyGutter).toBeCloseTo(start,0);
    await expect(page.locator('.answer-toolbar')).toBeHidden();
    await expect(page.locator('#learnFilters')).toBeHidden();
    await page.locator('#browseSavedTopics').click();
    await expect(page.locator('.subject-index')).toBeVisible();
    await page.goto('/?lang=' + locale + '#topic=abap');
    await page.locator('#expandAll').click();
    await expectBalancedGutters(page,'.learning-path');
    const card = page.locator('#q-ABAP-04');
    await expect(card.locator('.meta')).toBeVisible();
    await expectBalancedGutters(page,'#q-ABAP-04');
    const check = () => card.locator('.meta').evaluate(row => {
      const badge = row.querySelector('.learning-badge');
      const level = badge.getBoundingClientRect();
      const id = row.querySelector('.question-id').getBoundingClientRect();
      const save = row.querySelector('[data-save-question]').getBoundingClientRect();
      const center = box => box.y + box.height / 2;
      return {
        aligned: Math.max(Math.abs(center(level)-center(id)),Math.abs(center(level)-center(save))) <= 1,
        fits: level.height <= parseFloat(getComputedStyle(badge).lineHeight) + 7,
        gap: level.x - id.right,
        button: save.height,
        inset: row.getBoundingClientRect().right - save.right
      };
    });
    const details = await check();
    expect(details).toMatchObject({aligned:true,fits:true});
    expect(details.gap).toBeGreaterThanOrEqual(6);
    expect(details.button).toBeGreaterThanOrEqual(44);
    expect(Math.abs(details.inset)).toBeLessThanOrEqual(1);
    const bookmark = card.locator('[data-save-question]');
    const label = locale === 'ru' ? 'Закладка' : 'Bookmark';
    const name = label + ' ABAP-04';
    await expect(bookmark).toHaveAccessibleName(name);
    await expect(bookmark).toHaveText(label);
    await expect(bookmark).toHaveAttribute('aria-pressed','false');
    // A transform briefly scales the icon button. Its layout must stay constant.
    const layoutWidth = () => bookmark.evaluate(button => getComputedStyle(button).width);
    const width = await layoutWidth();
    await bookmark.press('Space');
    await expect(bookmark).toHaveAccessibleName(name);
    await expect(bookmark).toHaveText(label);
    await expect(bookmark).toHaveAttribute('aria-pressed','true');
    await expect(bookmark).toHaveAttribute('title', locale === 'ru' ? 'Убрать из избранного' : 'Remove from saved questions');
    await expect(bookmark).toBeFocused();
    expect(await layoutWidth()).toBe(width);
    await page.locator('#savedQuestionsNav').click();
    await expect(bookmark).toHaveAttribute('aria-pressed','true');
    await expect(bookmark).toHaveAccessibleName(name);
    await expectBalancedGutters(page,'#q-ABAP-04');
    await expect(page.locator('.answer-toolbar')).toBeVisible();
    await expect(page.locator('#learnFilters')).toBeVisible();
    expect(await check()).toMatchObject({aligned:true,fits:true});
    await page.locator('#collapseAll').click();
    await expectBalancedGutters(page,'.question-row');
    await page.locator('#quickReview').click();
    await expectBalancedGutters(page,'.quick-row');
    await page.locator('#zenMode').click();
    await expect(page.locator('body > aside')).toBeHidden();
    await expectBalancedGutters(page,'#view');
    await bookmark.press('Enter');
    await expect(page.locator('#browseSavedTopics')).toBeFocused();
    await fits(page);
  });
}

test('removing a saved item keeps the expanded list and keyboard focus on the next question',async ({page})=>{
  await page.setViewportSize({width:900,height:880});
  await page.goto('/?lang=en#topic=abap');
  await page.locator('#collapseAll').click();
  const ids = await page.locator('#view [data-save-question]').evaluateAll(buttons =>
    buttons.slice(0,23).map(button => button.dataset.saveQuestion));
  expect(ids).toHaveLength(23);
  await page.evaluate(rows => localStorage.setItem('abap-studio-bookmarks-v1',JSON.stringify(rows)),ids);
  await page.reload();
  await page.locator('#menuToggle').click();
  await page.locator('#savedQuestionsNav').click();
  await page.locator('#expandAll').click();
  await page.locator('#moreAnswers').click();
  const saved = page.locator('#view [data-save-question]');
  await expect(saved).toHaveCount(23);
  const order = await saved.evaluateAll(buttons => buttons.map(button => button.dataset.saveQuestion));
  await saved.nth(21).press('Space');
  await expect(saved).toHaveCount(22);
  await expect(page.locator('#q-'+order[22]+' > h3')).toBeFocused();
  await saved.last().press('Enter');
  await expect(saved).toHaveCount(21);
  await expect(page.locator('#q-'+order[20]+' > h3')).toBeFocused();
  await page.locator('#quickReview').click();
  await saved.first().press('Enter');
  await expect(page.locator('#q-'+order[1]+' .question-row-link')).toBeFocused();
  await fits(page);
});

test('code, explanations, steps and diagrams retain their own space after rapid view changes',async ({page})=>{
  await page.setViewportSize({width:1400,height:850});
  await page.goto('/?lang=ru#q-RAP-08');
  const card=page.locator('.focused-card');
  const summary=card.locator('.answer-summary');
  const detail=card.locator('.answer-details');
  await detail.locator('summary').click();
  const text=await summary.innerText();
  for(const format of ['developer','calm','developer','calm']){
    const choice=card.locator('button[data-study-view="'+format+'"]');
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed','true');
    expect(await summary.innerText()).toBe(text);
    expect(await detail.evaluate(el=>el.open)).toBe(true);
    await expect(card.locator('.visual-panel')).toHaveCount(1);
  }
  const svg=card.locator('.selectable-diagram');
  await expect(svg).toBeVisible();
  expect((await svg.boundingBox()).width).toBeGreaterThan(620);
  await expect(card.locator('.study-motion-indicator')).toHaveCount(0);
  await fits(page);
});

for (const [locale,action] of [['ru','Enter'],['en','ArrowDown']]) {
  test(locale + ' keeps the latest query and keyboard action during initial search indexing',async ({page})=>{
    // Start the first keystroke before the browser offers idle time, on every engine.
    await page.addInitScript(()=>{window.requestIdleCallback=()=>1;});
    await page.goto('/?lang='+locale);
    const box=page.locator('#globalSearchInput');
    const flow=await box.evaluate((input,action)=>{
      // Simulate input in the same event loop turn as opening the dialog.
      document.querySelector('#openSearch').click();
      const results=document.querySelector('#globalResults');
      const type=text=>{
        input.value=text;
        input.dispatchEvent(new Event('input',{bubbles:true}));
        return results.getAttribute('aria-busy');
      };
      const began=type('user exit');
      type('RAP-05');
      const exact=results.querySelector('[data-search-result]')?.dataset.searchResult;
      type('odata rfc');
      type('');
      const cleared=results.childElementCount>0&&!results.hasAttribute('aria-busy')&&
        !results.querySelector('[data-search-result]');
      const resumed=type('BAdI');
      type('@Consumption.valueHelpDefinition');
      if(action==='Enter')input.form.requestSubmit();
      else input.dispatchEvent(new KeyboardEvent('keydown',{key:action,bubbles:true,cancelable:true}));
      return {began,exact,cleared,resumed};
    },action);
    expect(flow).toEqual({began:'true',exact:'RAP-05',cleared:true,resumed:'true'});
    if(action==='ArrowDown'){
      const hit=page.locator('[data-search-result="FIORI-06"]');
      await expect(hit).toBeFocused();
      await hit.press('Enter');
    }
    await expect(page).toHaveURL(/#q-FIORI-06$/);
    await expect(page.locator('#globalResults')).not.toHaveAttribute('aria-busy','true');
    await expect(page.locator('.focused-card .answer-summary')).toContainText('additionalBinding');
    await page.locator('#backSearch').click();
    await expect(box).toHaveValue('@Consumption.valueHelpDefinition');
  });
}

test('a direct term opens immediately and an expanded answer survives the full search',async ({page})=>{
  await page.addInitScript(()=>{window.requestIdleCallback=()=>1;});
  await page.setViewportSize({width:390,height:900});
  await page.goto('/?lang=ru');
  const firstPaint=await page.locator('#globalSearchInput').evaluate(input=>{
    document.querySelector('#openSearch').click();
    const results=document.querySelector('#globalResults');
    const type=value=>{
      input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      return results.querySelector('[data-search-result]')?.dataset.searchResult || '';
    };
    const first=type('@Consumption.valueHelpDefinition');
    const none=type('unknownstudyterm');
    const latest=type('save sequence');
    const pending=results.getAttribute('aria-busy');
    const quick=results.querySelector('[data-preview]');
    quick?.focus();
    quick?.click();
    return {first,none,latest,pending};
  });
  expect(firstPaint).toEqual({first:'FIORI-06',none:'',latest:'RAP-05',pending:'true'});
  await expect(page.locator('#globalResults')).not.toHaveAttribute('aria-busy','true');
  await expect(page.locator('[data-search-result="RAP-05"]')).toHaveCount(1);
  await expect(page.locator('#globalResults [data-preview][aria-expanded=true]')).toBeFocused();
  await expect(page.locator('#globalResults [data-search-result]').nth(1)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#searchDialog')).toBeVisible();
  await page.locator('[data-search-result="RAP-05"]').click();
  await expect(page).toHaveURL(/#q-RAP-05$/);
});

test('a fast search reopen preserves the next query when the queued close event arrives',async ({page})=>{
  await page.addInitScript(()=>{window.requestIdleCallback=()=>1;});
  await page.goto('/?lang=en');
  await page.locator('#openSearch').evaluate(button=>{
    const input=document.querySelector('#globalSearchInput');
    const type=text=>{
      input.value=text;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    };
    button.click();
    type('ABAP');
    input.form.requestSubmit();
    document.querySelector('#closeSearch').click();
    button.click();
    type('odata rfc');
  });
  const result=page.locator('[data-search-result]').first();
  await expect(result).toHaveAttribute('data-search-result','ODATA-13');
  await expect(page.locator('#globalSearchInput')).toBeFocused();
  await expect(page.locator('#globalResults')).not.toHaveAttribute('aria-busy','true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#openSearch')).toBeFocused();
});

test('a visible search completes even if timers and idle callbacks are deferred',async ({page})=>{
  await page.addInitScript(()=>{
    window.requestIdleCallback=()=>1;
    const nativeTimer=window.setTimeout.bind(window);
    window.deferredTurns=0;
    window.setTimeout=(callback,delay,...args)=>{
      if(delay===0 && document.querySelector('#globalResults[aria-busy="true"]')){
        window.deferredTurns++;
        return nativeTimer(callback,30000,...args);
      }
      return nativeTimer(callback,delay,...args);
    };
  });
  await page.goto('/?lang=en');
  const busy=await page.locator('#openSearch').evaluate(button=>{
    button.click();
    const input=document.querySelector('#globalSearchInput');
    input.value='save sequence';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    return document.querySelector('#globalResults').getAttribute('aria-busy');
  });
  expect(busy).toBe('true');
  await expect(page.locator('[data-search-result]').first()).toHaveAttribute('data-search-result','RAP-05');
  await expect(page.locator('#globalResults')).not.toHaveAttribute('aria-busy','true');
  expect(await page.evaluate(()=>window.deferredTurns)).toBeGreaterThan(1);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#q-RAP-05$/);
});
