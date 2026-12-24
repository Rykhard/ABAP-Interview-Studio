const {test, expect} = require('@playwright/test');
const skills = require('../../content/curriculum.json').skills;

async function fits(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

// Serve a real, unfinished document. A fully loaded page would hide early taps,
// transient language changes and focus lost when the library takes over.
async function withDelayedLibrary(page, address, inspect) {
  const {createServer} = require('node:http');
  const {readFile} = require('node:fs/promises');
  const html = await readFile('dist/index.html', 'utf8');
  const cut = html.indexOf('<script id="ru-data"');
  expect(cut).toBeGreaterThan(0);
  const csp = (await readFile('dist/_headers', 'utf8')).match(/Content-Security-Policy: (.+)/)[1];
  let pending;
  const server = createServer((request, response) => {
    if (new URL(request.url, 'http://localhost').pathname !== '/') {
      response.writeHead(204).end();
      return;
    }
    pending = response;
    response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp});
    response.write(html.slice(0, cut));
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    await page.goto('http://127.0.0.1:' + server.address().port + address, {waitUntil: 'commit'});
    await expect(page.locator('#openingDirectory [role=status]')).toBeVisible();
    await expect(page.locator('button:visible, select:visible, input:visible')).toHaveCount(0);
    await inspect();
    pending.end(html.slice(cut));
    await page.waitForLoadState('load');
    expect(errors).toEqual([]);
    await expect(page.locator('#openingDirectory')).toHaveCount(0);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

test('the first Russian screen accepts a topic while the bank is still downloading', async ({page}) => {
  await page.setViewportSize({width: 360, height: 800});
  await withDelayedLibrary(page, '/?lang=ru', async () => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    const links = page.locator('#openingDirectory .topic-card');
    expect(await links.evaluateAll(items => items.map(link => link.hash))).toEqual(
      skills.flatMap(group => group.topics.map(id => '#topic=' + id)));
    expect(await page.locator('#openingDirectory h2').innerText()).toBe('Темы собеседования');
    await fits(page);
    await page.locator('#openingDirectory [href="#topic=rap"]').click({noWaitAfter: true});
    await expect(page.locator('#openingDirectory [aria-current=page]')).toHaveAttribute('href', '#topic=rap');
  });
  await expect(page.locator('#heading')).toHaveText(/RAP/);
  await expect(page.locator('#heading')).toBeFocused();
  await expect(page.locator('#q-RAP-08')).toBeAttached();
  await fits(page);
});

test('direct reading skips the directory even before the question data arrives', async ({page}) => {
  await withDelayedLibrary(page, '/?lang=en#q-ODATA-13', async () => {
    await expect(page.locator('#openingDirectory .subject-index')).toBeHidden();
    expect(await page.locator('#openingDirectory').innerText()).toContain('Loading questions');
  });
  await expect(page.locator('#answer-ODATA-13')).toBeVisible();
  await expect(page.locator('#answer-ODATA-13')).toContainText('RFC');
});

test('saved language and keyboard focus survive the switch to the full directory', async ({page}) => {
  await page.setViewportSize({width: 780, height: 900});
  let firstRow;
  await page.addInitScript(() => localStorage.setItem('abap-studio-language-v1', 'ru'));
  await withDelayedLibrary(page, '/', async () => {
    const link = page.locator('#openingDirectory [href="#topic=cds"]');
    expect(await link.innerText()).toContain('Модели данных CDS');
    firstRow = await page.locator('#openingDirectory .subject-index').boundingBox();
    await link.focus();
    await expect(link).toBeFocused();
  });
  const selected = page.locator('#view [data-open=cds]');
  await expect(selected).toBeFocused();
  const ready = await page.locator('#view .subject-index').boundingBox();
  expect(Math.abs(firstRow.y - ready.y)).toBeLessThan(8);
  await page.keyboard.press('Enter');
  await expect(page.locator('#heading')).toHaveText('Модели данных CDS');
});

test.describe('reading with JavaScript disabled', () => {
  test.use({javaScriptEnabled: false});
  test('the handbook is reachable without an inert catalogue', async ({page}) => {
    const {pathToFileURL} = require('node:url');
    await page.goto(pathToFileURL('public/START_HERE.html').href);
    await expect(page.locator('#openingDirectory a:visible')).toHaveAttribute('href', 'pdf/ABAP_Interview_Handbook.pdf');
    await expect(page.locator('#openingDirectory .subject-index')).toBeHidden();
  });
});
