import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import { pool, q } from './db.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function init() {
  for (let i = 0; i < 30; i++) {
    try { await q('SELECT 1'); break; }
    catch (e) { if (i === 29) throw e; console.log('Waiting for database...'); await sleep(1000); }
  }
  await q(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const { rows } = await q('SELECT count(*)::int AS n FROM users');
  if (rows[0].n === 0 && process.env.SEED_DEMO !== 'false') await seed();
  await attachPhotos();
}

const DEMO = [
  ['delta@demo.com', 'factory', 'Delta Steel Works', 'Metals & Steel', '10th of Ramadan', 'Egypt', 'Integrated steel plant producing rebar, billets and structural sections for construction and heavy industry.', ['steel rebar', 'billets', 'hot rolling', 'foundry'], 'ISO 9001, ISO 14001', true, '/media/companies/steel.jpg'],
  ['nile@demo.com', 'factory', 'Nile Plastics Co', 'Plastics', 'Alexandria', 'Egypt', 'Injection moulding and extrusion of technical plastic parts for automotive and appliances.', ['injection moulding', 'extrusion', 'polypropylene', 'abs parts'], 'ISO 9001', true, '/media/companies/plastics.jpg'],
  ['alpha@demo.com', 'supplier', 'AlphaChem Supplies', 'Chemicals', 'Giza', 'Egypt', 'Industrial chemicals, solvents, resins and coatings supplier with fast regional delivery.', ['resins', 'solvents', 'coatings', 'polymers'], 'ISO 9001', true, '/media/companies/chemicals.jpg'],
  ['sinai@demo.com', 'supplier', 'Sinai Raw Materials', 'Mining', 'Suez', 'Egypt', 'Quarry and mineral supplier: limestone, silica sand, gypsum and iron ore for factories.', ['limestone', 'silica sand', 'gypsum', 'iron ore'], '', false, '/media/companies/mining.jpg'],
  ['packpro@demo.com', 'supplier', 'PackPro Packaging', 'Packaging', 'Cairo', 'Egypt', 'Corrugated boxes, industrial pallets and custom packaging for export-ready products.', ['corrugated boxes', 'pallets', 'custom packaging', 'labels'], 'FSC', true, '/media/companies/packaging.jpg'],
  ['precision@demo.com', 'manufacturer', 'Mansoura Precision Machining', 'CNC Machining', 'Mansoura', 'Egypt', 'High-precision CNC milling and turning for spare parts, moulds and prototypes.', ['cnc milling', 'turning', 'moulds', 'prototyping', 'spare parts'], 'ISO 9001', true, '/media/companies/cnc.jpg'],
  ['textile@demo.com', 'manufacturer', 'Gharbia Textile Mills', 'Textiles', 'El-Mahalla El-Kubra', 'Egypt', 'Spinning, weaving and finishing of cotton fabrics for garments and home textiles.', ['spinning', 'weaving', 'cotton fabric', 'dyeing'], 'OEKO-TEX', true, '/media/companies/textiles.jpg'],
  ['electro@demo.com', 'manufacturer', 'Pyramids Electronics', 'Electronics', 'Cairo', 'Egypt', 'PCB assembly, cable harnesses and embedded controllers for industrial automation.', ['pcb assembly', 'smt', 'cable harness', 'plc', 'iot sensors'], 'IPC-A-610', false, '/media/companies/electronics.jpg'],
];

async function seed() {
  console.log('Seeding demo data...');
  const demoHash = await bcrypt.hash('Demo@123', 10);
  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123', 10);
  await q(`INSERT INTO users(email,password_hash,role) VALUES($1,$2,'admin')`, [process.env.ADMIN_EMAIL || 'admin@indnet.com', adminHash]);
  const ids = [];
  for (const [email, role, name, industry, city, country, description, caps, certs, verified, logo] of DEMO) {
    const u = await q(`INSERT INTO users(email,password_hash,role) VALUES($1,$2,$3) RETURNING id`, [email, demoHash, role]);
    const c = await q(
      `INSERT INTO companies(user_id,name,industry,city,country,description,capabilities,certifications,verified,logo_url)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [u.rows[0].id, name, industry, city, country, description, caps, certs, verified, logo]);
    ids.push(c.rows[0].id);
  }
  const reqs = [
    [0, 2, 'Resin supply for coating line', 'We need 20 tons of epoxy resin monthly.', 'accepted', 150],
    [1, 2, 'Polymer granules quote', 'Looking for ABS granules, 5 tons per month.', 'proposal', 120],
    [0, 5, 'Custom rolling guides', 'Need 40 precision guides per quarter.', 'pending', 90],
    [6, 4, 'Packaging for export fabrics', 'Cartons and pallets for 3 containers.', 'accepted', 60],
    [7, 5, 'Aluminium enclosures prototype', 'Prototype run of 10 enclosures.', 'declined', 30],
    [3, 0, 'Iron ore delivery', 'Monthly iron ore delivery to the plant.', 'pending', 10],
    [5, 1, 'Mould maintenance contract', 'Yearly maintenance for injection moulds.', 'proposal', 5],
  ];
  for (const [f, t, title, message, status, daysAgo] of reqs) {
    await q(
      `INSERT INTO requests(from_company,to_company,title,message,status,proposal,proposal_price,created_at,updated_at)
       VALUES($1,$2,$3,$4,$5,$6,$7, now() - ($8 || ' days')::interval, now())`,
      [ids[f], ids[t], title, message, status,
        status === 'pending' ? null : 'We can deliver within 10 days with a 12-month agreement.',
        status === 'pending' ? null : 15000, String(daysAgo)]);
  }
  console.log('Seed complete. Admin: admin@indnet.com / Admin@123 — demo users: *@demo.com / Demo@123');
}

async function attachPhotos() {
  for (const row of DEMO) {
    const name = row[2];
    const logo = row[10];
    await q(`UPDATE companies SET logo_url=$1 WHERE name=$2 AND (logo_url IS NULL OR logo_url='')`, [logo, name]);
  }
}
