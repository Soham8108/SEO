import { app } from "./app.ts"
import { getDb } from "./db.ts"

const PORT = parseInt(process.env.BACKEND_PORT || "5000", 10)
const HOST = process.env.HOST || "0.0.0.0"

// Ensure DB is initialized
getDb()

const server = app.listen(PORT, HOST, () => {
  console.log(`[TDL SEO Backend] Server running at http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`)
  console.log(`[TDL SEO Backend] Health check available at http://localhost:${PORT}/api/health`)
})

process.on("SIGINT", () => {
  console.log("\n[TDL SEO Backend] Gracefully shutting down...")
  server.close(() => {
    process.exit(0)
  })
})

process.on("SIGTERM", () => {
  console.log("\n[TDL SEO Backend] Terminating...")
  server.close(() => {
    process.exit(0)
  })
})
