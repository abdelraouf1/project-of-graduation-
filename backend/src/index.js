import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { init } from './init.js';
import authRoutes from './routes/auth.js';
import companyRoutes from './routes/companies.js';
import requestRoutes from './routes/requests.js';
import messageRoutes from './routes/messages.js';
import notificationRoutes from './routes/notifications.js';
import dashboardRoutes from './routes/dashboard.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';
import { linkRoutes, sharedRoutes } from './routes/links.js';

if (!process.env.JWT_SECRET) { console.error('JWT_SECRET is required'); process.exit(1); }

const app = express();
// Behind nginx: trust one proxy hop so rate limits apply per visitor, not per proxy
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
// Limit only password attempts; /auth/me runs on every page load
app.use(['/api/auth/login', '/api/auth/register'], rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
app.use('/api/auth', authRoutes);
app.use('/api/links', linkRoutes);
app.use('/api/shared', rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }), sharedRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', rateLimit({ windowMs: 60 * 1000, max: 30 }), aiRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', dashboardRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  // Bad ids or numbers from the URL/body are client errors, not server crashes
  if (err.code === '22P02' || err.code === '22003') return res.status(400).json({ error: 'Invalid value' });
  if (err.code === '23503') return res.status(404).json({ error: 'Related record not found' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error' });
});

await init();
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on ${port}`));
