import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync, spawn } from 'node:child_process';

const PORT = 4011;
const BASE_URL = `http://127.0.0.1:${PORT}`;

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  mergeFromResponse(response) {
    const getSetCookie = response.headers.getSetCookie?.bind(response.headers);
    const setCookies = getSetCookie ? getSetCookie() : [];
    const fallback = response.headers.get('set-cookie');
    const rawCookies = setCookies.length > 0 ? setCookies : fallback ? [fallback] : [];

    for (const raw of rawCookies) {
      const [nameValue] = raw.split(';');
      const separatorIndex = nameValue.indexOf('=');
      if (separatorIndex <= 0) continue;
      const name = nameValue.slice(0, separatorIndex).trim();
      const value = nameValue.slice(separatorIndex + 1).trim();
      if (!name) continue;
      this.cookies.set(name, value);
    }
  }

  toHeader() {
    if (this.cookies.size === 0) return '';
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }
}

let serverProcess;

async function waitForServer() {
  const timeoutMs = 45_000;
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/login`);
      if (res.ok) return;
    } catch {
      // ignore and retry
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  throw new Error('Server did not become ready in time');
}

async function apiRequest(path, { method = 'GET', body, jar } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (jar) {
    const cookieHeader = jar.toHeader();
    if (cookieHeader) headers.Cookie = cookieHeader;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (jar) jar.mergeFromResponse(res);

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  return { res, json };
}

async function login(username, password) {
  const jar = new CookieJar();
  const { res, json } = await apiRequest('/api/login', {
    method: 'POST',
    body: { username, password },
    jar,
  });

  assert.equal(res.status, 200, `Login failed for ${username}: ${JSON.stringify(json)}`);
  assert.ok(jar.toHeader().includes('kosta_session='), `Session cookie missing for ${username}`);

  return { jar, user: json };
}

before(async () => {
  execSync('node Prisma/seed.js', { cwd: process.cwd(), stdio: 'inherit' });

  serverProcess = spawn('npm', ['run', 'dev', '--', '-p', String(PORT)], {
    cwd: process.cwd(),
    stdio: 'inherit',
    env: { ...process.env },
  });

  await waitForServer();
});

after(async () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill('SIGTERM');
  }
});

test('smoke: auth and session gate', async () => {
  const unauth = await apiRequest('/api/items');
  assert.equal(unauth.res.status, 401);

  const { jar } = await login('cashier', '1234');
  const authed = await apiRequest('/api/items', { jar });
  assert.equal(authed.res.status, 200);
  assert.ok(Array.isArray(authed.json));
});

test('smoke: checkout and receipt page', async () => {
  const { jar } = await login('cashier', '1234');

  const create = await apiRequest('/api/orders', {
    method: 'POST',
    jar,
    body: {
      items: [{ id: 1, name: 'Coca Cola', price: 1.5, quantity: 1, lineTotal: 1.5 }],
      total: 1.5,
      method: 'Cash',
    },
  });

  assert.equal(create.res.status, 201, JSON.stringify(create.json));
  assert.ok(typeof create.json?.id === 'number');

  const receiptRes = await fetch(`${BASE_URL}/orders/${create.json.id}`, {
    headers: { Cookie: jar.toHeader() },
  });
  assert.equal(receiptRes.status, 200);
  const html = await receiptRes.text();
  assert.ok(html.includes('Customer Receipt'));
});
