const {test,expect} = require('@playwright/test');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

const curriculum=require('../../content/curriculum.json');
const taskData=JSON.parse(fs.readFileSync('public/coding.html','utf8')
  .match(/<script id="toolData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const byId=new Map(taskData.tasks.map(item=>[item.id,item]));
const storage = page=>page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]));
function observe(page) {
  const issues=[];
  page.on('pageerror',err=>issues.push(err.message));
  page.on('console',message=>{if (message.type()==='error') issues.push(message.text());});
  page.on('request',request=>{
    const url=new URL(request.url());
    if (request.method()!=='GET'||url.pathname.startsWith('/api/')||
        (url.protocol==='http:'&&url.hostname!=='127.0.0.1') || url.protocol==='https:') {
      issues.push(request.method()+' '+url.pathname);
    }
  });
  return issues;
}
async function fits(page) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
}
async function choose(page,term) {
  await page.locator('#findItem').fill(term);
  await page.locator('#findItem').press('Enter');
  await expect(page.locator('#picker')).not.toBeVisible();
}

test('library navigation, language, contrast and focused coding tasks', async({page})=>{
  const issues=observe(page);
  await page.goto('/?lang=ru');
  await expect(page.locator('.nav-tool')).toHaveCount(2);
  await page.locator('a.nav-tool').first().click();
  await expect(page).toHaveURL(/\/coding\?lang=ru$/);
  await expect(page.locator('html')).toHaveAttribute('lang','ru');
  await page.locator('#toolTheme').click();
  const scheme=await page.locator('html').getAttribute('data-theme');
  await page.locator('[data-lang=en]').click();
  await expect(page.locator('#taskHint')).toBeVisible();
  await expect(page.locator('.problem .related')).toHaveCount(0);
  await expect(page.locator('.problem')).not.toContainText('Related questions');
  const data = await page.locator('#toolData').evaluate(node => JSON.parse(node.textContent));
  expect(data.topics).toBeUndefined();
  expect(data.tasks.some(task => Object.hasOwn(task, 'related'))).toBe(false);
  await page.locator('nav a[href^=interview]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',scheme);
  await expect(page.locator('#startInterview')).toBeVisible();
  await page.locator('nav a').first().click();
  await expect(page.locator('.topic-card')).toHaveCount(curriculum.paths.length);
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  expect(issues).toEqual([]);
});

for (const [locale,width] of [['ru',320],['en',1440]]) {
  test(locale+' live coding at '+width+'px compares results, keeps drafts and protects references', async({page})=>{
    const issues=observe(page);
    await page.setViewportSize({width,height:820});
    const response=await page.goto('/coding?lang='+locale);
    const policy=response.headers()['content-security-policy'];
    expect(policy).toContain("worker-src 'self'");
    expect(policy).not.toContain('unsafe-eval');
    const source=page.locator('#source');
    const status=page.locator('#runSummary');
    await expect(source).toBeVisible();
    await expect(page.locator('#solution')).toBeHidden();
    await page.locator('#syntax').click();
    await expect(page.locator('#help')).toContainText('REDUCE');
    await page.keyboard.press('Escape');
    await fits(page);
    await source.fill('result = 2.');
    const check=page.waitForEvent('worker');
    await source.press('Control+Enter');
    // Firefox reports the worker's relative URL. Resolve it and check the complete same-origin asset.
    const workerUrl=new URL((await check).url(),page.url());
    expect(workerUrl.href).toBe(new URL('/assets/abap-simulator.js',page.url()).href);
    await expect(status.locator('.warn')).toBeVisible();
    await expect(page.locator('[data-case][aria-pressed=true]')).toHaveClass('warn');
    await page.locator('[data-case="0"]').click();
    await expect(page.locator('#caseView')).toContainText('wanted');
    const draft='" synthetic-917 <strong>text</strong>\n'+byId.get('TAB-01').solution;
    await source.fill(draft);
    await page.locator('.topbar nav [aria-current=page]').click();
    await expect(source).toHaveValue(draft);
    await expect(page.locator('#paintBody strong')).toHaveCount(0);
    await source.press('Control+Enter');
    await expect(status.locator('.good')).toContainText('7 / 7');
    await expect(page.locator('#testReport .probe')).toBeVisible();
    await page.locator('#showSolution').click();
    await expect(source).toHaveValue(draft);
    await expect(page.locator('#solution code')).toHaveText(byId.get('TAB-01').solution);
    await page.locator('#solution .reference').focus();
    await expect(page.locator('#solution .reference')).toBeFocused();
    await page.locator('#checkExample').click();
    await expect(page.locator('#referenceStatus')).toContainText('7 / 7');
    await page.locator('#browseTasks').click();
    await page.locator('#taskGroup').selectOption('joins');
    await page.locator('#taskSearch').fill('JOIN11');
    await expect(page.locator('[data-task]')).toHaveCount(1);
    await page.locator('#taskSearch').press('Enter');
    await expect(page.locator('.meta .badge')).toHaveText('JOIN-11');
    await expect(page.locator('#solution')).toBeHidden();
    await expect(source).toHaveValue('');
    await fits(page);
    await page.goBack();
    await expect(source).toHaveValue(draft);
    await page.locator('#resetCode').click();await page.locator('#cancelAction').click();
    await expect(source).toHaveValue(draft);
    await page.locator('#resetCode').click();await page.locator('#acceptAction').click();
    await expect(source).toHaveValue('');
    await page.locator('#expandCode').click();
    await expect(page.locator('#siteHeader')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.locator('#siteHeader')).toBeVisible();
    const cache=await storage(page);
    expect(cache).not.toContain('synthetic-917');
    expect(cache).toContain('TAB-01');
    await page.reload();
    await expect(source).toHaveValue('');
    await page.locator('#browseTasks').click();
    await page.locator('#todo').check();
    await expect(page.locator('[data-task]')).toHaveCount(taskData.tasks.length-1);
    expect(issues).toEqual([]);
  });
}

test('worker errors point to the source, stop infinite loops and recover on edit',async({page})=>{
  const issues=observe(page);
  await page.goto('/coding?lang=ru#AGG-01');
  const source=page.locator('#source');
  await source.fill('" test\nresult = 1');
  await source.press('Control+Enter');
  await expect(page.locator('#runSummary')).toContainText('точкой');
  await page.locator('#runSummary [data-line="2"]').click();
  expect(await source.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd))).toEqual('result = 1');
  await source.fill('DO. ENDDO.');
  await source.press('Control+Enter');
  await expect(page.locator('#caseView')).toContainText('Выполнение остановлено');
  await source.fill('LOOP AT lt_postings INTO DATA(n).\n  result += n.\nENDLOOP.');
  await source.press('Control+Enter');
  await expect(page.locator('#runSummary .good')).toBeVisible();
  await page.locator('[data-lang=en]').click();
  await expect(page.locator('#runSummary')).toContainText('Passed');
  await source.fill('result = 1.');
  await expect(page.locator('[data-case]')).toHaveCount(0);
  expect(issues).toEqual([]);
});

test('the published interpreter serves all reference solutions in one isolated worker',async({page})=>{
  const issues=observe(page);
  await page.goto('/coding?lang=en');
  const report=await page.evaluate(async()=>{
    const tasks=JSON.parse(document.querySelector('#toolData').textContent).tasks;
    const worker=new Worker('assets/abap-simulator.js');
    const failed=[];
    let tried=0;
    try {
      for (const task of tasks) {
        const run=await new Promise((resolve,reject)=>{
          worker.onmessage=event=>resolve(event.data);
          worker.onerror=event=>reject(new Error(event.message));
          worker.postMessage({task,source:task.solution});
        });
        if (run.passed!==task.cases.length) failed.push(task.id);
        tried+=run.total;
      }
    } finally {worker.terminate();}
    return {failed,tried};
  });
  expect(report.failed).toEqual([]);
  expect(report.tried).toBe(taskData.tasks.reduce((n,x)=>n+x.cases.length,0));
  expect(issues).toEqual([]);
});

test('tool dialogs return focus to their trigger after pointer activation and Escape', async ({page}) => {
  for (const [tool, ids] of [['coding', ['browseTasks', 'syntax']], ['interview', ['guide', 'addQuestion', '[data-replace="0"]']]]) {
    await page.goto('/'+tool+'?lang=en');
    for (const id of ids) {
      const trigger = page.locator(id.startsWith('[') ? id : '#'+id);
      await expect(trigger).toBeVisible();
      // A click can open a dialog without the browser first focusing its button.
      await trigger.dispatchEvent('click');
      await expect(page.locator('dialog[open]')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }
  }
  await page.locator('#startInterview').click();
  await page.locator('#present').click();
  await page.locator('#backPlan').dispatchEvent('click');
  await expect(page.locator('#confirm')).toBeVisible();
  await page.locator('#cancelAction').click();
  await expect(page.locator('#backPlan')).toBeFocused();
});

for (const [locale,width] of [['ru',360],['en',1366]]) {
  test(locale+' editable shortlists, private notes and candidate presentation at '+width+'px',async({page,context,browserName})=>{
    const issues=observe(page);
    if (browserName==='chromium') {
      await context.grantPermissions(['clipboard-write','clipboard-read']);
    } else {
      // Exercise manual copying on engines without Playwright clipboard permissions.
      await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
    }
    await page.setViewportSize({width,height:800});
    await page.goto('/interview?lang='+locale);
    const list=page.locator('.plan-list li');
    await expect(list).toHaveCount(8);
    await page.locator('#profile').selectOption('cloud');
    await page.locator('[data-role=architect]').click();
    await page.locator('[data-size="5"]').click();
    await page.locator('#vacancy').fill('SAP RAP, CDS, OData, EML. No RFC. Synthetic req-974.');
    await expect(page.locator('#startInterview')).toBeDisabled();
    await page.locator('#scope summary').click();
    await page.locator('[data-scope=rap]').check();
    await page.locator('[data-scope=architect]').check();
    await page.locator('#build').click();
    await expect(list).toHaveCount(5);
    expect(await page.locator('.plan-list .meta').filter({hasText:'ARCH-'}).count()).toBeGreaterThanOrEqual(2);
    const before=await list.first().locator('.meta').innerText();
    await page.locator('[data-down="0"]').click();
    expect(await list.nth(1).locator('.meta').innerText()).toEqual(before);
    await page.locator('[data-replace="2"]').click();
    await choose(page,'FIORI-10');
    await expect(list.nth(2)).toContainText('FIORI-10');
    await page.locator('#addQuestion').click();
    await choose(page,'odata13');
    await expect(list).toHaveCount(6);
    await expect(list.last()).toContainText('ODATA-13');
    await page.locator('[data-remove="4"]').click();
    await expect(list).toHaveCount(5);
    await fits(page);
    const labels=await list.locator('.line-text p').allTextContents();
    await page.locator('#copyPlan').click();
    let copied;
    if (browserName==='chromium') {
      copied=await page.evaluate(()=>navigator.clipboard.readText());
    } else {
      const field=page.locator('#copyText');
      await expect(field).toBeFocused();
      copied=await field.inputValue();
      await page.keyboard.press('Escape');
      await expect(page.locator('#copyPlan')).toBeFocused();
    }
    expect(copied.replaceAll('\r','')).toEqual(labels.map((label,i)=>(i+1)+'. '+label).join('\n\n'));
    await page.locator('#startInterview').click();
    await expect(page.locator('#answer')).toBeHidden();
    await page.locator('#toggleAnswer').click();
    await expect(page.locator('#answer')).toBeVisible();
    await page.locator('#toggleProbe').click();
    await expect(page.locator('#probe li').first()).toBeVisible();
    await page.locator('#revisit').check();
    await page.locator('#openNotes').click();
    await page.locator('#draftNote').fill('private-742 <em>note</em>');
    await page.locator('.topbar nav [aria-current=page]').click();
    await expect(page.locator('#draftNote')).toHaveValue(/private-742/);
    await page.locator('#present').click();
    await page.locator('#backPlan').click();
    await expect(page.locator('#cancelAction')).toBeFocused();
    await expect(page.locator('#vacancy, #draftNote, #revisit')).toHaveCount(0);
    await page.locator('#cancelAction').click();
    await expect(page.locator('#answer, #draftNote, #probe')).toHaveCount(0);
    await page.locator('#next').click();
    await page.locator('#prev').click();
    await expect(page.locator('#toggleAnswer')).toHaveCount(0);
    await page.locator('#present').click();
    await expect(page.locator('#revisit')).toBeChecked();
    await page.locator('#openNotes').click();
    await expect(page.locator('#draftNote')).toHaveValue('private-742 <em>note</em>');
    await page.locator('[data-lang='+(locale==='ru'?'en':'ru')+']').click();
    await expect(page.locator('#draftNote')).toHaveValue(/private-742/);
    await fits(page);
    for(let i=0;i<5;i++) await page.locator('#next').click();
    await expect(page.locator('.review-list')).toContainText('private-742 <em>note</em>');
    await expect(page.locator('.review-list em')).toHaveCount(0);
    await page.locator('#backPlan').click();
    await page.locator('#build').click();
    await expect(page.locator('#confirm')).toBeVisible();
    await page.locator('#cancelAction').click();
    await expect(list).toHaveCount(5);
    expect(await storage(page)).not.toMatch(/req-974|private-742/);
    await page.reload();
    await expect(page.locator('#vacancy')).toHaveValue('');
    expect(issues).toEqual([]);
  });
}

test('interview coding links hide the picker, progress, hints, solutions and study links',async({page})=>{
  const issues=observe(page);
  await page.goto('/interview?lang=ru');
  await page.locator('#replaceTask').click();
  await choose(page,'TAB-01');
  const [lab]=await Promise.all([page.context().waitForEvent('page'),page.locator('#liveTask').click()]);
  const labIssues=observe(lab);
  await expect(lab).toHaveURL(/\/coding\?lang=ru&mode=interview#TAB-01/);
  const studyOnly=lab.locator('#taskHint,#showSolution,#browseTasks,.related,#nextTask,#previousTask,#progressCount');
  await expect(studyOnly).toHaveCount(0);
  await lab.locator('#source').fill(byId.get('TAB-01').solution);
  await lab.locator('.topbar nav [aria-current=page]').click();
  await expect(lab).toHaveURL(/mode=interview#TAB-01/);
  await expect(studyOnly).toHaveCount(0);
  await expect(lab.locator('#source')).toHaveValue(byId.get('TAB-01').solution);
  await lab.locator('#checkCode').click();
  await expect(lab.locator('#runSummary .good')).toContainText('7 / 7');
  await lab.locator('[data-lang=en]').click();
  await expect(studyOnly).toHaveCount(0);
  expect(await storage(lab)).not.toContain('code-progress');
  expect(labIssues).toEqual([]);
  await lab.close();
  expect(issues).toEqual([]);
});

test('a pending profile cannot launch the last coding task or discard notes',async({page})=>{
  const issues=observe(page);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/interview?lang=en');
  const oldTask=await page.locator('#liveTask').getAttribute('href');
  await page.locator('#build').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-round]').first()).toBeFocused();
  await page.locator('[data-role=junior]').click();
  await expect(page.locator('#liveTask, #replaceTask')).toHaveCount(0);
  await page.locator('#jumpCoding').click();
  await expect(page.locator('#updateTask')).toBeFocused();
  await page.locator('[data-role=senior]').click();
  await expect(page.locator('#liveTask')).toHaveAttribute('href',oldTask);
  await page.locator('#startInterview').click();
  await page.locator('#revisit').check();
  await page.locator('#present').click();
  await page.locator('#backPlan').click();
  await page.locator('#acceptAction').click();
  await page.locator('[data-role=junior]').click();
  await page.locator('#updateTask').click();
  await page.locator('#cancelAction').click();
  await expect(page.locator('#liveTask')).toHaveCount(0);
  await expect(page.locator('.plan-list .meta').first()).toContainText('Revisit');
  await page.locator('#updateTask').click();
  await page.locator('#acceptAction').click();
  await expect(page.locator('#liveTask')).toBeFocused();
  await expect(page.locator('#currentRole')).toHaveText('Junior');
  const selected=(await page.locator('#liveTask').getAttribute('href')).split('#')[1];
  expect(byId.get(selected).level).toBe('core');
  await fits(page);
  expect(issues).toEqual([]);
});

test('quick round tracks only explicit answers and shows individual explanations',async({page})=>{
  const issues=observe(page);
  await page.setViewportSize({width:320,height:760});
  await page.goto('/interview?lang=en');
  const rapid=await page.evaluate(()=>JSON.parse(document.querySelector('#toolData').textContent).rapid);
  await page.locator('[data-round="10"]').click();
  await page.locator('#startRapid').click();
  const ids=new Set();
  for(let i=0;i<10;i++) {
    await expect(page.locator('#feedback')).toHaveCount(0);
    const text=await page.locator('#sessionTitle').textContent();
    const item=rapid.find(row=>row.en.question===text);
    expect(item).toBeTruthy();
    ids.add(item.questionId);
    await page.locator((i===0?!item.correct:item.correct)?'#yes':'#no').click();
    await expect(page.locator('#feedback')).toContainText(item.en.why);
    await expect(page.locator('#feedback')).toContainText(item.en.probe);
    await expect(page.locator('#feedback a')).toHaveAttribute('href',new RegExp('#q-'+item.questionId+'$'));
    await fits(page);
    await page.locator('#nextRapid').click();
  }
  expect(ids.size).toEqual(10);
  await expect(page.locator('#done')).toContainText('9 / 10');
  await expect(page.locator('.breakdown summary.warn')).toHaveCount(1);
  await expect(page.locator('.breakdown details')).toHaveCount(10);
  await page.locator('#again').click();
  await expect(page.locator('#yes')).toBeVisible();
  expect(issues).toEqual([]);
});

test('timer is optional, pausable, and has no scoring side effects',async({page})=>{
  const issues=observe(page);
  await page.clock.install();
  await page.goto('/interview?lang=ru');
  await page.locator('[data-round="20"]').click();
  await page.locator('#timed').check();
  await page.locator('#startRapid').click();
  await page.locator('#pauseTimer').click();
  const frozen=await page.locator('#timeLeft').innerText();
  await page.clock.fastForward(25000);
  expect(await page.locator('#timeLeft').innerText()).toBe(frozen);
  await page.locator('#pauseTimer').click();
  await page.clock.fastForward(25000);
  await expect(page.locator('#timeLeft')).toHaveText('Спросите почему');
  await expect(page.locator('#no')).toBeEnabled();
  await expect(page.locator('.session-bar')).toContainText('1 / 20');
  await page.locator('#no').click();
  await page.locator('#nextRapid').click();
  await page.locator('#backPlan').click();
  await page.locator('#acceptAction').click();
  await expect(page.locator('.plan')).toBeVisible();
  expect(issues).toEqual([]);
});

for (const folder of ['public','dist']) {
  test(folder+' tool pages work offline with storage and workers disabled',async({page,context})=>{
    await context.setOffline(true);
    const issues=observe(page);
    await page.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled');}});
      Object.defineProperty(window,'Worker',{value:undefined});
    });
    await page.goto(pathToFileURL(path.resolve(folder,'coding.html')).href+'?lang=ru#AGG-01');
    await page.locator('#source').fill(byId.get('AGG-01').solution);
    await page.locator('#checkCode').click();
    await expect(page.locator('#runSummary .good')).toBeVisible();
    await expect(page.locator('#progressNote')).toBeVisible();
    await page.locator('nav a[href^=interview]').click();
    await expect(page.locator('#vacancy')).toBeVisible();
    await page.locator('[data-role=junior]').click();
    await page.locator('#build').click();
    await expect(page.locator('#currentRole')).toHaveText('Junior');
    await page.locator('nav a').first().click();
    await expect(page.locator('.topic-card')).toHaveCount(curriculum.paths.length);
    await expect(page.locator('html')).toHaveAttribute('lang','ru');
    expect(issues).toEqual([]);
  });
}
