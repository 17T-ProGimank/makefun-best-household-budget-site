// Tiny static server for local testing of The Family Ledger.
//
//   node serve.ts            -> http://localhost:8080/  (app/ at the root)
//   PORT=9000 node serve.ts  -> http://localhost:9000/
//
// GET and HEAD only; correct content types; 404 for a missing file and 403
// for a path that escapes app/. Node 22, standard library only.

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_ROOT = resolve(join(fileURLToPath(new URL('.', import.meta.url)), 'app'));
const PORT = Number(process.env.PORT ?? 8080);

const TYPES: Record<string, string> = {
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
};

const server = createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed\n');
    return;
  }
  const rawPath = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const rel = normalize(rawPath === '/' ? 'index.html' : rawPath.replace(/^\//, ''));
  const file = resolve(join(APP_ROOT, rel));
  if (file !== APP_ROOT && !file.startsWith(APP_ROOT + sep)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Forbidden\n');
    return;
  }
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found\n');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream' });
  if (req.method === 'GET') createReadStream(file).pipe(res);
  else res.end();
});

server.listen(PORT, () => {
  console.log(`The Family Ledger serving app/ at http://localhost:${PORT}/`);
});
