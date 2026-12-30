import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { authRouter } from './modules/auth/auth.routes.js';
import { onboardingRouter } from './modules/onboarding/onboarding.routes.js';
import { productsRouter } from './modules/products/products.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { warehousesRouter } from './modules/warehouses/warehouses.routes.js';
import { inventoryRouter } from './modules/inventory/inventory.routes.js';
import { stockTransfersRouter } from './modules/stock-transfers/stock-transfers.routes.js';
import { stockAdjustmentsRouter } from './modules/stock-adjustments/stock-adjustments.routes.js';
import { salesRouter } from './modules/sales/sales.routes.js';
import { purchasesRouter } from './modules/purchases/purchases.routes.js';
import { customersRouter } from './modules/customers/customers.routes.js';
import { suppliersRouter } from './modules/suppliers/suppliers.routes.js';
import { branchesRouter } from './modules/branches/branches.routes.js';
import { employeesRouter } from './modules/employees/employees.routes.js';
import { rolesRouter } from './modules/roles/roles.routes.js';
import { taxRouter } from './modules/tax/tax.routes.js';
import { billingRouter } from './modules/billing/billing.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';

dotenv.config();

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5000')
  .split(',')
  .map((o) => o.trim());

app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => ['/refresh', '/logout', '/me'].includes(req.path),
  message: { message: 'Too many authentication attempts, please try again later.' },
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'backend' });
});

app.use('/api/v1/auth', authLimiter, authRouter);
app.use('/api/v1/onboarding', onboardingRouter);
app.use('/api/v1/products', productsRouter);
app.use('/api/v1/categories', categoriesRouter);
app.use('/api/v1/warehouses', warehousesRouter);
app.use('/api/v1/inventory', inventoryRouter);
app.use('/api/v1/stock-transfers', stockTransfersRouter);
app.use('/api/v1/stock-adjustments', stockAdjustmentsRouter);
app.use('/api/v1/sales', salesRouter);
app.use('/api/v1/purchases', purchasesRouter);
app.use('/api/v1/customers', customersRouter);
app.use('/api/v1/suppliers', suppliersRouter);
app.use('/api/v1/branches', branchesRouter);
app.use('/api/v1/employees', employeesRouter);
app.use('/api/v1/roles', rolesRouter);
app.use('/api/v1/tax', taxRouter);
app.use('/api/v1/billing', billingRouter);
app.use('/api/v1/notifications', notificationsRouter);

export default app;
