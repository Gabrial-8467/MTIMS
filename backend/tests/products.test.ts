import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

let server: http.Server;
let baseUrl: string;
let accessToken: string;
let tenantId: string;
let createdProductId: string;

test.before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
      }
      resolve();
    });
  });

  // Login as seeded user
  const loginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@shop.com', password: 'password123' }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = (await loginRes.json()) as { accessToken: string };
  accessToken = loginData.accessToken;

  const statusRes = await fetch(`${baseUrl}/onboarding/status`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  assert.equal(statusRes.status, 200);
  const statusData = (await statusRes.json()) as { tenant: { id: string } };
  tenantId = statusData.tenant.id;
});

test.after(async () => {
  if (createdProductId) {
    await prisma.product.deleteMany({ where: { id: createdProductId } });
  }
  await prisma.$disconnect();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('POST /api/v1/products creates a new product', async () => {
  const sku = `TEST-${Date.now()}`;
  const res = await fetch(`${baseUrl}/products`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({
      name: 'Test Mechanical Keyboard',
      sku,
      unit: 'Pcs',
      costPrice: 40,
      sellingPrice: 65,
      stock: 15,
      minStock: 5,
    }),
  });

  assert.equal(res.status, 201);
  const data = (await res.json()) as { product: { id: string; name: string; sku: string } };
  assert.equal(data.product.name, 'Test Mechanical Keyboard');
  assert.equal(data.product.sku, sku);
  createdProductId = data.product.id;
});

test('PATCH /api/v1/products/:id updates the product', async () => {
  const res = await fetch(`${baseUrl}/products/${createdProductId}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({
      name: 'Updated Mechanical Keyboard',
      sellingPrice: 70,
      stock: 20,
    }),
  });

  assert.equal(res.status, 200);
  const data = (await res.json()) as {
    product: { id: string; name: string; sellingPrice: number; stock: number };
  };
  assert.equal(data.product.name, 'Updated Mechanical Keyboard');
  assert.equal(data.product.sellingPrice, 70);
  assert.equal(data.product.stock, 20);
});

test('PATCH /api/v1/products/:id adjusts stock quantity only', async () => {
  const resZero = await fetch(`${baseUrl}/products/${createdProductId}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({ stock: 0 }),
  });
  assert.equal(resZero.status, 200);
  const zeroData = (await resZero.json()) as { product: { stock: number } };
  assert.equal(zeroData.product.stock, 0);

  const resRestock = await fetch(`${baseUrl}/products/${createdProductId}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({ stock: 35 }),
  });
  assert.equal(resRestock.status, 200);
  const restockData = (await resRestock.json()) as { product: { stock: number } };
  assert.equal(restockData.product.stock, 35);
});
