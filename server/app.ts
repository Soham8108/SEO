import express, { type Request, type Response, type NextFunction } from "express"
import authRoutes from "./routes/authRoutes.ts"
import auditRoutes from "./routes/auditRoutes.ts"
import leadsRoutes from "./routes/leadsRoutes.ts"
import packagesRoutes from "./routes/packagesRoutes.ts"
import newsletterRoutes from "./routes/newsletterRoutes.ts"
import statsRoutes from "./routes/statsRoutes.ts"
import healthRoutes from "./routes/healthRoutes.ts"

export function createExpressApp() {
  const app = express()

  // Security Headers
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("X-Frame-Options", "SAMEORIGIN")
    res.setHeader("X-XSS-Protection", "1; mode=block")
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin")
    next()
  })

  // CORS headers
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Access-Control-Allow-Origin", "*")
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-access-token")

    if (req.method === "OPTIONS") {
      res.sendStatus(204)
      return
    }
    next()
  })

  // Body parsing
  app.use(express.json({ limit: "2mb" }))
  app.use(express.urlencoded({ extended: true, limit: "2mb" }))

  // Mount API routes
  app.use("/api/health", healthRoutes)
  app.use("/api/auth", authRoutes)
  app.use("/api/audit", auditRoutes)
  app.use("/api/audits", auditRoutes)
  app.use("/api/leads", leadsRoutes)
  app.use("/api/packages", packagesRoutes)
  app.use("/api/newsletter", newsletterRoutes)
  app.use("/api/stats", statsRoutes)

  // 404 Handler for undefined /api routes
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith("/api")) {
      res.status(404).json({
        success: false,
        error: "API endpoint not found",
      })
      return
    }
    next()
  })

  // Global Error Handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[API Error]", err)
    const message = err instanceof Error ? err.message : "Internal server error"
    res.status(500).json({
      success: false,
      error: message,
    })
  })

  return app
}

export const app = createExpressApp()
