import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1';
const args = process.argv.slice(2);
const port = args.length ? Number(args[1]) : 8000;
if (args.length && (args.length !== 2 || args[0] !== '--port' ||
    !/^\d+$/.test(args[1]) || !Number.isInteger(port) || port < 0 || port > 65535)) {
  console.error('Uso: node server.mjs [--port 8000]');
  process.exit(2);
}
const root = fileURLToPath(new URL('./web/', import.meta.url));
const stopToken = process.env.ARENA_STOP_TOKEN ?? '';
const types = new Map([
  ['.html', 'text/html'], ['.css', 'text/css'],
  ['.js', 'text/javascript'], ['.json', 'application/json']
]);

function respond(res, status, body = '', type = 'text/plain') {
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + host);
    if (url.pathname === '/__stop' && req.method === 'POST' && stopToken) {
      const supplied = Buffer.from(String(req.headers['x-arena-token'] ?? ''));
      const expected = Buffer.from(stopToken);
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return respond(res, 403);
      res.setHeader('Connection', 'close');
      res.once('finish', () => {
        server.close();
        server.closeIdleConnections();
      });
      respond(res, 200, 'Encerrando a Operação Arena.');
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return respond(res, 405);
    if (url.pathname === '/health') return respond(res, 200, JSON.stringify({ service: 'operacao-arena', pid: process.pid }), 'application/json');
    const pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    if (!/^\/[a-z0-9/_-]+\.[a-z]+$/i.test(pathname)) return respond(res, 404);
    const type = types.get(path.extname(pathname));
    if (!type) return respond(res, 404);
    const filename = path.join(root, pathname);
    const info = await stat(filename);
    if (!info.isFile()) return respond(res, 404);
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Content-Length': info.size,
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') res.end();
    else createReadStream(filename).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    if (error instanceof URIError || error.code === 'ENOENT' || error.code === 'ENOTDIR') respond(res, 404);
    else {
      console.error(error);
      respond(res, 500);
    }
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'A porta ' + port + ' está em uso.' : error.message);
  process.exitCode = 1;
  if (process.connected) process.disconnect();
});
// An instance started in the background exits if the launcher fails before saving its state.
if (process.send) {
  const closeAbandonedServer = () => server.close();
  process.once('disconnect', closeAbandonedServer);
  process.once('message', message => {
    if (message !== 'keep-running') return;
    process.off('disconnect', closeAbandonedServer);
    process.disconnect();
  });
}

server.listen(port, host, () => {
  const address = server.address();
  console.log('Operação Arena em http://' + host + ':' + address.port);
  process.send?.({ port: address.port });
});
