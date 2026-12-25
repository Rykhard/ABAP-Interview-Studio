const {test, expect} = require('@playwright/test');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const start = Date.UTC(2026, 0, 1);
const advance = (page, minutes) => page.clock.setFixedTime(new Date(start + minutes * 60000));
const resume = page => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const update = page => page.locator('#libraryUpdate');
const revision = '1234567890abcdef';

async function open(page, url) {
  await advance(page, 0);
  const response = await page.goto(url);
  await expect(page.locator('#accountMenu')).toBeVisible();
  const value = await page.locator('html').getAttribute('data-library-revision');
  expect(value).toMatch(/^[a-f0-9]{16}$/);
  expect(response.headers()['x-studio-revision']).toBe(value);
  return value;
}

test('a returning tab checks only static headers without credentials and ignores failed or unchanged releases', async ({page,context}) => {
  const calls = [];
  page.on('request', request => { if (request.method() === 'HEAD') calls.push(request); });
  const current = await open(page, '/?lang=en#topic=clean-core');
  await context.addCookies([{name:'fixture', value:'present', url:page.url().split('#')[0]}]);
  await advance(page,9);
  await resume(page);
  await page.locator('#savedQuestionsNav').click();
  await expect(page.locator('#view .empty')).toBeVisible();
  expect(calls).toHaveLength(0);
  const responses = [current, null, 'invalid', 'failed', revision];
  await page.route('**/', async route => {
    if (route.request().method() !== 'HEAD') return route.continue();
    const value = responses.shift();
    if (value === 'failed') return route.abort();
    return route.fulfill({status:200, headers:value ? {'X-Studio-Revision':value} : {}});
  });
  for (let i=1;i<=5;i++) {
    await advance(page, i*10);
    await resume(page);
    await resume(page);
    await expect.poll(() => calls.length).toBe(i);
    if (i<5) await expect(update(page)).toHaveCount(0);
  }
  await expect(update(page)).toHaveAccessibleName('Load the new version');
  for (const request of calls) {
    expect(new URL(request.url()).pathname + new URL(request.url()).search).toBe('/');
    const headers = await request.allHeaders();
    expect(headers.cookie).toBeUndefined();
    expect(headers.referer).toBeUndefined();
    expect(request.postData()).toBeNull();
  }
  await expect(page).toHaveURL(/#view=saved$/);
  await expect(page.locator('#view .empty')).toBeVisible();
  await update(page).hover();
  await expect(page.locator('.shell-hint')).toHaveText('Load the new version');
  await context.setOffline(true);
  await expect(update(page)).toBeDisabled();
  await context.setOffline(false);
  await expect(update(page)).toBeEnabled();
  await advance(page,60);
  await page.locator('#browseSavedTopics').click();
  await expect(page.locator('.subject-index')).toBeVisible();
  expect(calls).toHaveLength(5);
  for (const width of [1536,320,901,701,1280]) {
    await page.setViewportSize({width,height:790});
    if (width <= 900) {
      await expect(page.locator('aside #libraryUpdate')).toHaveCount(1);
      continue;
    }
    await expect(page.locator('.app-bar #libraryUpdate + #openSearch')).toBeVisible();
    const gap = await page.locator('#openSearch').evaluate(search => {
      const box = search.getBoundingClientRect();
      const update = search.previousElementSibling.getBoundingClientRect();
      const zen = document.getElementById('zenMode').getBoundingClientRect();
      return Math.abs((box.left - update.right) - (zen.left - box.right));
    });
    expect(gap).toBeLessThan(1);
  }
});

test('an explicit update keeps the full-answer list, position and newest bookmarks from another tab', async ({page,context}) => {
  await page.setViewportSize({width:1536,height:840});
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page,'/?lang=en#topic=clean-core');
  await page.locator('#expandAll').click();
  await page.locator('[data-save-question="CORE-01"]').click();
  const second = await context.newPage();
  await second.goto('/?lang=en#q-ABAP-04');
  await second.locator('[data-save-question="ABAP-04"]').click();
  await second.close();
  await page.bringToFront();
  await page.route('**/', route => route.fulfill({status:200, headers:{'X-Studio-Revision':revision}}));
  const before = await page.locator('#openSearch').boundingBox();
  const offset = await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({top:900,behavior:'instant'});
    return scrollY;
  });
  expect(offset).toBeGreaterThan(500);
  await advance(page,11);
  await resume(page);
  await expect(update(page)).toBeVisible();
  expect(await page.locator('#openSearch').boundingBox()).toEqual(before);
  expect(await page.evaluate(() => scrollY)).toBe(offset);
  // Locator clicks can scroll sticky controls to the center before pointerdown.
  // Click the visible icon without changing the position we are testing.
  const box = await update(page).boundingBox();
  await Promise.all([page.waitForEvent('domcontentloaded'), page.mouse.click(box.x+box.width/2, box.y+box.height/2)]);
  await expect(page.locator('#expandAll')).toHaveAttribute('aria-pressed','true');
  await expect(page).toHaveURL(/\?lang=en#topic=clean-core$/);
  await expect(update(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(offset,0);
  expect(await page.evaluate(() => history.state?.languageSnapshot)).toBeUndefined();
  await page.locator('#savedQuestionsNav').click();
  await expect(page.locator('#view .card')).toHaveCount(2);
  for (const id of ['ABAP-04','CORE-01']) await expect(page.locator('#q-'+id)).toBeVisible();
});

test('the update stays inside the mobile menu and returns to the same Russian question', async ({page}) => {
  await page.setViewportSize({width:320,height:752});
  await open(page,'/?lang=ru#q-ABAP-04');
  await page.route('**/', route => route.fulfill({status:200, headers:{'X-Studio-Revision':revision}}));
  await advance(page,11);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted:true})));
  await expect(page.locator('aside #libraryUpdate')).toHaveCount(1);
  await expect(update(page)).toBeHidden();
  await page.locator('#menuToggle').click();
  await expect(update(page)).toHaveText('Загрузить новую версию');
  await expect(update(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await Promise.all([page.waitForEvent('domcontentloaded'),update(page).click()]);
  await expect(page.locator('#answer-ABAP-04')).toBeVisible();
  await expect(page).toHaveURL(/\?lang=ru#q-ABAP-04$/);
  await expect(page.locator('html')).toHaveAttribute('lang','ru');
  await expect(update(page)).toHaveCount(0);
});

test('a failed account save keeps the reader and unsynced bookmark in the current document', async ({page,context,baseURL}) => {
  await context.addCookies([{name:'studio_signed', value:'1', url:baseURL}]);
  const profile = {user:{id:'local-reader', name:'Reader', email:'reader@example.test'}, revision:2, data:{}, providers:[]};
  await page.route('**/api/account/session', route => route.fulfill({json:profile}));
  await page.route('**/api/account/sync', route => route.abort());
  await open(page, '/?lang=en#q-ABAP-04');
  await page.route('**/', route => route.fulfill({status:200, headers:{'X-Studio-Revision':revision}}));
  await advance(page,12);
  await resume(page);
  const bookmark = page.locator('[data-save-question="ABAP-04"]');
  await bookmark.click();
  await expect(page.locator('#accountMenu')).toHaveAttribute('data-state','warning');
  await update(page).click();
  await expect(page.locator('#accountPanel #syncRetry')).toBeVisible();
  await expect(bookmark).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(() => localStorage.getItem('abap-studio-bookmarks-v1'))).toBeNull();
  await page.route('**/api/account/sync', route => route.fulfill({json:{revision:3}}));
  await page.locator('#syncRetry').click();
  await expect(page.locator('#accountMenu')).toHaveAttribute('data-state','saved');
});

test('portable reading never sends a release request', async ({page}) => {
  const requests = [];
  page.on('request', request => { if (request.method() === 'HEAD') requests.push(request.url()); });
  await advance(page,0);
  await page.goto(pathToFileURL(path.resolve('public/START_HERE.html')).href+'?lang=en');
  await expect(page.locator('#openSearch')).toBeVisible();
  await advance(page,15);
  await resume(page);
  await page.locator('[data-open="abap"]').click();
  await expect(page.locator('#quickReview')).toBeVisible();
  expect(requests).toEqual([]);
  await expect(update(page)).toHaveCount(0);
});
