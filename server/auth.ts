import type { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import { getDb } from "./db.js"

const JWT_SECRET = process.env.JWT_SECRET || "tdl-techsphere-super-secure-jwt-secret-key-2026"
const TOKEN_EXPIRY = "24h"

export interface AuthUser {
  userId: number
  email: string
  role: string
  name: string
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser
}

export function hashPassword(plainText: string): string {
  return bcrypt.hashSync(plainText, 10)
}

export function comparePassword(plainText: string, hash: string): boolean {
  return bcrypt.compareSync(plainText, hash)
}

export function generateToken(user: { id: number; email: string; role: string; name: string }): string {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY },
  )
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser
    return decoded
  } catch {
    return null
  }
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization
  let token: string | undefined

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1]
  } else if (req.headers["x-access-token"]) {
    token = String(req.headers["x-access-token"])
  }

  if (!token) {
    res.status(401).json({
      success: false,
      error: "Authentication required. Please log in.",
    })
    return
  }

  const payload = verifyToken(token)
  if (!payload) {
    res.status(401).json({
      success: false,
      error: "Invalid or expired session token. Please log in again.",
    })
    return
  }

  // Verify user still exists in database
  const db = getDb()
  const user = db.prepare("SELECT id, name, email, role FROM users WHERE id = ?").get(payload.userId) as
    | { id: number; name: string; email: string; role: string }
    | undefined

  if (!user) {
    res.status(401).json({
      success: false,
      error: "User account no longer exists.",
    })
    return
  }

  req.user = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }

  next()
}
