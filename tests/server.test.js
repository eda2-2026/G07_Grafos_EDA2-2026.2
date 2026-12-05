import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';

const execute = promisify(execFile);
const project = new URL('../', import.meta.url);

async function copyProject() {
  const directory = await mkdtemp(path.join(tmpdir(), 'arena-lifecycle-'));
  for (const entry of ['server.mjs', 'scripts/arena.mjs', 'web']) {
    await cp(fileURLToPath(new URL(entry, project)), path.join(directory, entry), { recursive: true });
  }
  return directory;
}

function launcher(directory, ...args) {
  return execute(process.execPath, ['scripts/arena.mjs', ...args], { cwd: directory, timeout: 10_000 });
}

test('portable launcher serves the full asset graph, starts once and stops cleanly', async () => {
  const directory = await copyProject();
  try {
    const first = await launcher(directory, 'up', '--port', '0');
    const origin = first.stdout.trim();
    assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
    assert.equal((await launcher(directory, 'up')).stdout.trim(), origin);
    const health = await (await fetch(origin + '/health')).json();
    assert.equal(health.service, 'operacao-arena');
    assert.ok(health.pid > 0);
    const response = await fetch(origin);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    const page = await response.text();
    assert.match(page, /Operação Arena/);
    for (const view of ['operation', 'coordination', 'scenarios', 'laboratory']) assert.ok(page.includes('id="' + view + '"'));
    const ready = [...page.matchAll(/(?:href|src)="(\/(?:styles|ui)\/[^"]+)"/g)].map(([, pathname]) => pathname);
    ready.push('/data/stadium.json', '/data/operations.json');
    const visited = new Set();
    for (const pathname of ready) {
      if (visited.has(pathname)) continue;
      visited.add(pathname);
      const asset = await fetch(origin + pathname);
      assert.equal(asset.status, 200, pathname);
      assert.equal(asset.headers.get('cache-control'), 'no-store');
      assert.equal(asset.headers.get('x-content-type-options'), 'nosniff');
      if (pathname.endsWith('.js')) {
        assert.match(asset.headers.get('content-type'), /^text\/javascript/);
        const text = await asset.text();
        for (const [, target] of text.matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) {
          ready.push(new URL(target, origin + pathname).pathname);
        }
      } else if (pathname.endsWith('.json')) {
        const data = await asset.json();
        assert.ok(data.nodes?.length || data.teams?.length);
      } else {
        assert.match(asset.headers.get('content-type'), /^text\/css/);
        assert.ok((await asset.text()).length > 30);
      }
    }
    assert.ok(visited.has('/algorithms/red-black.js') && visited.has('/model/scenarios.js'));
    const head = await fetch(origin + '/ui/main.js', { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.ok(Number(head.headers.get('content-length')) > 0);
    assert.equal(await head.text(), '');
    assert.equal((await fetch(origin + '/sem-pagina.js')).status, 404);
    assert.equal((await fetch(origin + '/', { method: 'POST' })).status, 405);
    assert.equal((await fetch(origin + '/__stop', { method: 'POST' })).status, 403);
    assert.match((await launcher(directory, 'down')).stdout, /encerrada/);
    await assert.rejects(fetch(origin + '/health', { signal: AbortSignal.timeout(1000) }));
    assert.match((await launcher(directory, 'down')).stdout, /Nenhuma instância/);
  } finally {
    await launcher(directory, 'down').catch(() => {});
    await rm(directory, { recursive: true, force: true });
  }
});

test('a port conflict leaves the existing server alone and the launcher can retry', async () => {
  const directory = await copyProject();
  const existing = createServer((_, response) => response.end('Outro servidor'));
  existing.listen(0, '127.0.0.1');
  await once(existing, 'listening');
  const { port } = existing.address();
  try {
    await assert.rejects(launcher(directory, 'up', '--port', 'texto'), { code: 1 });
    await assert.rejects(launcher(directory, 'up', '--port', String(port)),
      error => error.code === 1 && error.stderr.includes('Falha ao abrir a porta'));
    assert.equal(await (await fetch('http://127.0.0.1:' + port)).text(), 'Outro servidor');
    assert.match((await launcher(directory, 'up', '--port', '0')).stdout, /127\.0\.0\.1/);
  } finally {
    existing.close();
    await launcher(directory, 'down').catch(() => {});
    await rm(directory, { recursive: true, force: true });
  }
});

test('the foreground server works directly with Node and exits on interruption', async () => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('server.mjs', project)), '--port', '0'], {
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: { ...process.env, ARENA_STOP_TOKEN: '' }
  });
  const closed = once(child, 'close');
  try {
    const [output] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) });
    const address = output.toString('utf8').match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    assert.ok(address);
    const page = await fetch(address);
    assert.match(await page.text(), /Mapa operacional/);
    assert.equal((await fetch(address + '/__stop', { method: 'POST' })).status, 405);
    child.kill();
    await closed;
    await assert.rejects(fetch(address + '/health', { signal: AbortSignal.timeout(1000) }));
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await closed;
  }
});
