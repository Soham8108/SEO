import { Router } from "express"
import { getDb } from "../db.js"
import { requireAuth } from "../auth.js"

const router = Router()

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function generateRefCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let randomPart = ""
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `TDL-2026-${randomPart}`
}

// POST /api/leads - Client submits enquiry or strategy call request
router.post("/", (req, res) => {
  const { name, email, message, website, packageTier } = req.body || {}

  // Validation
  if (!name || typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({
      success: false,
      error: "Please provide a valid name (at least 2 characters).",
    })
    return
  }

  if (!email || typeof email !== "string" || !isValidEmail(email.trim())) {
    res.status(400).json({
      success: false,
      error: "Please provide a valid work email address.",
    })
    return
  }

  const websiteGoal = message ? message.trim() : website ? website.trim() : "Custom SEO enquiry"
  if (websiteGoal.length < 5) {
    res.status(400).json({
      success: false,
      error: "Please share a few details about your website and SEO goals.",
    })
    return
  }

  const cleanTier = packageTier && typeof packageTier === "string" ? packageTier.toUpperCase() : "CUSTOM"
  const refCode = generateRefCode()
  const ipAddress = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").toString()

  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO leads (
      ref_code, name, email, website_or_goal, package_tier, status, ip_address
    ) VALUES (?, ?, ?, ?, ?, 'new', ?)
  `)

  try {
    const result = stmt.run(
      refCode,
      name.trim(),
      email.trim().toLowerCase(),
      websiteGoal,
      cleanTier,
      ipAddress,
    )

    const leadId = Number(result.lastInsertRowid)
    const savedLead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId)

    res.status(201).json({
      success: true,
      message: "Enquiry submitted successfully. An SEO specialist will contact you shortly.",
      ref_code: refCode,
      lead: savedLead,
    })
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to save enquiry"
    res.status(500).json({
      success: false,
      error: errorMsg,
    })
  }
})

// GET /api/leads - Admin listing with search, filtering, and pagination
router.get("/", requireAuth, (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10))
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || "20"), 10)))
  const offset = (page - 1) * limit
  const status = req.query.status ? String(req.query.status).trim() : ""
  const search = req.query.search ? String(req.query.search).trim() : ""

  const db = getDb()
  const conditions: string[] = []
  const params: Array<string | number> = []

  if (status && status !== "all") {
    conditions.push("status = ?")
    params.push(status)
  }

  if (search) {
    conditions.push("(name LIKE ? OR email LIKE ? OR ref_code LIKE ? OR website_or_goal LIKE ?)")
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`)
  }

  const whereClause = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : ""

  const total = (
    db.prepare(`SELECT COUNT(*) as total FROM leads ${whereClause}`).get(...params) as { total: number }
  ).total

  const leads = db
    .prepare(
      `SELECT * FROM leads ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset)

  res.json({
    success: true,
    data: leads,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
})

// GET /api/leads/:id - Admin retrieves a single lead
router.get("/:id", requireAuth, (req, res) => {
  const leadId = parseInt(String(req.params.id), 10)
  if (isNaN(leadId)) {
    res.status(400).json({ success: false, error: "Invalid lead ID" })
    return
  }

  const db = getDb()
  const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId)
  if (!lead) {
    res.status(404).json({ success: false, error: "Lead not found" })
    return
  }

  res.json({ success: true, data: lead })
})

// PATCH /api/leads/:id - Admin updates status and notes
router.patch("/:id", requireAuth, (req, res) => {
  const leadId = parseInt(String(req.params.id), 10)
  if (isNaN(leadId)) {
    res.status(400).json({ success: false, error: "Invalid lead ID" })
    return
  }

  const { status, internal_notes } = req.body || {}
  const db = getDb()

  const existing = db.prepare("SELECT id FROM leads WHERE id = ?").get(leadId)
  if (!existing) {
    res.status(404).json({ success: false, error: "Lead not found" })
    return
  }

  const updates: string[] = ["updated_at = CURRENT_TIMESTAMP"]
  const params: Array<string | number> = []

  if (status && typeof status === "string") {
    const validStatuses = ["new", "in_review", "contacted", "proposal_sent", "closed"]
    if (!validStatuses.includes(status)) {
      res.status(400).json({ success: false, error: `Invalid status. Valid values: ${validStatuses.join(", ")}` })
      return
    }
    updates.push("status = ?")
    params.push(status)
  }

  if (internal_notes !== undefined && typeof internal_notes === "string") {
    updates.push("internal_notes = ?")
    params.push(internal_notes)
  }

  params.push(leadId)
  db.prepare(`UPDATE leads SET ${updates.join(", ")} WHERE id = ?`).run(...params)

  const updated = db.prepare("SELECT * FROM leads WHERE id = ?").get(leadId)
  res.json({ success: true, data: updated })
})

// DELETE /api/leads/:id - Admin deletes a lead
router.delete("/:id", requireAuth, (req, res) => {
  const leadId = parseInt(String(req.params.id), 10)
  if (isNaN(leadId)) {
    res.status(400).json({ success: false, error: "Invalid lead ID" })
    return
  }

  const db = getDb()
  const result = db.prepare("DELETE FROM leads WHERE id = ?").run(leadId)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: "Lead not found" })
    return
  }

  res.json({ success: true, message: "Lead deleted successfully" })
})

// GET /api/leads/export/csv - Admin exports leads to CSV
router.get("/export/csv", requireAuth, (_req, res) => {
  const db = getDb()
  const leads = db.prepare("SELECT * FROM leads ORDER BY created_at DESC").all() as Array<Record<string, unknown>>

  const headers = ["Ref Code", "Name", "Email", "Package Tier", "Status", "Website & Goals", "Internal Notes", "Created At"]
  const rows = leads.map((l) => [
    `"${l.ref_code || ""}"`,
    `"${String(l.name || "").replace(/"/g, '""')}"`,
    `"${String(l.email || "").replace(/"/g, '""')}"`,
    `"${l.package_tier || ""}"`,
    `"${l.status || ""}"`,
    `"${String(l.website_or_goal || "").replace(/"/g, '""')}"`,
    `"${String(l.internal_notes || "").replace(/"/g, '""')}"`,
    `"${l.created_at || ""}"`,
  ])

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n")

  res.setHeader("Content-Type", "text/csv")
  res.setHeader("Content-Disposition", 'attachment; filename="tdl-leads-export.csv"')
  res.send(csv)
})

export default router
