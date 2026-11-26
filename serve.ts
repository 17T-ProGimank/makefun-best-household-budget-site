// serve.ts — tiny static server for local testing of The Family Ledger.
//
// Serves the files in app/ (the folder next to this file) at
// http://localhost:8080 by default:
//
//   node serve.ts            # port 8080
//   node serve.ts --port 8124
//
// Standard library only, no dependencies. It answers GET and HEAD for
// files inside app/, sends the right content type for the file kinds the
// site uses, returns 404 for anything missing, and never lists a
// directory. Anything that tries to escape app/ (../ in the path) is
// rejected with 403.

import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = resolve(join(fileURLToPath(new URL('.', import.meta.url)), 'app'));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function portFromArgs(argv) {
  const flag = argv.indexOf('--port');
  if (flag !== -1 && argv[flag + 1]) {
    const n = Number(argv[flag + 1]);
    if (Number.isInteger(n) && n > 0 && n < 65536) return n;
  }
  return 8080;
}

const port = portFromArgs(process.argv.slice(2));

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  // A bare '/' is the site's front page; strip any trailing slash so
  // '/budgets/' still maps to the file it names.
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const candidate = resolve(join(siteRoot, normalize(rel)));

  // Keep every response inside app/: reject paths that climb out of it.
  if (candidate !== siteRoot && !candidate.startsWith(siteRoot + sep)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden\n');
    return;
  }

  if (!existsSync(candidate) || !statSync(candidate).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found\n');
    return;
  }

  const body = readFileSync(candidate);
  const headers = {
    'content-type': TYPES[extname(candidate).toLowerCase()] || 'application/octet-stream',
    'content-length': body.length,
    'cache-control': 'no-cache',
  };
  res.writeHead(200, headers);
  if (req.method !== 'HEAD') res.end(body);
  else res.end();
});

server.listen(port, () => {
  console.log('The Family Ledger: serving ' + siteRoot + ' at http://localhost:' + port + '/');
});
