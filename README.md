# IndNet — Industrial Networking and Collaboration Platform

Graduation project IT-4 · Faculty of Computers and Information, Mansoura University.
A web platform that connects **factories, suppliers and manufacturers**: profiles, smart search, collaboration
requests with proposals, messaging, notifications, dashboards, admin verification, and **AI-powered sourcing**.

**Stack:** React + Vite · Bootstrap 5 (HTML/CSS/JS) · Node.js + Express · PostgreSQL · JWT · Docker + Docker Compose

## Run with Docker (recommended)
```bash
cp .env.example .env        # optional, defaults work
docker compose up --build
```
- App: http://localhost:5173
- API: http://localhost:4000/api/health

First start creates the tables and seeds demo data.

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@indnet.com | Admin@123 |
| Factory | delta@demo.com | Demo@123 |
| Supplier | alpha@demo.com | Demo@123 |
| Manufacturer | precision@demo.com | Demo@123 |

Change `JWT_SECRET` and `ADMIN_PASSWORD` before any real deployment, and set `SEED_DEMO=false`.

## Run without Docker (development)
```bash
# 1) PostgreSQL running locally, then:
cd backend && cp .env.example .env   # set DATABASE_URL=postgres://user:pass@localhost:5432/indnet and JWT_SECRET
npm install && npm run dev           # http://localhost:4000

# 2) in another terminal
cd frontend && npm install && npm run dev   # http://localhost:5173 (proxies /api to :4000)
```

## AI features
| Feature | Where | How it works |
|---------|-------|--------------|
| Partner matching | AI Assistant page | Describe a need; companies are scored by capability/industry/description overlap and ranked. |
| Request drafting | Company page → Send request → "Draft with AI" | Writes a professional request in English or Arabic. |
| Help bot | AI Assistant page | Answers questions about using the platform. |

Works **offline** with a built-in local engine. Set `ANTHROPIC_API_KEY` in `.env` to switch to a Claude model
(`AI_MODEL`) for smarter ranking, drafting and answers; the UI shows which engine answered. Keys stay on the server.

## Private links
The **Private links** page creates secret share URLs (`/s/<token>`) to your company profile or any web page, with an optional passcode, expiry date, view count and revoke.

## Photos
Landing and demo company photos are real industrial photographs in `frontend/public/media/` (hero, gallery, factory floors, warehouses). Until a file exists, the site shows an animated industrial gradient. With Docker the folder is mounted, so replacing a JPEG needs no rebuild.

## Animations
Scroll-reveal sections, animated counters, rotating gears, gradient headline, floating cards, hover lift, animated charts,
typing effect and page transitions. They switch off automatically for users with "reduce motion" enabled.

## Features by role
- **Factory / Supplier / Manufacturer:** edit profile, search & filter directory, send requests, receive proposals, accept/decline, chat, notifications, dashboard analytics, report companies.
- **Admin:** stats overview, suspend/activate users, verify companies, resolve reports.
- **Bilingual:** English (LTR) and Arabic (RTL) toggle, with Bootstrap RTL stylesheet swapped live.

Request lifecycle: `pending → proposal → accepted | declined` (receiver proposes or declines, sender accepts or declines).

## Project structure
```
backend/   Express API (src/routes: auth, companies, requests, messages, notifications, dashboard, admin, ai), schema.sql, seed
frontend/  React app (src/pages, ui.jsx, i18n.jsx, auth.jsx), nginx.conf, Dockerfile
docker-compose.yml, .env.example
```

## API summary
`POST /api/auth/register|login` · `GET /api/auth/me` · `GET /api/companies` (q, role, city, verified) · `GET|PUT /api/companies/:id|me` ·
`GET|POST /api/requests` · `POST /api/requests/:id/proposal|decision` · `GET /api/messages/conversations|thread/:userId` · `POST /api/messages` ·
`GET /api/notifications` · `GET /api/dashboard` · `POST /api/ai/match|draft|chat|profile` · `GET|POST /api/links` · `POST /api/links/:id/revoke` · `DELETE /api/links/:id` · `POST /api/shared/:token` · `/api/admin/*` (admin only).
Messaging and notifications use simple REST polling (5–15 s) instead of WebSockets.
