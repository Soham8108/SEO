# TDL TechSphere SEO Platform — Complete Backend Documentation

## 1. System Overview
The TDL TechSphere SEO platform is a full-stack, enterprise-grade web application featuring:
- **Persistent SQLite Database**: ACID-compliant persistent database storage using Node.js native `node:sqlite`. Data survives restarts without external server overhead or native compilation requirements.
- **Live Technical SEO Analyzer**: Real-time website crawler utilizing Cheerio DOM parsing, calculating composite scores (Technical SEO, Performance, On-Page SEO, Mobile Experience, Content Quality), identifying actionable opportunities, and storing historical audit records.
- **Client Lead & Enquiry Pipeline**: Real form submission endpoint (`POST /api/leads`) with field validation, unique reference code generation (`TDL-2026-XXXX`), IP logging, and CRM persistence.
- **Agency Command Center (Admin Portal)**: Secure JWT-authenticated portal with bcrypt password hashing for agency staff to manage client enquiries, update pipeline statuses, export CSVs, inspect audit logs, and monitor newsletter subscribers.
- **Dual-Mode Serving**: The backend runs seamlessly inside the Vite development server via Vite Connect middleware (port 8443) and can also run as an independent Express service (`npm run server` on port 5000).

---

## 2. Database Schema (`data/seo.db`)

### `users`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `name` (TEXT NOT NULL)
- `email` (TEXT UNIQUE NOT NULL COLLATE NOCASE)
- `password_hash` (TEXT NOT NULL)
- `role` (TEXT NOT NULL DEFAULT 'admin')
- `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP)

### `audits`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `url` (TEXT NOT NULL)
- `hostname` (TEXT NOT NULL)
- `overall_score` (INTEGER NOT NULL)
- `technical_score` (INTEGER NOT NULL)
- `performance_score` (INTEGER NOT NULL)
- `onpage_score` (INTEGER NOT NULL)
- `mobile_score` (INTEGER NOT NULL)
- `content_score` (INTEGER NOT NULL)
- `response_time_ms` (INTEGER NOT NULL)
- `page_size_kb` (REAL NOT NULL)
- `meta_title` (TEXT)
- `meta_description` (TEXT)
- `h1_count` (INTEGER NOT NULL)
- `h1_sample` (TEXT)
- `images_count` (INTEGER NOT NULL)
- `images_missing_alt` (INTEGER NOT NULL)
- `has_ssl` (INTEGER NOT NULL)
- `has_canonical` (INTEGER NOT NULL)
- `has_robots` (INTEGER NOT NULL)
- `has_sitemap` (INTEGER NOT NULL)
- `opportunities_json` (TEXT NOT NULL)
- `raw_details_json` (TEXT NOT NULL)
- `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP)

### `leads`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `ref_code` (TEXT UNIQUE NOT NULL)
- `name` (TEXT NOT NULL)
- `email` (TEXT NOT NULL COLLATE NOCASE)
- `website_or_goal` (TEXT NOT NULL)
- `package_tier` (TEXT DEFAULT 'CUSTOM')
- `status` (TEXT NOT NULL DEFAULT 'new') — `new`, `in_review`, `contacted`, `proposal_sent`, `closed`
- `internal_notes` (TEXT)
- `ip_address` (TEXT)
- `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP)
- `updated_at` (DATETIME DEFAULT CURRENT_TIMESTAMP)

### `packages`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `tier` (TEXT UNIQUE NOT NULL) — `BASIC`, `STANDARD`, `ADVANCED`
- `headline` (TEXT NOT NULL)
- `price_usd` (INTEGER NOT NULL)
- `price_inr` (INTEGER NOT NULL)
- `color` (TEXT NOT NULL)
- `popular` (INTEGER NOT NULL DEFAULT 0)
- `features_json` (TEXT NOT NULL)
- `deliverables_json` (TEXT NOT NULL)

### `newsletter_subscribers`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `email` (TEXT UNIQUE NOT NULL COLLATE NOCASE)
- `source` (TEXT DEFAULT 'footer')
- `status` (TEXT DEFAULT 'subscribed')
- `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP)

---

## 3. API Endpoints Reference

### Health & System
- `GET /api/health` — Checks database connectivity, uptime, and node environment.

### Authentication & Authorization
- `POST /api/auth/login` — Authenticates with email and password, returning JWT bearer token.
- `GET /api/auth/me` — (Protected) Returns authenticated admin profile.
- `POST /api/auth/change-password` — (Protected) Updates admin password with bcrypt hashing.
- `POST /api/auth/logout` — Invalidates client session.

### Technical SEO Auditing
- `POST /api/audit` — Crawls and parses target URL, scores 5 SEO categories, identifies opportunities, and saves audit to database.
- `GET /api/audits` — Returns paginated list of historical audits with search query support.
- `GET /api/audit/:id` — Returns single audit record with parsed recommendations.
- `GET /api/audit/:id/export` — Returns a printable HTML/PDF report or JSON export.

### Leads & Enquiries
- `POST /api/leads` — Validates client input, generates `TDL-2026-XXXX` reference code, and saves enquiry.
- `GET /api/leads` — (Protected) Admin search and status filtering for CRM leads.
- `GET /api/leads/:id` — (Protected) Retrieve specific lead.
- `PATCH /api/leads/:id` — (Protected) Update lead status (`new` → `in_review` → `contacted` → `proposal_sent` → `closed`) and internal staff notes.
- `DELETE /api/leads/:id` — (Protected) Permanently removes lead record.
- `GET /api/leads/export/csv` — (Protected) Streams CSV file of all client enquiries.

### SEO Packages & Pricing
- `GET /api/packages` — Returns all active strategy packages and deliverables.
- `POST /api/packages/inquire` — Submits tier inquiry and creates linked lead record.

### Newsletter
- `POST /api/newsletter/subscribe` — Subscribes email address (duplicate detection included).
- `GET /api/newsletter` — (Protected) Returns active subscriber list.

### Analytics Dashboard
- `GET /api/stats/dashboard` — (Protected) Returns aggregate metrics: total leads, total audits, average SEO score, subscribers count, and recent activity streams.

---

## 4. Default Seed Credentials
- **Email**: `admin@tdltechsphere.com`
- **Password**: `Admin@TDL2026!`
*(Credentials can be customized in environment variables)*

---

## 5. Verification Commands
- **Run automated test suite**:
  ```bash
  npm test
  ```
- **Run production build**:
  ```bash
  npm run build
  ```
- **Start standalone backend**:
  ```bash
  npm run server
  ```
