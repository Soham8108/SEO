import { DatabaseSync } from "node:sqlite"
import path from "node:path"
import fs from "node:fs"
import bcrypt from "bcryptjs"

const DEFAULT_DB_DIR = process.env.VERCEL
  ? "/tmp"
  : path.resolve(process.cwd(), "data")
const DB_PATH = process.env.DATABASE_PATH || path.join(DEFAULT_DB_DIR, "seo.db")
const DB_DIR = path.dirname(DB_PATH)
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true })
}

let dbInstance: DatabaseSync | null = null

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH)
    initSchema(dbInstance)
  }
  return dbInstance
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close()
    dbInstance = null
  }
}

function initSchema(db: DatabaseSync): void {
  // Enable foreign keys
  db.exec("PRAGMA foreign_keys = ON;")

  // 1. Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `)

  // 2. Audits table
  db.exec(`
    CREATE TABLE IF NOT EXISTS audits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      hostname TEXT NOT NULL,
      overall_score INTEGER NOT NULL,
      technical_score INTEGER NOT NULL,
      performance_score INTEGER NOT NULL,
      onpage_score INTEGER NOT NULL,
      mobile_score INTEGER NOT NULL,
      content_score INTEGER NOT NULL,
      response_time_ms INTEGER NOT NULL,
      page_size_kb REAL NOT NULL,
      meta_title TEXT,
      meta_description TEXT,
      h1_count INTEGER NOT NULL DEFAULT 0,
      h1_sample TEXT,
      images_count INTEGER NOT NULL DEFAULT 0,
      images_missing_alt INTEGER NOT NULL DEFAULT 0,
      has_ssl INTEGER NOT NULL DEFAULT 1,
      has_canonical INTEGER NOT NULL DEFAULT 0,
      has_robots INTEGER NOT NULL DEFAULT 0,
      has_sitemap INTEGER NOT NULL DEFAULT 0,
      opportunities_json TEXT NOT NULL,
      raw_details_json TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_audits_url ON audits(url);
    CREATE INDEX IF NOT EXISTS idx_audits_created ON audits(created_at DESC);
  `)

  // 3. Leads & Consultation Requests table
  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ref_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE,
      website_or_goal TEXT NOT NULL,
      package_tier TEXT DEFAULT 'CUSTOM',
      status TEXT NOT NULL DEFAULT 'new',
      internal_notes TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_leads_ref ON leads(ref_code);
    CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
    CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);
  `)

  // 4. Packages table
  db.exec(`
    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tier TEXT UNIQUE NOT NULL,
      headline TEXT NOT NULL,
      price_usd INTEGER NOT NULL,
      price_inr INTEGER NOT NULL,
      color TEXT NOT NULL,
      popular INTEGER NOT NULL DEFAULT 0,
      features_json TEXT NOT NULL,
      deliverables_json TEXT NOT NULL
    );
  `)

  // 5. Newsletter Subscribers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL COLLATE NOCASE,
      source TEXT DEFAULT 'footer',
      status TEXT DEFAULT 'subscribed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_subscribers_email ON newsletter_subscribers(email);
  `)

  // 6. System settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `)

  seedDefaultData(db)
}

function seedDefaultData(db: DatabaseSync): void {
  // Seed admin user
  const adminCheck = db.prepare("SELECT id FROM users WHERE email = ?").get("admin@tdltechsphere.com")
  if (!adminCheck) {
    const defaultPassword = process.env.ADMIN_DEFAULT_PASSWORD || "Admin@TDL2026!"
    const passwordHash = bcrypt.hashSync(defaultPassword, 10)
    db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, 'admin')
    `).run("TDL TechSphere Admin", "admin@tdltechsphere.com", passwordHash)
  }

  // Seed default packages
  const pkgCount = (db.prepare("SELECT COUNT(*) as cnt FROM packages").get() as { cnt: number }).cnt
  if (pkgCount === 0) {
    const packages = [
      {
        tier: "BASIC",
        headline: "Build the foundation.",
        price_usd: 750,
        price_inr: 45000,
        color: "#64748b",
        popular: 0,
        features: [
          "In-Depth Keyword Research",
          "Meta Tags Optimization",
          "Google Search Console Setup",
          "XML Sitemap & Robots.txt",
          "Technical SEO Audit & Basic Fixes",
          "Monthly Search Performance Report",
        ],
        deliverables: [
          "15 Target Keywords",
          "Technical Error Resolution",
          "Indexation Coverage Review",
          "Monthly KPI PDF",
        ],
      },
      {
        tier: "STANDARD",
        headline: "Accelerate your growth.",
        price_usd: 1450,
        price_inr: 95000,
        color: "#0ea5e9",
        popular: 1,
        features: [
          "Everything in Basic SEO",
          "Comprehensive On-Page SEO",
          "Content Tuning & Keyword Optimization",
          "Internal Linking Architecture",
          "Competitor SEO Analysis",
          "Local SEO & Google Business Profile",
          "Monthly Competitor Report",
        ],
        deliverables: [
          "40 Target Keywords",
          "Competitor Gap Matrix",
          "Schema Markup Implementation",
          "Local Citations & GBP Tuning",
        ],
      },
      {
        tier: "ADVANCED",
        headline: "Dominate your market.",
        price_usd: 2850,
        price_inr: 185000,
        color: "#6366f1",
        popular: 0,
        features: [
          "Everything in Standard SEO",
          "White-Hat Link Building",
          "Core Web Vitals Optimization",
          "Long-Term Blog Content Strategy",
          "Goal & Conversion Tracking",
          "Google Analytics 4 Reporting",
          "Bi-Weekly Strategy Consultation",
        ],
        deliverables: [
          "Unlimited High-Intent Keywords",
          "Dedicated SEO Strategist",
          "High Authority Backlinks",
          "Custom Conversion Funnels",
        ],
      },
    ]

    const insertPkg = db.prepare(`
      INSERT INTO packages (tier, headline, price_usd, price_inr, color, popular, features_json, deliverables_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)

    for (const p of packages) {
      insertPkg.run(
        p.tier,
        p.headline,
        p.price_usd,
        p.price_inr,
        p.color,
        p.popular,
        JSON.stringify(p.features),
        JSON.stringify(p.deliverables),
      )
    }
  }

  // Seed sample initial audit if none exist
  const auditCount = (db.prepare("SELECT COUNT(*) as cnt FROM audits").get() as { cnt: number }).cnt
  if (auditCount === 0) {
    db.prepare(`
      INSERT INTO audits (
        url, hostname, overall_score, technical_score, performance_score, onpage_score,
        mobile_score, content_score, response_time_ms, page_size_kb, meta_title,
        meta_description, h1_count, h1_sample, images_count, images_missing_alt,
        has_ssl, has_canonical, has_robots, has_sitemap, opportunities_json, raw_details_json
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `).run(
      "https://tdltechsphere.com",
      "tdltechsphere.com",
      88,
      92,
      89,
      85,
      90,
      84,
      340,
      128.5,
      "TDL TechSphere — AI, Web & Data-Driven SEO Services",
      "Turn Google searches into measurable business growth with Technical SEO, Link Building, and performance-driven search optimization.",
      1,
      "Turn Google Searches Into Real Business Growth",
      14,
      0,
      1,
      1,
      1,
      1,
      JSON.stringify([
        "Optimize Web Vitals for sub-second FID response across mobile",
        "Expand long-tail semantic keywords on technical service landing pages",
        "Add automated JSON-LD breadcrumb structured data",
      ]),
      JSON.stringify({
        protocol: "https:",
        statusCode: 200,
        ttfbMs: 120,
        compression: "gzip",
      }),
    )
  }

  // Seed sample initial lead if none exist
  const leadsCount = (db.prepare("SELECT COUNT(*) as cnt FROM leads").get() as { cnt: number }).cnt
  if (leadsCount === 0) {
    db.prepare(`
      INSERT INTO leads (
        ref_code, name, email, website_or_goal, package_tier, status, internal_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      "TDL-2026-DEMO1",
      "Siddharth Verma",
      "siddharth@growthventures.io",
      "https://growthventures.io — Target 300% organic search expansion in Q4",
      "STANDARD",
      "in_review",
      "Priority enterprise lead. Requested custom competitor gap audit.",
    )
  }
}
