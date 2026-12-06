import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool, q } from '../db.js';
import { wrap, httpError, signToken, auth, myCompany } from '../middleware.js';

const r = Router();
const ROLES = ['factory', 'supplier', 'manufacturer'];
const toList = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => s.trim()).filter(Boolean);

r.post('/register', wrap(async (req, res) => {
  const { email, password, role, companyName, industry = '', city = '', country = '', description = '', capabilities = [] } = req.body || {};
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Valid email is required');
  if (!password || password.length < 8) throw httpError(400, 'Password must be at least 8 characters');
  if (!ROLES.includes(role)) throw httpError(400, 'Role must be factory, supplier or manufacturer');
  if (!companyName) throw httpError(400, 'Company name is required');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(password, 10);
    const u = await client.query(
      'INSERT INTO users(email,password_hash,role) VALUES($1,$2,$3) RETURNING id,email,role', [email.toLowerCase(), hash, role]);
    await client.query(
      `INSERT INTO companies(user_id,name,industry,city,country,description,capabilities) VALUES($1,$2,$3,$4,$5,$6,$7)`,
      [u.rows[0].id, companyName, industry, city, country, description, toList(capabilities)]);
    await client.query('COMMIT');
    res.status(201).json({ token: signToken(u.rows[0]), user: u.rows[0] });
  } catch (e) {
    await client.query('ROLLBACK');
    if (e.code === '23505') throw httpError(409, 'Email already registered');
    throw e;
  } finally { client.release(); }
}));

r.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const { rows } = await q('SELECT * FROM users WHERE email=$1', [String(email || '').toLowerCase()]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(String(password || ''), u.password_hash))) throw httpError(401, 'Invalid email or password');
  if (u.status !== 'active') throw httpError(403, 'Account suspended');
  res.json({ token: signToken(u), user: { id: u.id, email: u.email, role: u.role } });
}));

r.get('/me', auth, wrap(async (req, res) => {
  res.json({ user: req.user, company: await myCompany(req.user.id) });
}));

export default r;
