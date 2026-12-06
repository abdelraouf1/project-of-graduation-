import { Router } from 'express';
import { q } from '../db.js';
import { wrap, auth } from '../middleware.js';

const r = Router();
r.use(auth);

r.get('/', wrap(async (req, res) => {
  const { rows } = await q('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30', [req.user.id]);
  res.json({ items: rows, unread: rows.filter((n) => !n.read).length });
}));

r.post('/read-all', wrap(async (req, res) => {
  await q('UPDATE notifications SET read=true WHERE user_id=$1', [req.user.id]);
  res.json({ ok: true });
}));

export default r;
