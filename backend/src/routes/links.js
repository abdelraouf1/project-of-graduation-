import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { q } from '../db.js';
import { wrap, httpError, auth, myCompany, safeUrl } from '../middleware.js';

// Private links: unguessable share URLs, optionally protected by a passcode and an expiry date.
export const linkRoutes = Router();
export const sharedRoutes = Router();

const FIELDS = `id, token, label, target_url, note, views, revoked, expires_at, last_viewed_at, created_at,
  (passcode_hash IS NOT NULL) AS protected`;

linkRoutes.use(auth);

linkRoutes.get('/', wrap(async (req, res) => {
  const { rows } = await q(`SELECT ${FIELDS} FROM private_links WHERE user_id=$1 ORDER BY created_at DESC, id DESC`, [req.user.id]);
  res.json(rows);
}));

linkRoutes.post('/', wrap(async (req, res) => {
  const b = req.body || {};
  const label = String(b.label || '').trim().slice(0, 80);
  if (!label) throw httpError(400, 'Give the link a name');
  const target = safeUrl(b.target_url);
  if (!target && !(await myCompany(req.user.id))) throw httpError(400, 'Enter the address this link should open');
  const passcode = String(b.passcode || '');
  if (passcode && passcode.length < 4) throw httpError(400, 'Passcode must be at least 4 characters');
  const days = Number(b.days) || 0;
  if (days < 0 || days > 365) throw httpError(400, 'Expiry must be between 0 and 365 days');
  const { rows } = await q(
    `INSERT INTO private_links(user_id, token, label, target_url, note, passcode_hash, expires_at)
     VALUES($1,$2,$3,$4,$5,$6, CASE WHEN $7::int > 0 THEN now() + make_interval(days => $7::int) END)
     RETURNING ${FIELDS}`,
    [req.user.id, crypto.randomBytes(24).toString('base64url'), label, target, String(b.note || '').slice(0, 500),
      passcode ? await bcrypt.hash(passcode, 10) : null, Math.floor(days)]);
  res.status(201).json(rows[0]);
}));

linkRoutes.post('/:id/revoke', wrap(async (req, res) => {
  const { rows } = await q(
    `UPDATE private_links SET revoked=$1 WHERE id=$2 AND user_id=$3 RETURNING ${FIELDS}`,
    [req.body?.revoked !== false, req.params.id, req.user.id]);
  if (!rows[0]) throw httpError(404, 'Link not found');
  res.json(rows[0]);
}));

linkRoutes.delete('/:id', wrap(async (req, res) => {
  const { rowCount } = await q('DELETE FROM private_links WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  if (!rowCount) throw httpError(404, 'Link not found');
  res.json({ ok: true });
}));

// Public: open a shared link. POST so the passcode never appears in URLs or server logs.
sharedRoutes.post('/:token', wrap(async (req, res) => {
  const { rows } = await q(
    `SELECT l.* FROM private_links l JOIN users u ON u.id=l.user_id
     WHERE l.token=$1 AND NOT l.revoked AND u.status='active' AND (l.expires_at IS NULL OR l.expires_at > now())`,
    [req.params.token]);
  const link = rows[0];
  if (!link) throw httpError(404, 'This link does not exist or is no longer active');
  if (link.passcode_hash) {
    const passcode = String(req.body?.passcode || '');
    if (!passcode) return res.json({ needsPasscode: true });
    if (!(await bcrypt.compare(passcode, link.passcode_hash))) throw httpError(401, 'Wrong passcode');
  }
  await q('UPDATE private_links SET views=views+1, last_viewed_at=now() WHERE id=$1', [link.id]);
  const c = await myCompany(link.user_id);
  res.json({
    label: link.label, note: link.note, target_url: link.target_url,
    company: c && {
      name: c.name, industry: c.industry, city: c.city, country: c.country, description: c.description,
      capabilities: c.capabilities, certifications: c.certifications, website: c.website, logo_url: c.logo_url, verified: c.verified,
    },
  });
}));
