import { Router } from 'express';
import { q } from '../db.js';
import { wrap, auth, myCompany } from '../middleware.js';

const r = Router();

// Public numbers for the landing page
r.get('/public-stats', wrap(async (req, res) => {
  const { rows } = await q(`
    SELECT (SELECT count(*)::int FROM companies) AS companies,
           (SELECT count(*)::int FROM companies WHERE verified) AS verified,
           (SELECT count(*)::int FROM requests) AS requests`);
  res.json(rows[0]);
}));

r.get('/dashboard', auth, wrap(async (req, res) => {
  const c = await myCompany(req.user.id);
  if (!c) return res.json({ company: null });
  const involved = '(from_company=$1 OR to_company=$1)';
  const [byStatus, monthly, recent, unread, network, counts] = await Promise.all([
    q(`SELECT status, count(*)::int n FROM requests WHERE ${involved} GROUP BY status`, [c.id]),
    q(`SELECT to_char(date_trunc('month',created_at),'Mon') AS month, count(*)::int AS n
       FROM requests WHERE ${involved} AND created_at > now() - interval '6 months'
       GROUP BY date_trunc('month',created_at) ORDER BY date_trunc('month',created_at)`, [c.id]),
    q(`SELECT r.id, r.title, r.status, r.updated_at, fc.name AS from_name, tc.name AS to_name
       FROM requests r JOIN companies fc ON fc.id=r.from_company JOIN companies tc ON tc.id=r.to_company
       WHERE ${involved.replace(/from_company/g, 'r.from_company').replace(/to_company/g, 'r.to_company')}
       ORDER BY r.updated_at DESC LIMIT 5`, [c.id]),
    q('SELECT count(*)::int n FROM messages WHERE to_user=$1 AND NOT read', [req.user.id]),
    q(`SELECT count(*)::int n FROM companies WHERE id<>$1`, [c.id]),
    q('SELECT count(*) FILTER (WHERE from_company=$1)::int n, count(*) FILTER (WHERE to_company=$1)::int r FROM requests', [c.id]),
  ]);
  const s = Object.fromEntries(byStatus.rows.map((x) => [x.status, x.n]));
  res.json({
    company: c, sent: counts.rows[0].n, received: counts.rows[0].r, status: s, monthly: monthly.rows, recent: recent.rows,
    unreadMessages: unread.rows[0].n, network: network.rows[0].n,
  });
}));

export default r;
