import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';

let server: http.Server;
let baseUrl: string;
let accessToken: string;
let tenantId: string;
let createdCategoryId: string;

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
  if (createdCategoryId) {
    await prisma.category.deleteMany({ where: { id: createdCategoryId } });
  }
  await prisma.$disconnect();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('POST /api/v1/categories creates a category', async () => {
  const name = `Test-Cat-${Date.now()}`;
  const res = await fetch(`${baseUrl}/categories`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({ name }),
  });

  assert.equal(res.status, 201);
  const data = (await res.json()) as { category: { id: string; name: string } };
  assert.equal(data.category.name, name);
  createdCategoryId = data.category.id;
});

test('GET /api/v1/categories lists categories', async () => {
  const res = await fetch(`${baseUrl}/categories`, {
    headers: {
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
  });

  assert.equal(res.status, 200);
  const data = (await res.json()) as { categories: Array<{ id: string }> };
  assert.ok(data.categories.some((c) => c.id === createdCategoryId));
});

test('PATCH /api/v1/categories/:id updates a category', async () => {
  const updatedName = `Updated-Cat-${Date.now()}`;
  const res = await fetch(`${baseUrl}/categories/${createdCategoryId}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
    body: JSON.stringify({ name: updatedName }),
  });

  assert.equal(res.status, 200);
});

test('DELETE /api/v1/categories/:id deletes a category', async () => {
  const res = await fetch(`${baseUrl}/categories/${createdCategoryId}`, {
    method: 'DELETE',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId,
    },
  });

  assert.equal(res.status, 204);
  createdCategoryId = '';
});
