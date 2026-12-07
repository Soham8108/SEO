import type { IncomingMessage, ServerResponse } from "node:http"
import { app } from "../server/app.js"

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    return app(req, res)
  } catch (err) {
    console.error("[Vercel API Error]", err)
    if (!res.headersSent) {
      res.statusCode = 500
      res.setHeader("Content-Type", "application/json")
      res.end(
        JSON.stringify({
          success: false,
          error: err instanceof Error ? err.message : "Server error",
        }),
      )
    }
  }
}
