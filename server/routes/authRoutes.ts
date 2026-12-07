import { Router } from "express"
import { getDb } from "../db.js"
import { comparePassword, hashPassword, generateToken, requireAuth, type AuthenticatedRequest } from "../auth.js"

const router = Router()

// POST /api/auth/login
router.post("/login", (req, res) => {
  const { email, password } = req.body || {}

  if (!email || typeof email !== "string" || !password || typeof password !== "string") {
    res.status(400).json({
      success: false,
      error: "Please provide both email and password.",
    })
    return
  }

  const cleanEmail = email.trim().toLowerCase()
  const db = getDb()
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail) as
    | { id: number; name: string; email: string; password_hash: string; role: string }
    | undefined

  if (!user || !comparePassword(password, user.password_hash)) {
    res.status(401).json({
      success: false,
      error: "Invalid email or password.",
    })
    return
  }

  const token = generateToken(user)
  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  })
})

// GET /api/auth/me
router.get("/me", requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    success: true,
    user: req.user,
  })
})

// POST /api/auth/change-password
router.post("/change-password", requireAuth, (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = req.body || {}
  if (!currentPassword || !newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
    res.status(400).json({
      success: false,
      error: "New password must be at least 8 characters long.",
    })
    return
  }

  const db = getDb()
  const user = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user!.userId) as
    | { password_hash: string }
    | undefined

  if (!user || !comparePassword(currentPassword, user.password_hash)) {
    res.status(400).json({
      success: false,
      error: "Current password is incorrect.",
    })
    return
  }

  const newHash = hashPassword(newPassword)
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(newHash, req.user!.userId)

  res.json({
    success: true,
    message: "Password updated successfully.",
  })
})

// POST /api/auth/logout
router.post("/logout", (_req, res) => {
  res.json({
    success: true,
    message: "Logged out successfully.",
  })
})

export default router
