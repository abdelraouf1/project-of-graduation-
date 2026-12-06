import { Router } from 'express';
import { q } from '../db.js';
import { wrap, httpError, auth, myCompany } from '../middleware.js';

const r = Router();
r.use(auth);

const STOP = new Set('the and for with from that this need needs looking want have has our are can who any per month year supplier factory company'.split(' '));
const tokens = (s) => String(s || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !STOP.has(w));

// Optional LLM call. Returns null when no API key is set or the call fails,
// so every AI feature keeps working offline with the local engine below.
async function llm(system, user) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 900, system, messages: [{ role: 'user', content: user }] }),
    });
    if (!res.ok) { console.warn('AI API error', res.status); return null; }
    const data = await res.json();
    return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  } catch (e) { console.warn('AI call failed', e.message); return null; }
}

function localScore(need, c) {
  const nt = [...new Set(tokens(need))];
  const fields = [[c.capabilities.join(' '), 3], [c.industry, 2], [c.name, 1.5], [c.description, 1]];
  let score = 0; const hits = new Set();
  for (const [text, w] of fields) {
    const set = new Set(tokens(text));
    for (const t of nt) {
      if (set.has(t) || [...set].some((x) => x.startsWith(t) || t.startsWith(x))) { score += w; hits.add(t); }
    }
  }
  const max = Math.max(1, nt.length * 3);
  return { score: Math.min(100, Math.round((score / max) * 100) + (c.verified ? 5 : 0)), hits: [...hits] };
}

// POST /api/ai/match  { need }  -> ranked partner suggestions
r.post('/match', wrap(async (req, res) => {
  const need = String(req.body?.need || '').trim();
  if (need.length < 5) throw httpError(400, 'Describe what you are looking for');
  const me = await myCompany(req.user.id);
  const { rows } = await q(
    `SELECT c.id, c.user_id, c.name, c.industry, c.city, c.description, c.capabilities, c.verified, u.role
     FROM companies c JOIN users u ON u.id=c.user_id WHERE u.status='active' AND c.id<>$1`, [me?.id || 0]);
  const ranked = rows.map((c) => ({ ...c, ...localScore(need, c) })).sort((a, b) => b.score - a.score).slice(0, 8);
  let engine = 'local';
  let results = ranked.filter((x) => x.score > 0).slice(0, 5).map((c) => ({
    id: c.id, user_id: c.user_id, name: c.name, role: c.role, industry: c.industry, city: c.city, description: c.description, capabilities: c.capabilities, verified: c.verified, score: c.score, reason: c.hits.length ? `Matches your need on: ${c.hits.slice(0, 5).join(', ')}.` : 'Related industry.' }));

  const text = await llm(
    'You are a sourcing assistant on an industrial B2B network. Rank the candidate companies for the buyer need. ' +
    'Reply ONLY with a JSON array of up to 5 objects {"id":number,"score":0-100,"reason":"one short sentence"} sorted best first. ' +
    'Reply in the same language as the need.',
    JSON.stringify({ need, candidates: ranked.map(({ id, name, role, industry, city, description, capabilities, verified }) => ({ id, name, role, industry, city, description, capabilities, verified })) }));
  if (text) {
    try {
      const arr = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
      const byId = new Map(ranked.map((c) => [c.id, c]));
      const out = arr.filter((a) => byId.has(a.id)).slice(0, 5).map((a) => ({ ...byId.get(a.id), score: a.score, reason: a.reason }));
      if (out.length) { results = out; engine = 'claude'; }
    } catch { /* keep local results */ }
  }
  res.json({ engine, results });
}));

// POST /api/ai/draft  { to_company, goal }  -> drafted collaboration request
r.post('/draft', wrap(async (req, res) => {
  const { to_company, goal = '', language = 'en' } = req.body || {};
  const me = await myCompany(req.user.id);
  const t = (await q('SELECT name, industry, capabilities, description FROM companies WHERE id=$1', [to_company])).rows[0];
  if (!t) throw httpError(404, 'Company not found');
  const fallback = {
    title: `Collaboration request: ${goal.slice(0, 50) || t.industry}`,
    message: `Hello ${t.name} team,\n\nWe are ${me?.name || 'a company on the platform'} and we are interested in working with you${goal ? ` on: ${goal}` : ''}. ` +
      `Your expertise in ${t.capabilities.slice(0, 3).join(', ') || t.industry} fits our needs.\n\nCould you share a proposal including quantities, lead time and pricing?\n\nBest regards,\n${me?.name || ''}`,
  };
  const text = await llm(
    'You write short, professional B2B collaboration requests. Reply ONLY with JSON {"title":"...","message":"..."}. Message max 120 words. ' + (language === 'ar' ? 'Write in Arabic.' : 'Write in English.'),
    JSON.stringify({ sender: me && { name: me.name, industry: me.industry }, recipient: t, goal }));
  if (text) {
    try {
      const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      if (j.title && j.message) return res.json({ engine: 'claude', ...j });
    } catch { /* fall through */ }
  }
  res.json({ engine: 'local', ...fallback });
}));

// POST /api/ai/chat { question } -> help bot about using the platform
r.post('/chat', wrap(async (req, res) => {
  const question = String(req.body?.question || '').slice(0, 500);
  const text = await llm(
    'You are the help assistant of an industrial networking platform connecting factories, suppliers and manufacturers. ' +
    'Features: profiles, search, collaboration requests (pending -> proposal -> accepted/declined), messaging, notifications, dashboards, admin verification. Answer briefly.',
    question);
  res.json({ engine: text ? 'claude' : 'local', answer: text || 'Use Directory to find partners, send a request from a company page, then follow its status under Requests. Set ANTHROPIC_API_KEY on the server for full AI answers.' });
}));

export default r;
