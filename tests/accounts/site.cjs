// Loopback-only integration fixture. A fresh worker and isolated D1 live for one browser test.
const { startFixture } = require('../serve.cjs');
const { createWorker } = require('./worker.cjs');

async function accountSite() {
  let worker;
  const site = await startFixture(0, async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const headers = { ...req.headers };
    for (const key of ['host','connection','content-length','accept-encoding','transfer-encoding']) delete headers[key];
    const response = await worker.mf.dispatchFetch(site.origin + req.url, {
      method: req.method, headers, redirect: 'manual', body: chunks.length ? Buffer.concat(chunks) : undefined
    });
    const output = Object.fromEntries(response.headers);
    delete output['content-encoding'];
    delete output['content-length'];
    const cookies = response.headers.getSetCookie();
    if (cookies.length) output['set-cookie'] = cookies;
    res.writeHead(response.status, output);
    res.end(Buffer.from(await response.arrayBuffer()));
  });
  try { worker = await createWorker(site.origin, true); }
  catch (error) { await site.stop(); throw error; }
  async function attach(page) {
    await page.route('https://**', route => route.abort('blockedbyclient'));
    await page.route('https://github.com/login/oauth/authorize**', async route => {
      const state = new URL(route.request().url()).searchParams.get('state');
      // A tiny local response navigates like an identity provider after consent.
      // Playwright's WebKit interception cannot synthesize a 302 response.
      const callback = site.origin + '/api/auth/callback/github?code=fixture&amp;state=' + encodeURIComponent(state);
      await route.fulfill({ status: 200, contentType: 'text/html',
        body: '<!doctype html><meta http-equiv="refresh" content="0;url=' + callback + '">' });
    });
  }
  async function stop() {
    await site.stop();
    await worker.mf.dispose();
  }
  return { origin: site.origin, attach, stop, ...worker };
}

module.exports = { accountSite };
