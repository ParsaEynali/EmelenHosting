import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config/env.js';
import { query } from './database/pool.js';
import { errorHandler, notFound } from './middleware/error.js';
import { logger } from './middleware/logger.js';
import { rateLimit } from './middleware/rateLimit.js';
import { adminRouter } from './routes/admin.js';
import { accountRouter } from './routes/account.js';
import { authRouter } from './routes/auth.js';
import { catalogRouter } from './routes/catalog.js';
import { paymentsRouter } from './routes/payments.js';
import { serviceControlRouter } from './routes/serviceControl.js';
import { adminBotsRouter, publicBotsRouter } from './routes/bots.js';
import { HttpError } from './utils/http.js';

export const app = express();

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || config.corsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new HttpError(403, 'این مبدا برای اتصال به API مجاز نیست', 'CORS_DENIED'));
  },
}));
app.use(express.json({ limit: '100kb' }));
app.use(logger);

app.get('/api/health', async (_req, res) => {
  await query('SELECT 1');
  res.json({ status: 'ok', database: 'connected' });
});

app.use('/api', rateLimit(100));
app.use('/api/auth', authRouter);
app.use('/api', catalogRouter);
app.use('/api/account', accountRouter);
app.use('/api/account/payments', paymentsRouter);
app.use('/api/service-control', serviceControlRouter);
app.use('/api/admin/bots', adminBotsRouter);
app.use('/api/public', publicBotsRouter);
app.use('/api/admin', adminRouter);

app.use(notFound);
app.use(errorHandler);
