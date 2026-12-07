# TDL TechSphere SEO Platform

Full-stack SEO agency website, live technical SEO audit tool, lead capture pipeline, and JWT-protected Admin Portal built with React, Vite, Tailwind CSS, Express, and Node.js native SQLite (`node:sqlite`).

## Features

- **Landing Page & SEO Services Showcase** (`src/App.tsx`): Interactive UI for SEO services, packages, lead enquiry forms, and newsletter subscriptions.
- **Live Technical SEO Analyzer** (`POST /api/audit`): Crawls and parses a target URL with Cheerio, scores five categories (Technical SEO, Performance, On-Page SEO, Mobile Experience, Content Quality), checks SSL/canonical/robots/sitemap/images/headings, and stores audit history.
- **Client Lead & Package Enquiry Pipeline** (`POST /api/leads`, `POST /api/packages/inquire`): Generates unique reference codes (`TDL-2026-XXXX`) and persists enquiries in SQLite.
- **Admin Portal** (`src/AdminPortal.tsx`): JWT-authenticated dashboard with bcrypt password hashing to review leads, update CRM statuses, export CSVs, inspect audit logs, and view newsletter subscribers.
- **Dual-Mode Backend**: Mounted automatically inside the Vite dev server (`vite.config.ts`) and runnable standalone via Express (`server/index.ts`).

## Tech Stack

- **Frontend:** React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4
- **Backend:** Express 5, Node.js 22 (`node:sqlite`), Cheerio, `jsonwebtoken`, `bcryptjs`
- **Tooling:** `tsx`, `oxfmt`

## Prerequisites

- **Node.js 22+** (required for built-in `node:sqlite`; see `.mise.toml`)
- **npm** or **pnpm**

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional)**

   Create a `.env` file if you want to override the defaults:

   Available variables:
   - `PORT` — Vite dev server port (default: `8443`)
   - `BACKEND_PORT` — Standalone Express server port (default: `5000`)
   - `DATABASE_PATH` — SQLite database file path (default: `./data/seo.db`)
   - `JWT_SECRET` — Secret key used to sign admin JWT tokens
   - `ADMIN_DEFAULT_PASSWORD` — Initial seeded admin password

3. **Run in development mode**

   ```bash
   npm run dev
   ```

   The Vite dev server runs at `http://localhost:8443` with the Express API middleware attached.

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server (frontend + Express API middleware) |
| `npm run server` | Start standalone Express backend (`server/index.ts`) |
| `npm run build` | Build production frontend bundle to `dist/` |
| `npm run preview` | Preview the built frontend bundle |
| `npm test` | Run backend automated tests (`test/backend.test.ts`) |
| `npm run format` | Format codebase with `oxfmt` |

## Project Structure

```text
├── api/
│   └── index.ts             # Vercel serverless function entry point
├── server/
│   ├── analyzer.ts          # Cheerio-based website SEO analyzer
│   ├── app.ts               # Express app & API route mounting
│   ├── auth.ts              # JWT & bcrypt authentication helpers
│   ├── db.ts                # SQLite schema initialization & seeding
│   ├── index.ts             # Standalone Express server entrypoint
│   └── routes/              # API route handlers (audit, auth, health, leads, newsletter, packages, stats)
├── src/
│   ├── AdminPortal.tsx      # Admin command center UI
│   ├── App.tsx              # Main landing page & audit UI
│   ├── api.ts               # Frontend API client
│   ├── index.css            # Global styles & Tailwind CSS v4 import
│   └── main.tsx             # React entrypoint
├── test/
│   └── backend.test.ts      # Backend test suite
├── BACKEND_DOCUMENTATION.md # Detailed database schema & API reference
├── vercel.json              # Vercel build & API/SPA rewrite configuration
└── vite.config.ts           # Vite & Express middleware configuration
```

## Deploying to Vercel

This repository is pre-configured for Vercel via `vercel.json` and `api/index.ts`:

1. Import the GitHub repository on [Vercel](https://vercel.com/new).
2. Keep the detected Vite build settings (`npm run build` → `dist/`, Node.js `22.x`).
3. Add environment variables in Vercel Project Settings (`JWT_SECRET`, `ADMIN_DEFAULT_PASSWORD`).
4. Deploy.

> **Note:** On Vercel (`VERCEL=1`), SQLite defaults to `/tmp/seo.db`, which is ephemeral across serverless cold starts. For persistent production storage, migrate to a hosted database or run the standalone backend (`npm run server`) with a persistent disk.

## API & Database Reference

See [`BACKEND_DOCUMENTATION.md`](./BACKEND_DOCUMENTATION.md) for full details on SQLite tables, API endpoints, and default admin credentials.
