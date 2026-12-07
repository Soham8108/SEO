import { Router } from "express"
import { getDb } from "../db.ts"
import { requireAuth } from "../auth.ts"

const router = Router()

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// POST /api/newsletter/subscribe
router.post("/subscribe", (req, res) => {
  const { email, source } = req.body || {}

  if (!email || typeof email !== "string" || !isValidEmail(email.trim())) {
    res.status(400).json({
      success: false,
      error: "Please enter a valid email address.",
    })
    return
  }

  const cleanEmail = email.trim().toLowerCase()
  const cleanSource = source && typeof source === "string" ? source.substring(0, 50) : "footer"

  const db = getDb()
  const existing = db
    .prepare("SELECT id, status FROM newsletter_subscribers WHERE email = ?")
    .get(cleanEmail) as { id: number; status: string } | undefined

  if (existing) {
    res.json({
      success: true,
      message: "You are already subscribed to our SEO Insights newsletter!",
      alreadySubscribed: true,
    })
    return
  }

  try {
    db.prepare(`
      INSERT INTO newsletter_subscribers (email, source, status)
      VALUES (?, ?, 'subscribed')
    `).run(cleanEmail, cleanSource)

    res.status(201).json({
      success: true,
      message: "Thank you for subscribing! You'll receive our monthly SEO intelligence briefing.",
      alreadySubscribed: false,
    })
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to subscribe"
    res.status(500).json({
      success: false,
      error: errorMsg,
    })
  }
})

// GET /api/newsletter - Admin view of subscribers
router.get("/", requireAuth, (_req, res) => {
  const db = getDb()
  const subscribers = db
    .prepare("SELECT id, email, source, status, created_at FROM newsletter_subscribers ORDER BY created_at DESC")
    .all()

  res.json({
    success: true,
    data: subscribers,
    total: subscribers.length,
  })
})

export default router
