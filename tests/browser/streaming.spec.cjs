const {test, expect} = require('@playwright/test');
const http = require('node:http');
const fs = require('node:fs');
const {once} = require('node:events');

test('a direct answer and its controls work before the embedded diagrams arrive', async ({page}) => {
  const html = fs.readFileSync('dist/index.html', 'utf8');
  const split = html.indexOf('<script id="diagram-data"');
  expect(split).toBeGreaterThan(0);
  const csp = fs.readFileSync('dist/_headers','utf8').match(/Content-Security-Policy: (.+)/)[1];
  let pending;
  const server = http.createServer((request, response) => {
    const {pathname} = new URL(request.url, 'http://localhost');
    if (/^\/assets\/fonts\/(?:golos-latin|golos-cyrillic|jetbrains-latin)\.woff2$/.test(pathname)) {
      response.writeHead(200, {'Content-Type':'font/woff2'}).end(fs.readFileSync('dist' + pathname));
    } else if (pathname === '/') {
      pending = response;
      response.writeHead(200, {'Content-Type':'text/html; charset=utf-8', 'Content-Security-Policy':csp});
      response.write(html.slice(0,split));
    } else {
      response.writeHead(204).end();
    }
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await page.goto('http://127.0.0.1:' + server.address().port + '/?lang=ru#q-RAP-08', {waitUntil:'commit'});
    const answer = page.locator('#answer-RAP-08');
    await expect(answer.locator('h2')).toContainText('EML');
    await expect(answer.locator('[data-pending-visual]')).toBeVisible();
    await expect(page.locator('#diagram-data')).toHaveCount(0);
    await page.locator('#zenMode').focus();
    await page.locator('#zenMode').press('Space');
    await expect(page.locator('#zenMode')).toHaveAttribute('aria-pressed','true');
    pending.end(html.slice(split));
    await page.waitForLoadState('domcontentloaded');
    await expect(answer.locator('[data-pending-visual]')).toHaveCount(0);
    await page.waitForLoadState('load');
    await expect(page).toHaveURL(/#q-RAP-08$/);
    await expect(page.locator('#zenMode')).toBeFocused();
    await answer.locator('[data-open-visual]').first().click();
    await expect(page.locator('#visualDialog')).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    if (pending && !pending.writableEnded) pending.end();
    server.closeAllConnections();
    server.close();
  }
});
