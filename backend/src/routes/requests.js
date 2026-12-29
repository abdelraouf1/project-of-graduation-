import { Router } from 'express';
import { q } from '../db.js';
import { wrap, httpError, auth, myCompany, notify } from '../middleware.js';

const r = Router();
r.use(auth);

const SELECT = `SELECT r.*, fc.name AS from_name, tc.name AS to_name, fc.user_id AS from_user, tc.user_id AS to_user
  FROM requests r JOIN companies fc ON fc.id=r.from_company JOIN companies tc ON tc.id=r.to_company`;

async function needCompany(userId) {
  const c = await myCompany(userId);
  if (!c) throw httpError(403, 'Only companies can use requests');
  return c;
}

r.get('/', wrap(async (req, res) => {
  const c = await needCompany(req.user.id);
  const col = req.query.box === 'received' ? 'r.to_company' : 'r.from_company';
  const { rows } = await q(`${SELECT} WHERE ${col}=$1 ORDER BY r.updated_at DESC`, [c.id]);
  res.json(rows);
}));

r.post('/', wrap(async (req, res) => {
  const c = await needCompany(req.user.id);
  const { to_company, title, message = '' } = req.body || {};
  if (!to_company || !title) throw httpError(400, 'Recipient and title are required');
  if (Number(to_company) === c.id) throw httpError(400, 'You cannot send a request to yourself');
  const t = await q('SELECT user_id, name FROM companies WHERE id=$1', [to_company]);
  if (!t.rows[0]) throw httpError(404, 'Recipient not found');
  const { rows } = await q(
    'INSERT INTO requests(from_company,to_company,title,message) VALUES($1,$2,$3,$4) RETURNING *', [c.id, to_company, title, message]);
  await notify(t.rows[0].user_id, `New collaboration request from ${c.name}: ${title}`, '/requests?box=received');
  res.status(201).json(rows[0]);
}));

// Receiver answers with a proposal
r.post('/:id/proposal', wrap(async (req, res) => {
  const c = await needCompany(req.user.id);
  const { proposal, price } = req.body || {};
  if (!proposal) throw httpError(400, 'Proposal text is required');
  if (price && !(Number(price) >= 0)) throw httpError(400, 'Price must be a positive number');
  const { rows } = await q(
    `UPDATE requests SET status='proposal', proposal=$1, proposal_price=$2, updated_at=now()
     WHERE id=$3 AND to_company=$4 AND status='pending' RETURNING *`, [proposal, price || null, req.params.id, c.id]);
  if (!rows[0]) throw httpError(409, 'Request not found or not pending');
  const f = await q('SELECT user_id FROM companies WHERE id=$1', [rows[0].from_company]);
  await notify(f.rows[0].user_id, `${c.name} sent a proposal for "${rows[0].title}"`, '/requests?box=sent');
  res.json(rows[0]);
}));

// Receiver can decline a pending request; sender accepts or declines a proposal
r.post('/:id/decision', wrap(async (req, res) => {
  const c = await needCompany(req.user.id);
  const d = req.body?.decision;
  if (!['accepted', 'declined'].includes(d)) throw httpError(400, 'Decision must be accepted or declined');
  const cur = (await q('SELECT * FROM requests WHERE id=$1', [req.params.id])).rows[0];
  if (!cur) throw httpError(404, 'Request not found');
  const senderOk = cur.from_company === c.id && cur.status === 'proposal';
  const receiverOk = cur.to_company === c.id && cur.status === 'pending' && d === 'declined';
  if (!senderOk && !receiverOk) throw httpError(403, 'You cannot make this decision now');
  const { rows } = await q('UPDATE requests SET status=$1, updated_at=now() WHERE id=$2 RETURNING *', [d, cur.id]);
  const otherId = senderOk ? cur.to_company : cur.from_company;
  const o = await q('SELECT user_id FROM companies WHERE id=$1', [otherId]);
  await notify(o.rows[0].user_id, `${c.name} ${d} "${cur.title}"`, senderOk ? '/requests?box=received' : '/requests?box=sent');
  res.json(rows[0]);
}));

export default r;
