import jwt from 'jsonwebtoken';
import { q } from './db.js';

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const httpError = (status, message) => Object.assign(new Error(message), { status });

export const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

export const auth = wrap(async (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) throw httpError(401, 'Authentication required');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { throw httpError(401, 'Invalid or expired token'); }
  const { rows } = await q('SELECT id, email, role, status FROM users WHERE id=$1', [payload.id]);
  if (!rows[0]) throw httpError(401, 'User not found');
  if (rows[0].status !== 'active') throw httpError(403, 'Account suspended');
  req.user = rows[0];
  next();
});

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(httpError(403, 'Forbidden'));

// Returns a safe absolute http(s) URL, '' when empty, and rejects anything else (javascript:, data:, ...)
export function safeUrl(value) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`); }
  catch { throw httpError(400, 'Invalid link'); }
  if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) throw httpError(400, 'Invalid link');
  return u.href;
}

export async function myCompany(userId) {
  const { rows } = await q('SELECT * FROM companies WHERE user_id=$1', [userId]);
  return rows[0] || null;
}

export async function notify(userId, text, link = null) {
  await q('INSERT INTO notifications(user_id, text, link) VALUES($1,$2,$3)', [userId, text, link]);
}
