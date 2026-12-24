const { test, expect } = require('@playwright/test');

const bookmarkKey = 'abap-studio-bookmarks-v1';
const lastKey = 'abap-studio-last-question-v1';
const privacyKey = 'abap-studio-history-v1';
const byId = (page, id) => page.locator('#' + id);
const click = (page, id) => byId(page, id).click();
const fill = (page, id, text) => byId(page, id).fill(text);
const saved = page => expect(byId(page, 'accountMenu')).toHaveAttribute('data-state', /^(saved|updates)$/);
const snapshot = page => page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
const ready = page => expect(byId(page, 'accountMenu')).toBeVisible();
async function closePanel(page) {
  await click(page, 'accountClose');
  await expect(byId(page, 'accountPanel')).toBeHidden();
}

test('anonymous reading is network-free and history retention is a choice', async ({page, context}) => {
  const calls = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) calls.push(request.method());
  });
  await page.goto('/?lang=ru#q-ABAP-01');
  await ready(page);
  await expect(page.locator('.focused-card [data-familiarity],.self-check')).toHaveCount(0);
  await expect(byId(page,'saveToList')).toHaveAccessibleName('В подборку');
  expect(await page.evaluate(() => localStorage.getItem('abap-study-ratings-v2'))).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), lastKey)).toBeNull();
  await click(page, 'brandHome');
  await expect(page.locator('.learning-entry .privacy-link')).toHaveAttribute('href','privacy.html#ru');
  await click(page, 'myLearningNav');
  await expect(page.locator('#accountPanel .study-stats')).toHaveCount(0);
  await expect(page.locator('.topic-progress summary')).toHaveText('Открыто по темам');
  await click(page, 'editTarget');
  await byId(page, 'targetRole').selectOption('architect');
  await byId(page, 'targetSize').selectOption('5');
  await page.locator('.topic-choices input[value=rap]').check();
  await click(page, 'saveTarget');
  const plan = page.locator('#accountPanel [id^="read-"]');
  await expect(plan).toHaveCount(5);
  const picked = await plan.first().getAttribute('id');
  await plan.first().click();
  await expect(page.locator('#answer-' + picked.slice(5))).toBeVisible();
  await click(page, 'brandHome');
  await click(page, 'myLearningNav');
  await expect(plan).toHaveCount(5);
  await expect(byId(page, picked)).toHaveCount(0);
  await expect(page.locator('[data-study-topic=rap] progress')).toHaveAttribute('value','1');
  await closePanel(page);
  await click(page, 'brandHome');
  expect(calls).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  await page.route('**/api/account/providers', route => route.fulfill({ json: { providers: [] } }));
  await click(page, 'accountMenu');
  await expect(byId(page, 'loginProviders')).toContainText('пока не включён');
  await click(page, 'accountPrivacy');
  await byId(page, 'keepHistory').check();
  expect(await page.evaluate(key => localStorage.getItem(key), privacyKey)).toBe('yes');
  await closePanel(page);
  await page.goto('/?lang=ru#q-ABAP-02');
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), lastKey)).toBe('ABAP-02');
  await click(page,'accountMenu');
  await click(page,'accountPrivacy');
  await byId(page,'keepHistory').uncheck();
  expect(await page.evaluate(key => localStorage.getItem(key), lastKey)).toBeNull();
  await page.goto('/privacy#ru');
  await expect(page.locator('#ru h1')).toBeVisible();
  await expect(page.locator('#en')).toBeHidden();
  await page.locator('a[href="#en"]').click();
  await expect(page.locator('#en h1')).toBeVisible();
});

test('the sign-in dialog keeps study navigation separate and offers the same providers on each page', async ({page}) => {
  const requests = [];
  page.on('request', request => {
    const target = new URL(request.url());
    if (target.hostname !== '127.0.0.1' && /^https?:/.test(target.protocol)) requests.push(target.hostname);
  });
  await page.route('**/api/account/providers', route => route.fulfill({ json: { providers: ['google','github','firebase'] } }));
  for (const [path, lang, width] of [['/', 'ru', 320], ['/coding', 'en', 390], ['/interview', 'en', 1366]]) {
    await page.setViewportSize({ width, height: 658 });
    await page.goto(path + '?lang=' + lang);
    await ready(page);
    if (path === '/') await expect(byId(page,'myLearningNav')).toHaveCount(1);
    await click(page,'accountMenu');
    const panel = byId(page,'accountPanel');
    await expect(byId(page,'accountTitle')).toHaveText(lang === 'ru' ? 'Вход' : 'Sign in');
    await expect(panel).not.toContainText(/Моя подготовка|My learning|Гостевой режим|Guest mode/);
    await expect(panel.locator('.provider-mark')).toHaveCount(2);
    const buttons = panel.locator('#login-google, #login-github, #login-email');
    await expect(buttons).toHaveCount(3);
    const boxes = await buttons.evaluateAll(items => items.map(el => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { x, y, width, height };
    }));
    expect(boxes.every(box => box.width === boxes[0].width && box.x === boxes[0].x && box.height >= 44)).toBe(true);
    expect(boxes[1].y).toBeGreaterThan(boxes[0].y);
    expect(boxes[2].y).toBeGreaterThan(boxes[1].y);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(byId(page,'rememberAccount')).not.toBeChecked();
    await byId(page,'rememberAccount').check();
    await click(page,'login-email');
    await expect(byId(page,'emailRemember')).toBeChecked();
    await click(page,'accountBack');
    await expect(byId(page,'rememberAccount')).toBeChecked();
    await click(page,'accountPrivacy');
    await expect(byId(page,'keepHistory')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(byId(page,'accountMenu')).toBeFocused();
  }
  expect(requests).toEqual([]);
});

test('email-only sign-in has no social separator and password visibility resets when leaving the form', async ({page}) => {
  await page.route('**/api/account/providers', route => route.fulfill({ json: { providers: ['firebase'] } }));
  await page.goto('/?lang=en');
  await click(page,'accountMenu');
  await expect(byId(page,'register-email')).toBeVisible();
  await expect(page.locator('.account-or, .provider-buttons')).toHaveCount(0);
  await click(page,'register-email');
  await expect(byId(page,'passwordVisibility')).toHaveAccessibleName('Show password');
  for (const field of ['accountPassword', 'repeatPassword']) await fill(page,field,'private form example');
  await click(page,'passwordVisibility');
  await expect(byId(page,'passwordVisibility')).toHaveAccessibleName('Hide password');
  for (const field of ['accountPassword', 'repeatPassword']) await expect(byId(page,field)).toHaveAttribute('type','text');
  await click(page,'passwordVisibility');
  for (const field of ['accountPassword', 'repeatPassword']) await expect(byId(page,field)).toHaveAttribute('type','password');
  await click(page,'passwordVisibility');
  await click(page,'accountBack');
  await expect(byId(page,'register-email')).toBeVisible();
  await click(page,'login-email');
  await expect(byId(page,'accountPassword')).toHaveAttribute('type','password');
  await expect(byId(page,'accountPassword')).toHaveValue('');
  await expect(byId(page,'repeatPassword')).toHaveCount(0);
  await click(page,'goReset');
  await fill(page,'accountEmail','address@example.test');
  await click(page,'accountBack');
  await expect(byId(page,'accountEmail')).toHaveValue('address@example.test');
  expect(await snapshot(page)).not.toContain('private form example');
});

test('collections can be built from any question and updated without the AI assistant', async ({page}) => {
  await page.goto('/?lang=en#q-ABAP-01');
  await click(page, 'saveToList');
  await fill(page, 'listName', 'My study shortlist');
  await fill(page, 'listQuery', 'RAP-08');
  await page.locator('#listResults input[value="RAP-08"]').check();
  await expect(byId(page, 'listCount')).toContainText('2 / 60');
  await click(page,'saveList');
  await expect(byId(page,'collectionsList')).toContainText('My study shortlist');
  await click(page,'collectionsClose');
  await page.goto('/?lang=en#q-ABAP-02');
  await click(page,'saveToList');
  await byId(page,'existingList').selectOption('0');
  await expect(byId(page, 'listCount')).toContainText('3 / 60');
  await click(page, 'saveList');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('studio.jobCollections.v1')));
  expect(stored.collections[0].questionIds).toEqual(['ABAP-01','RAP-08','ABAP-02']);
  await expect(page.locator('[data-action="share"]')).toHaveCount(0);
});

test('private templates preserve ordered question IDs and exclude the vacancy, marks and notes', async ({ page }) => {
  await page.goto('/interview?lang=en');
  await fill(page, 'vacancy', 'Secret role 909 RAP and OData');
  await click(page, 'build');
  const planIds = () => page.locator('#plan .plan-list .line-text .meta').allTextContents();
  const before = await planIds();
  expect(before.length).toBeGreaterThan(0);
  await click(page,'openTemplates');
  await fill(page,'templateName','Core developer');
  await click(page,'saveTemplate');
  await click(page,'rename-template-0');
  await fill(page,'renameTemplate','Developer plan');
  await click(page,'changeName');
  const stored = await snapshot(page);
  expect(stored).toContain('Developer plan');
  expect(stored).not.toContain('Secret role 909');
  await page.reload();
  await click(page,'openTemplates');
  await click(page,'use-template-0');
  await expect(byId(page,'accountPanel')).toBeHidden();
  expect(await planIds()).toEqual(before);
  await expect(byId(page,'vacancy')).toHaveValue('');
  await click(page,'openTemplates');
  await click(page,'delete-template-0');
  await click(page,'removeTemplate');
  expect(await snapshot(page)).not.toContain('Developer plan');
});

for (const [lang, width, label] of [['ru', 320, 'В подборку'], ['en', 1366, 'Add to collection']]) {
  test(lang + ' reading keeps collection tools together without asking for self-assessment', async ({page}) => {
    await page.setViewportSize({width, height: 800});
    await page.goto('/?lang=' + lang + '#q-ABAP-04');
    const card = page.locator('.focused-card');
    const tools = card.locator('.detail-tools');
    await expect(tools.getByRole('button')).toHaveCount(3);
    await expect(tools.locator('[data-compare]')).toBeVisible();
    await expect(tools.locator('[data-save-question="ABAP-04"]')).toBeVisible();
    await expect(tools.locator('#saveToList')).toHaveAccessibleName(label);
    await expect(card.locator('.self-check,[data-familiarity],.study-stats')).toHaveCount(0);
    await expect(card).not.toContainText(/Know it|Study further|Моя оценка/);
    const geometry = await tools.locator('button').evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && box.width >= 40 && box.height >= 40 &&
        node.querySelector('svg')?.getBoundingClientRect().width > 0;
    }));
    expect(geometry).toEqual([true, true, true]);
    await click(page,'saveToList');
    await expect(byId(page,'listCount')).toContainText('1');
    await closePanel(page);
    await click(page, 'nextQuestion');
    await expect(page.locator('#answer-ABAP-04')).toHaveCount(0);
    await expect(page.locator('.focused-card .detail-tools #saveToList')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('abap-study-ratings-v2'))).toBeNull();
  });
}

test.describe('compiled account worker', () => {
  test.describe.configure({ mode: 'default', timeout: 80000 });
  let site;
  test.beforeEach(async ({ page }) => {
    site = await require('../accounts/site.cjs').accountSite();
    await site.attach(page);
  });
  test.afterEach(async () => { if (site) await site.stop(); site = null; });
  // Import, sign-in and recovery load a fresh document. Wait for its own session
  // response so the UI assertion cannot race the previous or guest document.
  async function expectSessionAfter(page, action) {
    const [response] = await Promise.all([
      page.waitForResponse(item =>
        item.url() === site.origin + '/api/account/session' && item.request().method() === 'POST'
      ),
      typeof action === 'function' ? action() : click(page, action)
    ]);
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toContain('no-store');
    await expect(byId(page, 'accountMenu')).toBeVisible();
  }
  async function signIn(page, path = '/') {
    await page.goto(site.origin + path);
    await ready(page);
    await click(page,'accountMenu');
    await expectSessionAfter(page, 'login-github');
    await expect(byId(page,'accountLogout')).toBeVisible();
    await expect(byId(page,'accountPanel')).not.toContainText(/My learning|Моя подготовка/);
    await closePanel(page);
    await saved(page);
  }
  test('two devices sync and keep guest data separate through login, import and logout', async ({ page, browser }) => {
    // Includes two provider round trips and two full browser contexts with a cold local D1 worker.
    test.slow();
    await page.goto(site.origin + '/?lang=en#q-ABAP-01');
    await page.locator('[data-save-question="ABAP-01"]').click();
    const before = await snapshot(page);
    expect(before).toContain('ABAP-01');
    await signIn(page);
    expect((await site.db.prepare('select count(*) as n from workspace').first()).n).toBe(0);
    await click(page,'accountMenu');
    await click(page,'accountTransfer');
    await expectSessionAfter(page, 'confirmImport');
    await saved(page);
    await expect(page.locator('#savedQuestionsNav .nav-count')).toHaveText('1');
    await page.goto(site.origin + '/#q-ABAP-02');
    await page.locator('[data-save-question="ABAP-02"]').click();
    await expect(page.locator('.focused-card [data-familiarity]')).toHaveCount(0);
    await saved(page);
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), bookmarkKey)).toEqual(['ABAP-01']);
    const second = await browser.newPage();
    try {
      await site.attach(second);
      await signIn(second);
      await expect(second.locator('#savedQuestionsNav .nav-count')).toHaveText('2');
      await click(second, 'myLearningNav');
      await expect(second.locator('[data-study-topic=abap] progress')).toHaveAttribute('value','1');
      await expect(second.locator('#accountPanel .study-stats')).toHaveCount(0);
      await closePanel(second);
      await second.goto(site.origin + '/#q-ABAP-03');
      const [write] = await Promise.all([
        second.waitForResponse(item => item.url() === site.origin + '/api/account/sync' &&
          item.request().method() === 'POST' &&
          item.request().postDataJSON().data.bookmarks?.includes('ABAP-03')),
        second.locator('[data-save-question="ABAP-03"]').click()
      ]);
      expect(write.status()).toBe(200);
      expect(write.headers()['cache-control']).toContain('no-store');
      await saved(second);
      const remove = page.locator('[data-save-question="ABAP-02"]');
      await expect(remove).toHaveAttribute('aria-pressed', 'true');
      await remove.click();
      await expect(remove).toHaveAttribute('aria-pressed', 'false');
      await saved(page);
      await expectSessionAfter(page, () => page.reload());
      await saved(page);
      await expect(page.locator('#savedQuestionsNav .nav-count')).toHaveText('2');
      const body = JSON.parse((await site.db.prepare('SELECT data FROM workspace').first()).data);
      expect(body.bookmarks.sort()).toEqual(['ABAP-01', 'ABAP-03']);
      await click(page,'accountMenu');
      await click(page,'accountLogout');
      await expect(page.locator('#savedQuestionsNav .nav-count')).toHaveText('1');
      expect(await snapshot(page)).not.toContain('ABAP-02');
      await expect(byId(page,'accountMenu')).toHaveAttribute('data-state', '');
    } finally { await second.close(); }
  });

  test('email registration, verified login, export and account deletion have a complete lifecycle', async ({page}) => {
    await page.setViewportSize({ width: 360, height: 585 });
    const email = 'reader@example.test';
    const password = 'a synthetic passphrase for the test';
    await page.goto(site.origin + '/?lang=ru');
    await click(page,'accountMenu');
    await click(page,'register-email');
    await fill(page,'accountEmail',email);
    await fill(page,'accountPassword',password);
    await fill(page,'repeatPassword',password + ' typo');
    await click(page,'submitEmail');
    await expect(byId(page, 'accountMessage')).toContainText('не совпадают');
    await expect(byId(page, 'accountMessage')).toBeInViewport({ ratio: 1 });
    await fill(page,'repeatPassword',password);
    await click(page,'submitEmail');
    await expect(byId(page,'accountMessage')).toContainText('Проверьте почту');
    await expect(byId(page,'accountMessage')).toBeInViewport({ ratio: 1 });
    expect(await page.locator('#accountPanel').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect.poll(() => site.firebase.outbox.length).toBe(1);
    expect(site.firebase.outbox[0].language).toBe('en');
    await expect(byId(page, 'accountMessage')).toContainText('на английском');
    await fill(page,'accountPassword',password);
    await click(page,'submitEmail');
    await expect(byId(page,'accountMessage')).toContainText('подтвердите почту');
    expect((await site.db.prepare('select count(*) as n from session').first()).n).toBe(0);
    site.firebase.identities.get(email).emailVerified = true;
    await fill(page,'accountPassword',password);
    await byId(page,'emailRemember').check();
    await expectSessionAfter(page, 'submitEmail');
    await saved(page);
    const cookies = await page.context().cookies();
    const session = cookies.find(cookie => cookie.name.endsWith('studio.session_token'));
    expect(session.httpOnly).toBe(true);
    expect(session.expires).toBeGreaterThan(Date.now()/1000);
    expect(await snapshot(page)).not.toContain(password);
    expect(await snapshot(page)).not.toContain(email);
    await expect(byId(page, 'accountLogout')).toBeVisible();
    await click(page,'accountSecurity');
    const download = page.waitForEvent('download');
    await click(page,'exportAccount');
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^studio-account-.*\.json$/);
    const exportData = await require('node:fs/promises').readFile(await file.path(), 'utf8');
    expect(exportData).toContain(email);
    expect(exportData).not.toContain(password);
    expect(exportData).not.toContain(session.value);
    await click(page,'deleteAccount');
    await expect(byId(page,'eraseAccount')).toBeDisabled();
    await fill(page,'deleteConfirmation','DELETE');
    await expect(byId(page,'eraseAccount')).toBeDisabled();
    await fill(page,'erasePassword',password);
    await click(page,'eraseAccount');
    await expect(byId(page,'accountMenu')).toHaveAttribute('data-state','');
    expect(site.firebase.identities.size).toBe(0);
    expect((await site.db.prepare('select count(*) as n from "user"').first()).n).toBe(0);
  });

  test('a short password stays local and recovery explains the sign-in minimum in both languages', async ({page}) => {
    await page.setViewportSize({ width: 320, height: 610 });
    const calls = [];
    page.on('request', request => {
      if (new URL(request.url()).pathname === '/api/account/email') calls.push(request.method());
    });
    for (const lang of ['en', 'ru']) {
      const phrase = lang === 'ru' ? 'не менее 15 символов' : 'at least 15 characters';
      await page.goto(site.origin + '/?lang=' + lang);
      await click(page,'accountMenu');
      await click(page,'login-email');
      await fill(page,'accountEmail','reader@example.test');
      await fill(page,'accountPassword','a'.repeat(13) + '🔐');
      await click(page,'submitEmail');
      await expect(byId(page,'accountMessage')).toContainText(phrase);
      await expect(byId(page,'accountMessage')).toBeInViewport();
      await click(page,'goReset');
      await expect(byId(page,'accountPassword')).toHaveCount(0);
      await expect(byId(page,'accountEmail')).toHaveValue('reader@example.test');
      await expect(byId(page,'emailForm')).toContainText(phrase);
      expect(await byId(page,'accountPanel').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await click(page,'submitEmail');
      await expect(byId(page,'accountMessage')).toContainText(phrase);
      await expect(byId(page,'accountPassword')).toHaveValue('');
      await expect(byId(page,'accountMessage')).toContainText(lang === 'ru' ? 'на английском' : 'spam');
      await closePanel(page);
    }
    expect(calls).toEqual(['POST', 'POST']);
    expect((await site.db.prepare('select count(*) as n from session').first()).n).toBe(0);
  });

  test('drafts require explicit save and restore, and candidate presentation cannot sync', async ({page}) => {
    await signIn(page,'/coding?lang=en#TAB-01');
    const source = 'DATA(hello) = 123.';
    await fill(page,'source',source);
    expect((await site.db.prepare('SELECT count(*) AS n FROM draft').first()).n).toBe(0);
    await click(page,'cloudDraft');
    await click(page,'saveCloudDraft');
    await expect(byId(page,'draftStatus')).toContainText('Saved');
    await page.reload();
    await expect(byId(page,'source')).toHaveValue('');
    await click(page,'cloudDraft');
    await click(page,'loadCloudDraft');
    await expect(byId(page,'source')).toHaveValue(source);
    expect(await snapshot(page)).not.toContain(source);
    await click(page,'cloudDraft');
    await click(page,'deleteCloudDraft');
    await click(page,'confirmDraft');
    await expect(byId(page,'draftStatus')).toContainText('deleted');
    const calls = [];
    page.on('request', req => { if (new URL(req.url()).pathname.includes('/api/')) calls.push(req.method()); });
    await page.goto(site.origin + '/coding?lang=en&mode=interview#TAB-01');
    await expect(byId(page,'source')).toBeVisible();
    await expect(page.locator('#cloudDraft,#accountMenu,#showSolution')).toHaveCount(0);
    await fill(page,'source','DATA(candidate) = 1.');
    await click(page,'checkCode');
    await expect(byId(page,'runSummary')).not.toBeEmpty();
    expect(calls).toEqual([]);
  });

  test('lost connectivity keeps a pending edit private and allows retry, even after a language switch', async ({page}) => {
    await signIn(page,'/?lang=ru#q-ABAP-01');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await saved(page);
    await page.route('**/api/account/sync', route => route.abort('failed'));
    await page.locator('[data-save-question="ABAP-01"]').click();
    await expect(byId(page, 'accountMenu')).toHaveAttribute('data-state', 'warning');
    expect(await snapshot(page)).not.toContain('ABAP-01');
    await click(page,'accountMenu');
    await page.unroute('**/api/account/sync');
    await click(page,'syncRetry');
    await saved(page);
    await closePanel(page);
    await page.locator('[data-language=en]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('[data-save-question="ABAP-01"]')).toHaveAttribute('aria-pressed','true');
    await page.route('**/api/account/session', route => route.abort('failed'));
    await page.reload();
    await expect(byId(page, 'accountMenu')).toHaveAttribute('data-state', 'warning');
    await page.locator('[data-save-question="ABAP-01"]').click();
    expect(await snapshot(page)).not.toContain('ABAP-01');
    await click(page, 'accountMenu');
    await page.unroute('**/api/account/session');
    await expectSessionAfter(page, 'accountReload');
    await saved(page);
    await expect(page.locator('[data-save-question="ABAP-01"]')).toHaveAttribute('aria-pressed','true');
  });

  test('concurrent reading preferences require a choice and revoked devices cannot change the active account', async ({page, browser}) => {
    async function chooseSize(tab, size) {
      await click(tab,'readingOptions');
      await byId(tab,'readingSize').selectOption(size);
      await click(tab,'closeReading');
    }
    await signIn(page, '/?lang=en#q-ABAP-02');
    const second = await browser.newPage();
    try {
      await site.attach(second);
      await signIn(second, '/?lang=en#q-ABAP-02');
      await chooseSize(second, '19');
      await saved(second);
      await chooseSize(page, '21');
      await expect(byId(page, 'accountMenu')).toHaveAttribute('data-state', 'warning');
      await click(page,'accountMenu');
      await click(page,'syncRemote');
      await expect(byId(page,'readingSize')).toHaveValue('19');
      await click(page,'accountMenu');
      await click(page,'accountSecurity');
      await click(page,'closeOthers');
      await expect(byId(page,'closeOthers')).toHaveCount(0);
      await chooseSize(second, '21');
      await expect(byId(second,'accountMenu')).toHaveAttribute('data-state', '');
      const data = JSON.parse((await site.db.prepare('select data from workspace').first()).data);
      expect(data.reading.size).toBe('19');
      expect(data.ratings).toBeUndefined();
      expect(data.progress).toBeUndefined();
      expect(await snapshot(second)).not.toContain('ABAP-02');
    } finally { await second.close(); }
  });

  test('a second tab signs out and removes previously loaded profile details', async ({page, context}) => {
    await signIn(page);
    const second = await context.newPage();
    try {
      await second.goto(site.origin + '/interview?lang=en');
      await saved(second);
      await click(second,'build');
      await click(second,'startInterview');
      await click(second,'present');
      await expect(byId(second,'accountMenu')).toBeHidden();
      await click(second,'present');
      await click(second, 'accountMenu');
      await expect(byId(second,'accountPanel')).toContainText('Reader 123');
      await click(page,'accountMenu');
      await click(page,'accountLogout');
      await expect(byId(second,'accountMenu')).toHaveAttribute('data-state','');
      await expect(byId(second,'accountPanel')).toBeHidden();
      await expect(second.locator('body')).not.toContainText('Reader 123');
    } finally { await second.close(); }
  });

  test('recipients see just the questions and an owner can revoke access', async ({page, browser}) => {
    await signIn(page);
    await page.goto(site.origin + '/#q-ABAP-01');
    await click(page,'saveToList');
    await fill(page,'listName','Private hiring list');
    await click(page,'saveList');
    await page.locator('[data-action="share"]').click();
    await click(page,'makeShare');
    const url = await byId(page,'sharedLink').inputValue();
    expect(url).toMatch(/\/#share=[a-f0-9]{64}$/);
    const guest = await browser.newPage();
    try {
      await guest.goto(url);
      await expect(byId(guest,'accountPanel')).toContainText('ABAP-01');
      await expect(byId(guest,'accountPanel')).not.toContainText('Private hiring');
      expect(guest.url()).not.toContain('#share=');
      await click(guest,'copyList');
      await expect(byId(guest,'collectionsList')).toContainText('ABAP-01');
      await click(page,'revokeShare');
      await expect(byId(page,'accountPanel')).toBeHidden();
      await guest.goto(url);
      await expect(byId(guest,'accountPanel')).toContainText('expired or was revoked');
    } finally { await guest.close(); }
  });

  test('failed sync offers a deliberate sign out without saving, keeping the server and guest copies intact', async ({page}) => {
    await signIn(page, '/?lang=en#q-ABAP-01');
    await page.locator('[data-save-question="ABAP-01"]').click();
    await expect(byId(page, 'accountMenu')).toHaveAttribute('data-state', 'saved');
    const before = (await site.db.prepare('select data from workspace').first()).data;
    await page.route('**/api/account/sync', route => route.abort('failed'));
    await page.locator('[data-save-question="ABAP-01"]').click();
    await expect(byId(page, 'accountMenu')).toHaveAttribute('data-state','warning');
    await click(page,'accountMenu');
    await click(page,'accountLogout');
    await click(page,'staySignedIn');
    await expect(byId(page,'syncRetry')).toBeVisible();
    await click(page,'accountLogout');
    await click(page,'discardAndLogout');
    await expect(byId(page,'accountMenu')).toHaveAttribute('data-state','');
    expect((await site.db.prepare('select count(*) as n from session').first()).n).toBe(0);
    expect((await site.db.prepare('select data from workspace').first()).data).toEqual(before);
    expect(await snapshot(page)).not.toContain('ABAP-01');
  });

  test('profile sync covers study goals, a plan and a named round without uploading notes or a vacancy', async ({page}) => {
    await signIn(page);
    await click(page, 'myLearningNav');
    await click(page, 'editTarget');
    await byId(page, 'targetRole').selectOption('architect');
    await byId(page, 'targetSize').selectOption('5');
    await page.locator('.topic-choices input[value=rap]').check();
    await click(page, 'saveTarget');
    await closePanel(page);
    await saved(page);
    await page.goto(site.origin + '/interview?lang=en');
    await fill(page,'vacancy','Private vacancy with 8989 SAP RAP');
    await click(page, 'build');
    await click(page, 'openTemplates');
    await fill(page, 'templateName', 'My own plan');
    await click(page,'saveTemplate');
    await closePanel(page);
    await saved(page);
    await click(page, 'pickRapid');
    const chosen = page.locator('#rapidOptions input[data-rapid-id]');
    const ids = await chosen.evaluateAll(controls => controls.slice(0, 3).map(input => input.dataset.rapidId));
    expect(ids).toHaveLength(3);
    for (const id of ids) await page.locator('[data-rapid-id="' + id + '"]').check();
    await fill(page, 'rapidName', 'Three checks');
    await click(page, 'saveRapid');
    await expect(byId(page, 'rapidStatus')).toContainText('Round saved');
    await page.keyboard.press('Escape');
    await saved(page);
    const workspace = async () => JSON.parse((await site.db.prepare('SELECT data FROM workspace').first()).data);
    const stored = await workspace();
    expect(stored.plan).toEqual({ role: 'architect', count: 5, topics: ['rap'] });
    expect(stored.rapid).toEqual([{ name: 'Three checks', ids }]);
    expect(stored.templates[0].name).toBe('My own plan');
    expect(stored.templates[0].ids.length).toBeGreaterThan(0);
    expect(JSON.stringify(stored)).not.toContain('8989');
    expect(await snapshot(page)).not.toContain('My own plan');
    await page.reload();
    await click(page, 'openTemplates');
    await expect(byId(page, 'accountPanel')).toContainText('My own plan');
  });
});
