import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

let server: http.Server;
let baseUrl: string;
let accessToken: string;
let tenantId: string;
let fromWarehouseId: string;
let toWarehouseId: string;
let productId: string;
let createdTransferId: string;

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

  const loginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@shop.com', password: 'password123' }),
  });
  assert.equal(loginRes.status, 200);
  accessToken = ((await loginRes.json()) as { accessToken: string }).accessToken;

  const statusRes = await fetch(`${baseUrl}/onboarding/status`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  tenantId = ((await statusRes.json()) as { tenant: { id: string } }).tenant.id;

  const whRes = await fetch(`${baseUrl}/warehouses`, {
    headers: { authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId },
  });
  const whData = (await whRes.json()) as { warehouses: Array<{ id: string }> };
  fromWarehouseId = whData.warehouses[0].id;
  toWarehouseId = whData.warehouses[1].id;

  const prodRes = await fetch(`${baseUrl}/products`, {
    headers: { authorization: `Bearer ${accessToken}`, 'x-tenant-id': tenantId },
  });
  const prodData = (await prodRes.json()) as { products: Array<{ id: string }> };
  productId = prodData.products[0].id;
});

test.after(async () => {
  if (createdTransferId) {
    await prisma.stockTransfer.deleteMany({ where: { id: createdTransferId } });
  }
  await prisma.$disconnect();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('POST /api/v1/stock-transfers creates a transfer', async () => {
  const res = await fetch(`${baseUrl}/stock-transfers`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({
      fromWarehouseId,
      toWarehouseId,
      productId,
      quantity: 5,
      notes: 'Integration test transfer',
    }),
  });
  assert.equal(res.status, 201);
  const data = (await res.json()) as { transfer: { id: string; status: string; quantity: number } };
  assert.equal(data.transfer.status, 'pending');
  assert.equal(data.transfer.quantity, 5);
  createdTransferId = data.transfer.id;
});

test('PATCH /api/v1/stock-transfers/:id/status completes the transfer', async () => {
  const res = await fetch(`${baseUrl}/stock-transfers/${createdTransferId}/status`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({ status: 'completed' }),
  });
  assert.equal(res.status, 200);
});

test('DELETE /api/v1/stock-transfers/:id deletes the transfer', async () => {
  const res = await fetch(`${baseUrl}/stock-transfers/${createdTransferId}`, {
    method: 'DELETE',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
  });
  assert.equal(res.status, 204);
  createdTransferId = '';
});
