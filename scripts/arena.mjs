import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, open, readFile, unlink, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const runtime = new URL('../.runtime/', import.meta.url);
const statePath = new URL('instance.json', runtime);
const lockPath = new URL('command.lock', runtime);
const serverPath = fileURLToPath(new URL('../server.mjs', import.meta.url));
const baseURL = port => 'http://127.0.0.1:' + port;

async function locked(action) {
  await mkdir(runtime, { recursive: true });
  let lock;
  try {
    lock = await open(lockPath, 'wx', 0o600);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw new Error('Já existe um comando de início ou parada em andamento.');
  }
  try {
    await action();
  } finally {
    await lock.close();
    await unlink(lockPath);
  }
}

async function readInstance() {
  try {
    const instance = JSON.parse(await readFile(statePath, 'utf8'));
    if (!Number.isInteger(instance.pid) || instance.pid < 1 || !Number.isInteger(instance.port) ||
        instance.port < 1 || instance.port > 65535 || !/^[0-9a-f]{64}$/i.test(instance.token)) {
      throw new Error('Dados de execução inválidos em .runtime/instance.json.');
    }
    return instance;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function isRunning(instance) {
  try {
    const response = await fetch(baseURL(instance.port) + '/health', {
      redirect: 'error', signal: AbortSignal.timeout(700)
    });
    if (!response.ok) return false;
    const { service, pid } = await response.json();
    return service === 'operacao-arena' && pid === instance.pid;
  } catch {
    return false;
  }
}

function processExists(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code !== 'ESRCH';
  }
}

function waitForPort(child, requestedPort) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => done(new Error('O servidor demorou a iniciar. Consulte .runtime/server.log.')), 5000);
    const onMessage = ({ port }) => done(null, port);
    const onExit = () => done(new Error('Falha ao abrir a porta ' + requestedPort + '. Consulte .runtime/server.log.'));
    function done(error, port) {
      clearTimeout(timeout);
      child.off('message', onMessage);
      child.off('exit', onExit);
      if (error) reject(error);
      else resolve(port);
    }
    child.once('message', onMessage);
    child.once('exit', onExit);
    child.once('error', done);
  });
}

async function up(port) {
  const previous = await readInstance();
  if (previous && await isRunning(previous)) {
    console.log(baseURL(previous.port));
    return;
  }
  if (previous && processExists(previous.pid)) {
    throw new Error('O processo registrado está sem resposta. Consulte .runtime/server.log.');
  }
  if (previous) await unlink(statePath);

  const token = randomBytes(32).toString('hex');
  const log = await open(new URL('server.log', runtime), 'a');
  let child;
  try {
    child = fork(serverPath, ['--port', String(port)], {
      detached: true, windowsHide: true, execArgv: [],
      env: { ...process.env, ARENA_STOP_TOKEN: token }, stdio: ['ignore', log.fd, log.fd, 'ipc']
    });
    const actualPort = await waitForPort(child, port);
    await writeFile(statePath, JSON.stringify({ pid: child.pid, port: actualPort, token }), { mode: 0o600 });
    await new Promise((resolve, reject) => child.send('keep-running', error => error ? reject(error) : resolve()));
    child.unref();
    console.log(baseURL(actualPort));
  } catch (error) {
    if (child?.connected) child.disconnect();
    throw error;
  } finally {
    await log.close();
  }
}

async function down() {
  const instance = await readInstance();
  if (!instance) {
    console.log('Nenhuma instância gerenciada está ativa.');
    return;
  }
  if (await isRunning(instance)) {
    const response = await fetch(baseURL(instance.port) + '/__stop', {
      method: 'POST', headers: { 'x-arena-token': instance.token },
      redirect: 'error', signal: AbortSignal.timeout(3000)
    });
    await response.text();
    if (!response.ok) throw new Error('O servidor recusou o encerramento.');
    for (let attempt = 0; attempt < 15 && await isRunning(instance); attempt++) await delay(100);
    if (await isRunning(instance)) throw new Error('O servidor ainda está encerrando. Tente novamente.');
  } else if (processExists(instance.pid)) {
    throw new Error('O processo registrado não responde como Operação Arena.');
  }
  await unlink(statePath);
  console.log('Operação Arena encerrada.');
}

const [command, option, value, ...extra] = process.argv.slice(2);
const port = value === undefined ? 8000 : Number(value);
const validUp = command === 'up' && (option === undefined || option === '--port' &&
  /^\d+$/.test(value) && Number.isInteger(port) && port >= 0 && port <= 65535 && extra.length === 0);
try {
  if (validUp) await locked(() => up(port));
  else if (command === 'down' && option === undefined) await locked(down);
  else throw new Error('Uso: node scripts/arena.mjs up [--port 8000] | down');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
