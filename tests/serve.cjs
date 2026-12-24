// A loopback-only fixture server, owned by the runner rather than a shell process.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

module.exports = async function serve() {
  const root = path.resolve('dist');
  // Production applies the generated catch-all Pages rule to static files.
  const headers = Object.fromEntries((await fs.readFile(path.join(root, '_headers'), 'utf8'))
    .split(/\r?\n/).filter(line => /^\s+[\w-]+:/.test(line))
    .map(line => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]));
  const types = {'.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.js': 'text/javascript; charset=utf-8',
    '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.png': 'image/png', '.json': 'application/json'};
  const server = http.createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const resource = ['/coding', '/interview'].includes(pathname) ? pathname + '.html' : pathname;
      const file = path.resolve(root, '.' + (resource === '/' ? '/index.html' : resource));
      if (!file.startsWith(root + path.sep)) {
        response.writeHead(403).end();
        return;
      }
      const data = await fs.readFile(file);
      response.writeHead(200, {...headers, 'Content-Type': types[path.extname(file)] || 'application/octet-stream'});
      response.end(request.method === 'HEAD' ? undefined : data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(8794, '127.0.0.1', resolve);
  });
  return async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  };
};

if (require.main === module) {
  module.exports().then(() => console.log('Studio preview at http://127.0.0.1:8794/'));
}
