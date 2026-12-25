// A loopback-only fixture server, owned by the runner rather than a shell process.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

async function startFixture(port, handler) {
  const root = path.resolve('dist');
  // Match the static catch-all and the additional revision header on /.
  const headers = {}, rootHeaders = {};
  let rule;
  for (const line of (await fs.readFile(path.join(root, '_headers'), 'utf8')).split(/\r?\n/)) {
    if (/^\//.test(line)) rule = line.trim();
    const pair = line.match(/^\s+([\w-]+):\s*(.+)$/);
    if (pair && (rule === '/*' || rule === '/')) {
      (rule === '/' ? rootHeaders : headers)[pair[1]] = pair[2].trim();
    }
  }
  const types = {'.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.js': 'text/javascript; charset=utf-8',
    '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.png': 'image/png', '.json': 'application/json'};
  const server = http.createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (handler && pathname.startsWith('/api/')) return await handler(request, response);
      const resource = ['/coding', '/interview', '/privacy'].includes(pathname) ? pathname + '.html' : pathname;
      const file = path.resolve(root, '.' + (resource === '/' ? '/index.html' : resource));
      if (!file.startsWith(root + path.sep)) {
        response.writeHead(403).end();
        return;
      }
      const data = await fs.readFile(file);
      response.writeHead(200, {...headers, ...(pathname === '/' ? rootHeaders : {}),
        'Content-Type': types[path.extname(file)] || 'application/octet-stream'});
      response.end(request.method === 'HEAD' ? undefined : data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    async stop() {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  };
}

module.exports = async function serve() { return (await startFixture(8794)).stop; };
module.exports.startFixture = startFixture;

if (require.main === module) {
  module.exports().then(() => console.log('Studio preview at http://127.0.0.1:8794/'));
}
