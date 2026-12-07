import { Router } from "express"
import { getDb } from "../db.js"
import { requireAuth } from "../auth.js"

const router = Router()

// GET /api/stats/dashboard - Dashboard overview analytics
router.get("/dashboard", requireAuth, (_req, res) => {
  const db = getDb()

  const leadsCount = (db.prepare("SELECT COUNT(*) as cnt FROM leads").get() as { cnt: number }).cnt
  const auditsCount = (db.prepare("SELECT COUNT(*) as cnt FROM audits").get() as { cnt: number }).cnt
  const subsCount = (db.prepare("SELECT COUNT(*) as cnt FROM newsletter_subscribers").get() as { cnt: number }).cnt

  const avgAudit = (
    db.prepare("SELECT ROUND(AVG(overall_score), 1) as avg_score FROM audits").get() as {
      avg_score: number | null
    }
  ).avg_score || 0

  const statusRows = db.prepare(`
    SELECT status, COUNT(*) as count FROM leads GROUP BY status
  `).all() as Array<{ status: string; count: number }>

  const leadsByStatus: Record<string, number> = {
    new: 0,
    in_review: 0,
    contacted: 0,
    proposal_sent: 0,
    closed: 0,
  }
  for (const row of statusRows) {
    leadsByStatus[row.status] = row.count
  }

  const recentLeads = db
    .prepare("SELECT id, ref_code, name, email, package_tier, status, created_at FROM leads ORDER BY created_at DESC LIMIT 5")
    .all()

  const recentAudits = db
    .prepare(
      "SELECT id, url, hostname, overall_score, response_time_ms, created_at FROM audits ORDER BY created_at DESC LIMIT 5",
    )
    .all()

  res.json({
    success: true,
    data: {
      metrics: {
        totalLeads: leadsCount,
        totalAudits: auditsCount,
        averageAuditScore: avgAudit,
        newsletterSubscribers: subsCount,
      },
      leadsByStatus,
      recentLeads,
      recentAudits,
    },
  })
})

export default router
