import { Router } from "express"
import { getDb } from "../db.js"
import { analyzeWebsite } from "../analyzer.js"

const router = Router()

// POST /api/audit - Run a live SEO audit and save to database
router.post("/", async (req, res) => {
  const { url } = req.body || {}

  if (!url || typeof url !== "string" || url.trim().length === 0) {
    res.status(400).json({
      success: false,
      error: "Please enter a valid website URL, including https://",
    })
    return
  }

  try {
    let cleanUrl = url.trim()
    if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
      cleanUrl = "https://" + cleanUrl
    }
    const parsed = new URL(cleanUrl)
    if (!["http:", "https:"].includes(parsed.protocol)) {
      res.status(400).json({
        success: false,
        error: "URL must use http or https protocol.",
      })
      return
    }

    const auditResult = await analyzeWebsite(cleanUrl)
    const db = getDb()

    const stmt = db.prepare(`
      INSERT INTO audits (
        url, hostname, overall_score, technical_score, performance_score, onpage_score,
        mobile_score, content_score, response_time_ms, page_size_kb, meta_title,
        meta_description, h1_count, h1_sample, images_count, images_missing_alt,
        has_ssl, has_canonical, has_robots, has_sitemap, opportunities_json, raw_details_json
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `)

    const insertResult = stmt.run(
      auditResult.url,
      auditResult.hostname,
      auditResult.overall_score,
      auditResult.technical_score,
      auditResult.performance_score,
      auditResult.onpage_score,
      auditResult.mobile_score,
      auditResult.content_score,
      auditResult.response_time_ms,
      auditResult.page_size_kb,
      auditResult.meta_title,
      auditResult.meta_description,
      auditResult.h1_count,
      auditResult.h1_sample,
      auditResult.images_count,
      auditResult.images_missing_alt,
      auditResult.has_ssl ? 1 : 0,
      auditResult.has_canonical ? 1 : 0,
      auditResult.has_robots ? 1 : 0,
      auditResult.has_sitemap ? 1 : 0,
      JSON.stringify(auditResult.opportunities),
      JSON.stringify(auditResult.raw_details),
    )

    const auditId = Number(insertResult.lastInsertRowid)

    res.status(201).json({
      success: true,
      data: {
        id: auditId,
        ...auditResult,
      },
    })
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to analyze website"
    res.status(500).json({
      success: false,
      error: errorMsg,
    })
  }
})

// GET /api/audits - List audits with pagination
router.get("/", (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10))
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || "10"), 10)))
  const offset = (page - 1) * limit
  const search = req.query.search ? String(req.query.search).trim() : ""

  const db = getDb()

  let countSql = "SELECT COUNT(*) as total FROM audits"
  let selectSql = `
    SELECT id, url, hostname, overall_score, technical_score, performance_score,
           onpage_score, mobile_score, content_score, response_time_ms, page_size_kb,
           meta_title, created_at
    FROM audits
  `
  const params: Array<string | number> = []

  if (search) {
    countSql += " WHERE url LIKE ? OR hostname LIKE ?"
    selectSql += " WHERE url LIKE ? OR hostname LIKE ?"
    params.push(`%${search}%`, `%${search}%`)
  }

  selectSql += " ORDER BY created_at DESC LIMIT ? OFFSET ?"

  const total = (db.prepare(countSql).get(...params) as { total: number }).total
  const audits = db.prepare(selectSql).all(...params, limit, offset)

  res.json({
    success: true,
    data: audits,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
})

// GET /api/audit/:id - Retrieve full details of an audit
router.get("/:id", (req, res) => {
  const auditId = parseInt(req.params.id, 10)
  if (isNaN(auditId)) {
    res.status(400).json({ success: false, error: "Invalid audit ID" })
    return
  }

  const db = getDb()
  const audit = db.prepare("SELECT * FROM audits WHERE id = ?").get(auditId) as
    | Record<string, unknown>
    | undefined

  if (!audit) {
    res.status(404).json({ success: false, error: "Audit report not found" })
    return
  }

  try {
    audit.opportunities = JSON.parse(String(audit.opportunities_json || "[]"))
    audit.raw_details = JSON.parse(String(audit.raw_details_json || "{}"))
  } catch {
    audit.opportunities = []
    audit.raw_details = {}
  }

  delete audit.opportunities_json
  delete audit.raw_details_json

  res.json({
    success: true,
    data: audit,
  })
})

// GET /api/audit/:id/export - Printable HTML or JSON export
router.get("/:id/export", (req, res) => {
  const auditId = parseInt(req.params.id, 10)
  if (isNaN(auditId)) {
    res.status(400).send("Invalid audit ID")
    return
  }

  const db = getDb()
  const audit = db.prepare("SELECT * FROM audits WHERE id = ?").get(auditId) as
    | Record<string, unknown>
    | undefined

  if (!audit) {
    res.status(404).send("Audit report not found")
    return
  }

  let opportunities: string[] = []
  try {
    opportunities = JSON.parse(String(audit.opportunities_json || "[]"))
  } catch {
    opportunities = []
  }

  if (req.query.format === "json") {
    res.setHeader("Content-Disposition", `attachment; filename="seo-audit-${audit.hostname}.json"`)
    res.json({ ...audit, opportunities })
    return
  }

  // Printable HTML Report
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>SEO Health Audit — ${audit.hostname}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; color: #1e293b; line-height: 1.5; }
        .header { border-bottom: 2px solid #0ea5e9; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
        .title { font-size: 24px; font-weight: bold; margin: 0; color: #0f172a; }
        .badge { background: #e0f2fe; color: #0369a1; padding: 4px 12px; border-radius: 999px; font-size: 13px; font-weight: bold; }
        .score-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px; display: flex; gap: 20px; align-items: center; }
        .score-big { font-size: 48px; font-weight: 800; color: #0284c7; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 24px; }
        .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; }
        .card-label { font-size: 12px; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
        .card-val { font-size: 18px; font-weight: bold; color: #0f172a; }
        .opportunities { background: #fffbeb; border: 1px solid #fef3c7; border-radius: 12px; padding: 20px; margin-bottom: 24px; }
        .opp-item { margin-bottom: 8px; display: flex; gap: 8px; align-items: flex-start; }
        .opp-icon { color: #d97706; font-weight: bold; }
        .footer { font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 16px; text-align: center; }
        @media print { .no-print { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1 class="title">TDL TechSphere — Comprehensive SEO Audit Report</h1>
          <p style="margin: 4px 0 0; color: #64748b;">Target: <strong>${audit.url}</strong> | Date: ${new Date(String(audit.created_at)).toLocaleString()}</p>
        </div>
        <div>
          <button class="no-print" onclick="window.print()" style="background: #0ea5e9; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: bold;">Print / Save as PDF</button>
        </div>
      </div>

      <div class="score-box">
        <div class="score-big">${audit.overall_score}<span style="font-size: 20px; color: #64748b;">/100</span></div>
        <div>
          <h3 style="margin: 0 0 6px;">Overall Search Health: ${Number(audit.overall_score) >= 80 ? "Good" : Number(audit.overall_score) >= 60 ? "Moderate" : "Needs Immediate Attention"}</h3>
          <p style="margin: 0; color: #64748b; font-size: 14px;">Response Time: ${audit.response_time_ms}ms | Payload Size: ${audit.page_size_kb} KB | SSL: ${audit.has_ssl ? "Valid" : "Missing"}</p>
        </div>
      </div>

      <div class="grid">
        <div class="card"><div class="card-label">Technical SEO</div><div class="card-val">${audit.technical_score}%</div></div>
        <div class="card"><div class="card-label">Performance</div><div class="card-val">${audit.performance_score}%</div></div>
        <div class="card"><div class="card-label">On-Page SEO</div><div class="card-val">${audit.onpage_score}%</div></div>
        <div class="card"><div class="card-label">Mobile Experience</div><div class="card-val">${audit.mobile_score}%</div></div>
        <div class="card"><div class="card-label">Content Quality</div><div class="card-val">${audit.content_score}%</div></div>
      </div>

      <div class="opportunities">
        <h3 style="margin: 0 0 12px; color: #92400e;">Priority Opportunities & Recommendations</h3>
        ${opportunities.map((opp) => `<div class="opp-item"><span class="opp-icon">→</span><div>${opp}</div></div>`).join("")}
      </div>

      <div class="footer">
        Generated by TDL TechSphere SEO Engine • https://tdltechsphere.com • Confidential Audit Report
      </div>
    </body>
    </html>
  `

  res.setHeader("Content-Type", "text/html; charset=utf-8")
  res.send(html)
})

export default router
