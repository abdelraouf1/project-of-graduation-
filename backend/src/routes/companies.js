import { Router } from 'express';
import { q } from '../db.js';
import { wrap, httpError, auth, myCompany, safeUrl } from '../middleware.js';

const r = Router();
const BASE = `SELECT c.*, u.role FROM companies c JOIN users u ON u.id=c.user_id`;
const toList = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => s.trim()).filter(Boolean);

r.get('/', auth, wrap(async (req, res) => {
  const { q: term, role, industry, city, verified } = req.query;
  const where = [`u.status='active'`, `u.role<>'admin'`];
  const p = [];
  if (term) {
    p.push(`%${term}%`);
    const i = p.length;
    where.push(`(c.name ILIKE $${i} OR c.description ILIKE $${i} OR c.industry ILIKE $${i} OR array_to_string(c.capabilities,' ') ILIKE $${i})`);
  }
  if (role) { p.push(role); where.push(`u.role=$${p.length}`); }
  if (industry) { p.push(`%${industry}%`); where.push(`c.industry ILIKE $${p.length}`); }
  if (city) { p.push(`%${city}%`); where.push(`c.city ILIKE $${p.length}`); }
  if (verified === 'true') where.push('c.verified=true');
  const { rows } = await q(`${BASE} WHERE ${where.join(' AND ')} ORDER BY c.verified DESC, c.name`, p);
  res.json(rows);
}));

r.put('/me', auth, wrap(async (req, res) => {
  const c = await myCompany(req.user.id);
  if (!c) throw httpError(400, 'No company profile for this account');
  const b = req.body || {};
  const website = b.website == null ? c.website : safeUrl(b.website);
  // Photos may be a bundled /media/ file or a web address
  const logo = b.logo_url == null ? c.logo_url : /^\/(?!\/)/.test(b.logo_url) ? b.logo_url : safeUrl(b.logo_url);
  const { rows } = await q(
    `UPDATE companies SET name=$1, industry=$2, city=$3, country=$4, description=$5, capabilities=$6,
       certifications=$7, website=$8, logo_url=$9 WHERE id=$10 RETURNING *`,
    [b.name ?? c.name, b.industry ?? c.industry, b.city ?? c.city, b.country ?? c.country, b.description ?? c.description,
      b.capabilities ? toList(b.capabilities) : c.capabilities, b.certifications ?? c.certifications,
      website, logo, c.id]);
  res.json(rows[0]);
}));

r.get('/:id', auth, wrap(async (req, res) => {
  const { rows } = await q(`${BASE} WHERE c.id=$1`, [req.params.id]);
  if (!rows[0]) throw httpError(404, 'Company not found');
  res.json(rows[0]);
}));

r.post('/:id/report', auth, wrap(async (req, res) => {
  const reason = String(req.body?.reason || '').trim();
  if (reason.length < 5) throw httpError(400, 'Please describe the problem');
  await q('INSERT INTO reports(company_id, reporter_id, reason) VALUES($1,$2,$3)', [req.params.id, req.user.id, reason]);
  res.status(201).json({ ok: true });
}));

export default r;
