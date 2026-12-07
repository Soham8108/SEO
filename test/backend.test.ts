import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { getDb, closeDb } from "../server/db.ts"
import { hashPassword, comparePassword, generateToken, verifyToken } from "../server/auth.ts"
import { analyzeWebsite } from "../server/analyzer.ts"
import { app } from "../server/app.ts"
import http from "node:http"

let server: http.Server
let baseUrl = ""
let adminToken = ""

function makeRequest(
  path: string,
  options: {
    method?: string
    headers?: Record<string, string>
    body?: unknown
  } = {},
): Promise<{ status: number; headers: http.IncomingHttpHeaders; data: any; raw: string }> {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl)
    const reqHeaders: Record<string, string> = {
      ...(options.headers || {}),
    }

    let payload = ""
    if (options.body) {
      if (typeof options.body === "string") {
        payload = options.body
      } else {
        payload = JSON.stringify(options.body)
        reqHeaders["Content-Type"] = "application/json"
      }
      reqHeaders["Content-Length"] = Buffer.byteLength(payload).toString()
    }

    const req = http.request(
      url,
      {
        method: options.method || "GET",
        headers: reqHeaders,
      },
      (res) => {
        let raw = ""
        res.on("data", (chunk) => (raw += chunk))
        res.on("end", () => {
          let data: any = raw
          try {
            data = JSON.parse(raw)
          } catch {
            // keep raw
          }
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            data,
            raw,
          })
        })
      },
    )

    req.on("error", reject)
    if (payload) req.write(payload)
    req.end()
  })
}

describe("TDL TechSphere Backend Test Suite", async () => {
  it("0. Starts test HTTP server", async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address()
        if (typeof addr === "object" && addr) {
          baseUrl = `http://127.0.0.1:${addr.port}`
        }
        resolve()
      })
    })
    assert.ok(baseUrl.length > 0, "Base URL should be configured")
  })

  describe("1. Database & Persistence Layer", () => {
    it("connects to SQLite and verifies tables exist", () => {
      const db = getDb()
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
        .all() as Array<{ name: string }>
      const tableNames = tables.map((t) => t.name)

      assert.ok(tableNames.includes("users"), "users table should exist")
      assert.ok(tableNames.includes("audits"), "audits table should exist")
      assert.ok(tableNames.includes("leads"), "leads table should exist")
      assert.ok(tableNames.includes("packages"), "packages table should exist")
      assert.ok(tableNames.includes("newsletter_subscribers"), "newsletter_subscribers table should exist")
    })

    it("has default seeded admin account and SEO packages", () => {
      const db = getDb()
      const admin = db.prepare("SELECT id, email, role FROM users WHERE email = ?").get("admin@tdltechsphere.com") as
        | { id: number; email: string; role: string }
        | undefined
      assert.ok(admin, "Default admin should exist")
      assert.equal(admin.role, "admin")

      const pkgs = db.prepare("SELECT tier FROM packages").all() as Array<{ tier: string }>
      assert.equal(pkgs.length, 3, "Should have 3 seeded packages")
    })

    it("persists data across connection reopen", () => {
      const db1 = getDb()
      const testEmail = `persist-test-${Date.now()}@example.com`
      db1.prepare("INSERT INTO newsletter_subscribers (email, source) VALUES (?, ?)").run(testEmail, "test")

      // Close and re-get DB
      closeDb()
      const db2 = getDb()
      const found = db2.prepare("SELECT email FROM newsletter_subscribers WHERE email = ?").get(testEmail) as
        | { email: string }
        | undefined
      assert.ok(found, "Record must persist after closing and reopening database connection")
      assert.equal(found.email, testEmail)
    })
  })

  describe("2. Authentication & Cryptography", () => {
    it("hashes and verifies passwords with bcrypt", () => {
      const plain = "SuperSecretPassword123!"
      const hash = hashPassword(plain)
      assert.notEqual(plain, hash)
      assert.ok(comparePassword(plain, hash), "Password should match hash")
      assert.ok(!comparePassword("WrongPassword", hash), "Wrong password should fail")
    })

    it("generates and verifies valid JWT tokens", () => {
      const user = { id: 42, email: "tester@tdl.com", role: "admin", name: "Tester" }
      const token = generateToken(user)
      assert.ok(token && typeof token === "string")

      const verified = verifyToken(token)
      assert.ok(verified)
      assert.equal(verified.userId, 42)
      assert.equal(verified.email, "tester@tdl.com")
    })

    it("rejects invalid and tampered tokens", () => {
      const invalid = verifyToken("fake.token.value")
      assert.equal(invalid, null)
    })
  })

  describe("3. Live SEO Analysis Engine", () => {
    it("validates invalid URLs", async () => {
      await assert.rejects(async () => {
        await analyzeWebsite("not-a-valid-url-at-all-::-::")
      })
    })

    it("analyzes a website and returns weighted scores and recommendations", async () => {
      const result = await analyzeWebsite("https://example.com")
      assert.ok(result.overall_score >= 0 && result.overall_score <= 100, "Overall score must be 0-100")
      assert.ok(result.technical_score >= 0 && result.technical_score <= 100, "Technical score must be 0-100")
      assert.ok(result.performance_score >= 0 && result.performance_score <= 100, "Performance score must be 0-100")
      assert.ok(result.onpage_score >= 0 && result.onpage_score <= 100, "Onpage score must be 0-100")
      assert.ok(result.mobile_score >= 0 && result.mobile_score <= 100, "Mobile score must be 0-100")
      assert.ok(result.content_score >= 0 && result.content_score <= 100, "Content score must be 0-100")
      assert.ok(Array.isArray(result.opportunities), "Opportunities must be an array")
      assert.ok(result.opportunities.length >= 2, "Should return actionable recommendations")
    })
  })

  describe("4. Endpoints & API Integration", () => {
    it("GET /api/health returns system and database status", async () => {
      const res = await makeRequest("/api/health")
      assert.equal(res.status, 200)
      assert.equal(res.data.status, "healthy")
      assert.equal(res.data.database, "connected")
    })

    it("POST /api/auth/login with invalid credentials returns 401", async () => {
      const res = await makeRequest("/api/auth/login", {
        method: "POST",
        body: { email: "admin@tdltechsphere.com", password: "WrongPassword!" },
      })
      assert.equal(res.status, 401)
      assert.equal(res.data.success, false)
    })

    it("POST /api/auth/login with valid admin credentials returns JWT", async () => {
      const res = await makeRequest("/api/auth/login", {
        method: "POST",
        body: { email: "admin@tdltechsphere.com", password: "Admin@TDL2026!" },
      })
      assert.equal(res.status, 200)
      assert.equal(res.data.success, true)
      assert.ok(res.data.token)
      adminToken = res.data.token
    })

    it("GET /api/auth/me requires authentication", async () => {
      const unauthed = await makeRequest("/api/auth/me")
      assert.equal(unauthed.status, 401)

      const authed = await makeRequest("/api/auth/me", {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      assert.equal(authed.status, 200)
      assert.equal(authed.data.user.email, "admin@tdltechsphere.com")
    })

    it("POST /api/audit runs live audit and saves to database", async () => {
      const res = await makeRequest("/api/audit", {
        method: "POST",
        body: { url: "https://example.com" },
      })
      assert.equal(res.status, 201)
      assert.equal(res.data.success, true)
      assert.ok(res.data.data.id, "Audit record should have generated DB id")
      assert.ok(res.data.data.overall_score >= 0)

      const auditId = res.data.data.id

      // Fetch single audit
      const getRes = await makeRequest(`/api/audit/${auditId}`)
      assert.equal(getRes.status, 200)
      assert.equal(getRes.data.data.id, auditId)

      // Fetch printable report
      const exportRes = await makeRequest(`/api/audit/${auditId}/export`)
      assert.equal(exportRes.status, 200)
      assert.ok(exportRes.raw.includes("TDL TechSphere"))
    })

    it("POST /api/leads validates fields and persists customer enquiry", async () => {
      // Invalid email
      const badRes = await makeRequest("/api/leads", {
        method: "POST",
        body: { name: "Ananya", email: "notanemail", message: "Need SEO" },
      })
      assert.equal(badRes.status, 400)

      // Valid enquiry
      const goodRes = await makeRequest("/api/leads", {
        method: "POST",
        body: {
          name: "Ananya Sharma",
          email: "ananya@fintechscale.in",
          message: "Looking for complete Technical SEO and local search expansion.",
          packageTier: "ADVANCED",
        },
      })
      assert.equal(goodRes.status, 201)
      assert.equal(goodRes.data.success, true)
      assert.ok(goodRes.data.ref_code.startsWith("TDL-2026-"), "Must return valid formatted reference code")

      const leadId = goodRes.data.lead.id

      // Admin updates status
      const updateRes = await makeRequest(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { status: "contacted", internal_notes: "Scheduled discovery call for Thursday." },
      })
      assert.equal(updateRes.status, 200)
      assert.equal(updateRes.data.data.status, "contacted")
    })

    it("GET /api/leads/export/csv exports leads in CSV format", async () => {
      const res = await makeRequest("/api/leads/export/csv", {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      assert.equal(res.status, 200)
      assert.ok(res.headers["content-type"]?.includes("text/csv"))
      assert.ok(res.raw.includes("Ref Code,Name,Email"))
    })

    it("GET /api/packages returns available tiers", async () => {
      const res = await makeRequest("/api/packages")
      assert.equal(res.status, 200)
      assert.equal(res.data.data.length, 3)
      assert.equal(res.data.data[0].tier, "BASIC")
    })

    it("POST /api/newsletter/subscribe handles new and duplicate subscriptions", async () => {
      const testEmail = `news-${Date.now()}@test.com`
      const res1 = await makeRequest("/api/newsletter/subscribe", {
        method: "POST",
        body: { email: testEmail, source: "footer" },
      })
      assert.equal(res1.status, 201)
      assert.equal(res1.data.alreadySubscribed, false)

      // Duplicate check
      const res2 = await makeRequest("/api/newsletter/subscribe", {
        method: "POST",
        body: { email: testEmail, source: "footer" },
      })
      assert.equal(res2.status, 200)
      assert.equal(res2.data.alreadySubscribed, true)
    })

    it("GET /api/stats/dashboard returns comprehensive agency analytics", async () => {
      const res = await makeRequest("/api/stats/dashboard", {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
      assert.equal(res.status, 200)
      assert.ok(res.data.data.metrics.totalLeads >= 1)
      assert.ok(res.data.data.metrics.totalAudits >= 1)
      assert.ok(res.data.data.metrics.newsletterSubscribers >= 1)
      assert.ok(res.data.data.recentLeads.length > 0)
    })
  })

  it("99. Closes test HTTP server and database", async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve())
    })
  })
})
