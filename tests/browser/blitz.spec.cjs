const {test,expect}=require('@playwright/test');

const storageKey='abap-studio-rapid-sets-v1';
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
const selected=page=>page.locator('#rapidOptions input:checked').evaluateAll(rows=>rows.map(row=>row.dataset.rapidId));
async function choosePrompt(page,id) {
  await page.locator('#findRapid').fill(id);
  await page.locator('[data-rapid-id="'+id+'"]').check();
}

test('a saved round reopens in order across languages and keeps screen sharing private',async({page})=>{
  const issues=[];
  page.on('pageerror',error=>issues.push(error.message));
  await page.setViewportSize({width:320,height:740});
  await page.goto('/interview?lang=en');
  const prompts=await page.evaluate(()=>JSON.parse(document.getElementById('toolData').textContent).rapid);
  const title='Round "June" & July';
  const ids=['RAP-12','ABAP-01'];
  await page.locator('#vacancy').fill('RAP · private-8127');
  await page.locator('#build').click();
  await page.locator('#pickRapid').click();
  await expect(page.locator('#startSelected')).toBeDisabled();
  await page.locator('#rapidTopic').selectOption('rap');
  await page.locator('#findRapid').fill('черновик');
  await expect(page.locator('[data-rapid-id="RAP-12"]')).toBeVisible();
  await choosePrompt(page,ids[0]);
  await page.locator('#findRapid').fill(ids[1]);
  await expect(page.locator('#rapidOptions .empty')).toBeVisible();
  await page.locator('#rapidTopic').selectOption('abap');
  await choosePrompt(page,ids[1]);
  await choosePrompt(page,'ABAP-02');
  await page.locator('#rapidOnly').click();
  await page.locator('[data-rapid-id="ABAP-02"]').click();
  await expect(page.locator('[data-rapid-id="ABAP-02"]')).toHaveCount(0);
  expect(await selected(page)).toEqual(ids);
  await page.locator('#rapidName').fill('<b>bad</b>');
  await page.locator('#saveRapid').click();
  await expect(page.locator('#rapidStatus')).toHaveClass(/warn/);
  expect(await saved(page)).toBeNull();
  await page.locator('#rapidName').fill(title);
  await page.locator('#saveRapid').click();
  await expect(page.locator('#rapidStatus')).toContainText('saved');
  expect(await saved(page)).toEqual([{name:title,ids}]);
  await page.locator('#saveRapid').click();
  await page.locator('#cancelAction').click();
  await page.locator('#clearRapid').click();
  await page.locator('#rapidTopic').selectOption('rap');
  await choosePrompt(page,'RAP-11');
  await page.locator('#rapidName').fill('Другой блиц');
  await page.locator('#saveRapid').click();
  expect(await saved(page)).toHaveLength(2);
  await page.reload();
  await page.locator('[data-lang=ru]').click();
  await page.locator('#pickRapid').click();
  await page.locator('#savedRapid').selectOption('0');
  expect(await selected(page)).toEqual(ids);
  expect(await page.locator('#picker').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.locator('#rapidTimer').check();
  await page.locator('#startSelected').click();
  await expect(page.locator('#timeLeft')).toBeVisible();
  await expect(page.locator('#sessionTitle')).toHaveText(prompts.find(row=>row.questionId===ids[0]).ru.question);
  await expect(page.locator('#picker')).toBeEmpty();
  await page.locator('#rapidPresent').click();
  await page.locator('#yes').click();
  await expect(page.locator('#sessionTitle')).toHaveText(prompts.find(row=>row.questionId===ids[1]).ru.question);
  await expect(page.locator('#feedback,.breakdown,#rapidName,#savedRapid')).toHaveCount(0);
  await page.locator('#no').click();
  await expect(page.locator('#done')).toHaveText('Вопросы закончились');
  await page.locator('[data-lang=en]').click();
  await expect(page.locator('#done')).toHaveText('Questions complete');
  await expect(page.locator('.breakdown,#feedback')).toHaveCount(0);
  await page.locator('#returnHost').click();
  await expect(page.locator('#done')).toContainText('2 / 2');
  await page.locator('#again').click();
  await expect(page.locator('#sessionTitle')).toHaveText(prompts.find(row=>row.questionId===ids[0]).en.question);
  await page.locator('#backPlan').click();
  await page.locator('#pickRapid').click();
  await page.locator('#savedRapid').selectOption('1');
  await page.locator('#deleteRapid').click();
  await page.locator('#acceptAction').click();
  expect(await saved(page)).toEqual([{name:title,ids}]);
  await page.locator('#savedRapid').selectOption('0');
  await page.locator('#deleteRapid').click();
  await page.locator('#acceptAction').click();
  expect(await saved(page)).toEqual([]);
  await expect(page.locator('#savedTools')).toBeHidden();
  expect(issues).toEqual([]);
});

test('unavailable storage leaves a single selected prompt playable with feedback',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled');}}));
  await page.goto('/interview?lang=en');
  await page.locator('#pickRapid').click();
  await choosePrompt(page,'ABAP-01');
  await page.locator('#rapidName').fill('Practice');
  await page.locator('#saveRapid').click();
  await expect(page.locator('#rapidStatus')).toContainText('Storage unavailable');
  await page.locator('#startSelected').click();
  await expect(page.locator('.session-bar')).toContainText('1 / 1');
  await page.locator('#no').click();
  await expect(page.locator('#feedback')).toContainText('Correct');
  await page.locator('#nextRapid').click();
  await expect(page.locator('#done')).toContainText('1 / 1');
});

test('topic presets work when plan exclusions leave no eligible questions',async({page})=>{
  await page.goto('/interview?lang=en');
  await page.locator('#scope summary').click();
  await page.locator('[data-scope=rap]').check();
  await page.locator('#vacancy').fill('No RAP');
  await page.locator('#build').click();
  await expect(page.locator('#startRapid')).toBeDisabled();
  for (const focus of ['abap','rap','mixed']) {
    await page.locator('[data-rapid-focus='+focus+']').click();
    await page.locator('[data-round="20"]').click();
    await page.locator('#startRapid').click();
    await expect(page.locator('.session-bar')).toContainText('1 / 20');
    const topic=await page.evaluate(()=>{
      const data=JSON.parse(document.getElementById('toolData').textContent);
      const item=data.rapid.find(row=>row.en.question===document.getElementById('sessionTitle').textContent);
      return data.questions.find(row=>row.id===item.questionId).topic;
    });
    expect(focus==='mixed'?['abap','rap']:[focus]).toContain(topic);
    await page.locator('#backPlan').click();
  }
  await page.locator('[data-rapid-focus=plan]').click();
  await expect(page.locator('#startRapid')).toBeDisabled();
});
