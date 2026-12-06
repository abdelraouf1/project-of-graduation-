import { Router } from 'express';
import { q } from '../db.js';
import { wrap, httpError, auth, requireRole, notify } from '../middleware.js';

const r = Router();
r.use(auth, requireRole('admin'));

r.get('/stats', wrap(async (req, res) => {
  const one = async (sql) => (await q(sql)).rows[0].n;
  res.json({
    users: await one(`SELECT count(*)::int n FROM users WHERE role<>'admin'`),
    suspended: await one(`SELECT count(*)::int n FROM users WHERE status='suspended'`),
    companies: await one('SELECT count(*)::int n FROM companies'),
    verified: await one('SELECT count(*)::int n FROM companies WHERE verified'),
    requests: await one('SELECT count(*)::int n FROM requests'),
    messages: await one('SELECT count(*)::int n FROM messages'),
    openReports: await one('SELECT count(*)::int n FROM reports WHERE NOT resolved'),
  });
}));

r.get('/users', wrap(async (req, res) => {
  const { rows } = await q(
    `SELECT u.id, u.email, u.role, u.status, u.created_at, c.id AS company_id, c.name, c.verified
     FROM users u LEFT JOIN companies c ON c.user_id=u.id WHERE u.role<>'admin' ORDER BY u.created_at DESC`);
  res.json(rows);
}));

r.post('/users/:id/status', wrap(async (req, res) => {
  const s = req.body?.status;
  if (!['active', 'suspended'].includes(s)) throw httpError(400, 'Invalid status');
  const { rows } = await q(`UPDATE users SET status=$1 WHERE id=$2 AND role<>'admin' RETURNING id,status`, [s, req.params.id]);
  if (!rows[0]) throw httpError(404, 'User not found');
  res.json(rows[0]);
}));

r.post('/companies/:id/verify', wrap(async (req, res) => {
  const v = !!req.body?.verified;
  const { rows } = await q('UPDATE companies SET verified=$1 WHERE id=$2 RETURNING id,user_id,name,verified', [v, req.params.id]);
  if (!rows[0]) throw httpError(404, 'Company not found');
  if (v) await notify(rows[0].user_id, 'Your company has been verified by the admin team.', '/profile');
  res.json(rows[0]);
}));

r.get('/reports', wrap(async (req, res) => {
  const { rows } = await q(
    `SELECT rp.*, c.name AS company_name, u.email AS reporter_email FROM reports rp
     JOIN companies c ON c.id=rp.company_id JOIN users u ON u.id=rp.reporter_id ORDER BY rp.resolved, rp.created_at DESC`);
  res.json(rows);
}));

r.post('/reports/:id/resolve', wrap(async (req, res) => {
  await q('UPDATE reports SET resolved=true WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

export default r;
