import { Router } from "express"
import { getDb } from "../db.js"

const router = Router()

// GET /api/packages - Return available SEO growth packages
router.get("/", (_req, res) => {
  const db = getDb()
  const pkgs = db.prepare("SELECT * FROM packages ORDER BY id ASC").all() as Array<Record<string, unknown>>

  const formatted = pkgs.map((p) => {
    let features: string[] = []
    let deliverables: string[] = []
    try {
      features = JSON.parse(String(p.features_json || "[]"))
      deliverables = JSON.parse(String(p.deliverables_json || "[]"))
    } catch {
      features = []
      deliverables = []
    }
    return {
      id: p.id,
      tier: p.tier,
      headline: p.headline,
      price_usd: p.price_usd,
      price_inr: p.price_inr,
      color: p.color,
      popular: Boolean(p.popular),
      features,
      deliverables,
    }
  })

  res.json({
    success: true,
    data: formatted,
  })
})

// POST /api/packages/inquire - Direct package inquiry
router.post("/inquire", (req, res) => {
  const { tier, name, email, website, notes } = req.body || {}

  if (!name || typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ success: false, error: "Please provide your name." })
    return
  }

  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ success: false, error: "Please provide a valid work email." })
    return
  }

  const selectedTier = (tier && typeof tier === "string" ? tier : "STANDARD").toUpperCase()
  const details = `[Package Inquiry: ${selectedTier}] Website: ${website || "N/A"}. Notes: ${notes || "Requesting formal package proposal & kickoff details."}`

  const refCode = `TDL-PKG-${Math.floor(1000 + Math.random() * 9000)}`
  const ipAddress = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").toString()

  const db = getDb()
  try {
    const result = db.prepare(`
      INSERT INTO leads (ref_code, name, email, website_or_goal, package_tier, status, ip_address)
      VALUES (?, ?, ?, ?, ?, 'new', ?)
    `).run(refCode, name.trim(), email.trim().toLowerCase(), details, selectedTier, ipAddress)

    const saved = db.prepare("SELECT * FROM leads WHERE id = ?").get(result.lastInsertRowid)

    res.status(201).json({
      success: true,
      message: `Your inquiry for the ${selectedTier} Package has been registered. Reference: ${refCode}`,
      ref_code: refCode,
      data: saved,
    })
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Inquiry failed"
    res.status(500).json({ success: false, error: errorMsg })
  }
})

export default router
