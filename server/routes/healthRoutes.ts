import { Router } from "express"
import { getDb } from "../db.js"

const router = Router()

// GET /api/health
router.get("/", (_req, res) => {
  try {
    const db = getDb()
    const check = db.prepare("SELECT 1 as ok").get() as { ok: number }

    res.json({
      status: "healthy",
      database: check.ok === 1 ? "connected" : "error",
      timestamp: new Date().toISOString(),
      uptime: Math.round(process.uptime()),
      nodeVersion: process.version,
    })
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Health check failed"
    res.status(500).json({
      status: "unhealthy",
      error: errorMsg,
    })
  }
})

export default router
