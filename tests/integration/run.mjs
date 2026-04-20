import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync, spawn } from 'node:child_process';

const PORT = 4010;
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

test('auth/session protection', async () => {
  const unauth = await apiRequest('/api/items');
  assert.equal(unauth.res.status, 401);

  const { jar } = await login('cashier', '1234');
  const authed = await apiRequest('/api/items', { jar });
  assert.equal(authed.res.status, 200);
  assert.ok(Array.isArray(authed.json));
});

test('cashier checkout creates order and receipt page opens', async () => {
  const { jar } = await login('cashier', '1234');

  const create = await apiRequest('/api/orders', {
    method: 'POST',
    jar,
    body: {
      items: [
        { id: 1, name: 'Coca Cola', price: 1.5, quantity: 2, lineTotal: 3.0 },
        { id: 2, name: 'Potato Chips', price: 2.0, quantity: 1, lineTotal: 2.0 },
      ],
      total: 5.0,
      method: 'Cash',
    },
  });

  assert.equal(create.res.status, 201, JSON.stringify(create.json));
  assert.ok(typeof create.json?.id === 'number');

  const receiptRes = await fetch(`${BASE_URL}/orders/${create.json.id}`, {
    headers: { Cookie: jar.toHeader() },
  });
  assert.equal(receiptRes.status, 200);
  const receiptHtml = await receiptRes.text();
  assert.ok(receiptHtml.includes('Customer Receipt'));
});

test('void/refund transitions enforce reason and status', async () => {
  const cashier = await login('cashier', '1234');
  const admin = await login('admin', '1234');

  const createdForVoid = await apiRequest('/api/orders', {
    method: 'POST',
    jar: cashier.jar,
    body: {
      items: [{ id: 1, name: 'Coca Cola', price: 1.5, quantity: 1, lineTotal: 1.5 }],
      total: 1.5,
      method: 'Cash',
    },
  });
  assert.equal(createdForVoid.res.status, 201);
  const voidOrderId = createdForVoid.json.id;

  const voidMissingReason = await apiRequest(`/api/orders/${voidOrderId}/void`, {
    method: 'POST',
    jar: cashier.jar,
    body: {},
  });
  assert.equal(voidMissingReason.res.status, 400);

  const voidOk = await apiRequest(`/api/orders/${voidOrderId}/void`, {
    method: 'POST',
    jar: cashier.jar,
    body: { note: 'Cashier canceled duplicate bill' },
  });
  assert.equal(voidOk.res.status, 200);

  const refundOnVoided = await apiRequest(`/api/orders/${voidOrderId}/refund`, {
    method: 'POST',
    jar: admin.jar,
    body: { note: 'Attempting invalid transition' },
  });
  assert.equal(refundOnVoided.res.status, 400);

  const createdForRefund = await apiRequest('/api/orders', {
    method: 'POST',
    jar: admin.jar,
    body: {
      items: [{ id: 2, name: 'Potato Chips', price: 2.0, quantity: 2, lineTotal: 4.0 }],
      total: 4.0,
      method: 'Card',
    },
  });
  assert.equal(createdForRefund.res.status, 201);
  const refundOrderId = createdForRefund.json.id;

  const refundMissingReason = await apiRequest(`/api/orders/${refundOrderId}/refund`, {
    method: 'POST',
    jar: admin.jar,
    body: {},
  });
  assert.equal(refundMissingReason.res.status, 400);

  const refundOk = await apiRequest(`/api/orders/${refundOrderId}/refund`, {
    method: 'POST',
    jar: admin.jar,
    body: { note: 'Customer returned sealed item' },
  });
  assert.equal(refundOk.res.status, 200);

  const refundAgain = await apiRequest(`/api/orders/${refundOrderId}/refund`, {
    method: 'POST',
    jar: admin.jar,
    body: { note: 'Should fail now' },
  });
  assert.equal(refundAgain.res.status, 400);
});

test('PO receive updates stock', async () => {
  const admin = await login('admin', '1234');

  const suppliers = await apiRequest('/api/suppliers', { jar: admin.jar });
  assert.equal(suppliers.res.status, 200);
  assert.ok(Array.isArray(suppliers.json) && suppliers.json.length > 0);

  const products = await apiRequest('/api/products', { jar: admin.jar });
  assert.equal(products.res.status, 200);
  assert.ok(Array.isArray(products.json) && products.json.length > 0);

  const targetProduct = products.json[0];
  const stockBefore = Number(targetProduct.stock);
  const qty = 3;

  const poCreate = await apiRequest('/api/purchase-orders', {
    method: 'POST',
    jar: admin.jar,
    body: {
      supplierId: suppliers.json[0].id,
      status: 'pending',
      lines: [
        {
          productId: targetProduct.id,
          quantity: qty,
          unitCost: Number(targetProduct.cost ?? 1),
        },
      ],
    },
  });

  assert.equal(poCreate.res.status, 201, JSON.stringify(poCreate.json));
  const poId = poCreate.json.id;

  const receive = await apiRequest(`/api/purchase-orders/${poId}/receive`, {
    method: 'POST',
    jar: admin.jar,
  });
  assert.equal(receive.res.status, 200, JSON.stringify(receive.json));

  const updatedProduct = await apiRequest(`/api/products/${targetProduct.id}`, { jar: admin.jar });
  assert.equal(updatedProduct.res.status, 200);
  assert.equal(Number(updatedProduct.json.stock), stockBefore + qty);
});
