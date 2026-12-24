const {test, expect} = require('@playwright/test');
const {pathToFileURL} = require('node:url');
const path = require('node:path');

test('offline documents never request web fonts from an opaque origin', async ({page, context}) => {
  const fonts = [];
  page.on('request', request => {
    if (request.resourceType() === 'font') fonts.push(request.url());
  });
  await context.setOffline(true);
  for (const [file, selector] of [
    ['START_HERE', '.subject-group'], ['coding', '#source'], ['interview', '#vacancy'],
  ]) {
    await page.goto(pathToFileURL(path.resolve('public', file + '.html')).href + '?lang=ru');
    await expect(page.locator(selector).first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('html')).not.toHaveAttribute('data-web-fonts', '');
    await expect(page.locator('body')).not.toHaveCSS('font-family', /Golos/);
  }
  expect(fonts).toEqual([]);
});

test('hosted fonts for text and code load from the same origin under the site policy', async ({page}) => {
  const fonts = [];
  page.on('response', response => {
    if (response.request().resourceType() === 'font') fonts.push(response);
  });
  const result = await page.goto('/?lang=ru');
  expect(result.headers()['content-security-policy']).toContain("font-src 'self'");
  await expect(page.locator('html')).toHaveAttribute('data-web-fonts', '');
  const loaded = await page.evaluate(async () => {
    const latin = await document.fonts.load('16px "Golos Text"', 'ABAP');
    const russian = await document.fonts.load('600 16px "Golos Text"', 'Темы');
    const code = await document.fonts.load('16px "JetBrains Mono"', 'SELECT');
    return [latin, russian, code].every(list => list.some(font => font.status === 'loaded'));
  });
  expect(loaded).toBe(true);
  expect(new Set(fonts.map(response => new URL(response.url()).pathname))).toEqual(new Set([
    '/assets/fonts/golos-latin.woff2',
    '/assets/fonts/golos-cyrillic.woff2',
    '/assets/fonts/jetbrains-latin.woff2',
  ]));
  for (const font of fonts) {
    expect(new URL(font.url()).origin).toBe(new URL(page.url()).origin);
    expect(font.ok()).toBe(true);
    expect(font.headers()['content-type']).toMatch(/^font\/woff2/);
  }
});

test('the missing-page document returns to the selected language without storage', async ({page}) => {
  await page.setViewportSize({width:320, height:710});
  await page.emulateMedia({colorScheme:'dark'});
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new Error('Storage disabled'); }
  }));
  await page.goto('/404.html?lang=ru');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  // Check the scheme actually reported by the host. A browser can override emulation.
  const dark = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
  await expect(page.locator('body')).toHaveCSS('background-color', dark ? 'rgb(18, 27, 37)' : 'rgb(244, 246, 250)');
  await expect(page.locator('h1')).toContainText('Страница не найдена');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('link', {name:'Все темы'}).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('.subject-group')).toHaveCount(6);
});

test('the missing-page document honors an explicit theme and language choice', async ({page}) => {
  await page.emulateMedia({colorScheme:'light'});
  await page.addInitScript(() => {
    localStorage.setItem('abap-studio-theme-v1', 'dark');
    localStorage.setItem('abap-studio-language-v1', 'ru');
  });
  await page.goto('/404.html');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 27, 37)');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await page.goto('/404.html?lang=en');
  await expect(page.getByRole('link', {name:'Browse all topics'})).toHaveAttribute('href', '/?lang=en');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 27, 37)');
});
