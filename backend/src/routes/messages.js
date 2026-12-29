import { Router } from 'express';
import { q } from '../db.js';
import { wrap, httpError, auth, notify } from '../middleware.js';

const r = Router();
r.use(auth);

r.get('/conversations', wrap(async (req, res) => {
  const { rows } = await q(
    `WITH t AS (
       SELECT CASE WHEN from_user=$1 THEN to_user ELSE from_user END AS partner, body, created_at
       FROM messages WHERE from_user=$1 OR to_user=$1),
     last AS (SELECT DISTINCT ON (partner) partner, body, created_at FROM t ORDER BY partner, created_at DESC)
     SELECT l.partner AS user_id, c.name, l.body AS last_message, l.created_at,
       (SELECT count(*)::int FROM messages m WHERE m.from_user=l.partner AND m.to_user=$1 AND NOT m.read) AS unread
     FROM last l LEFT JOIN companies c ON c.user_id=l.partner ORDER BY l.created_at DESC`, [req.user.id]);
  res.json(rows);
}));

r.get('/thread/:userId', wrap(async (req, res) => {
  const other = Number(req.params.userId);
  const u = await q('SELECT id FROM users WHERE id=$1', [other]);
  if (!u.rows[0]) throw httpError(404, 'User not found');
  await q('UPDATE messages SET read=true WHERE from_user=$1 AND to_user=$2', [other, req.user.id]);
  const { rows } = await q(
    `SELECT * FROM messages WHERE (from_user=$1 AND to_user=$2) OR (from_user=$2 AND to_user=$1) ORDER BY created_at`,
    [req.user.id, other]);
  const c = await q('SELECT name FROM companies WHERE user_id=$1', [other]);
  res.json({ partner: { user_id: other, name: c.rows[0]?.name || 'User' }, messages: rows });
}));

r.post('/', wrap(async (req, res) => {
  const { to_user, body } = req.body || {};
  if (!to_user || !String(body || '').trim()) throw httpError(400, 'Recipient and message are required');
  if (Number(to_user) === req.user.id) throw httpError(400, 'You cannot message yourself');
  const t = await q('SELECT id FROM users WHERE id=$1', [to_user]);
  if (!t.rows[0]) throw httpError(404, 'Recipient not found');
  const { rows } = await q('INSERT INTO messages(from_user,to_user,body) VALUES($1,$2,$3) RETURNING *', [req.user.id, to_user, body.trim()]);
  const me = await q('SELECT name FROM companies WHERE user_id=$1', [req.user.id]);
  await notify(to_user, `New message from ${me.rows[0]?.name || 'a user'}`, `/messages?to=${req.user.id}`);
  res.status(201).json(rows[0]);
}));

r.get('/unread-count', wrap(async (req, res) => {
  const { rows } = await q('SELECT count(*)::int AS n FROM messages WHERE to_user=$1 AND NOT read', [req.user.id]);
  res.json(rows[0]);
}));

export default r;
