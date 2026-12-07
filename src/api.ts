// API client for TDL TechSphere SEO Backend

export interface AuditRecord {
  id: number
  url: string
  hostname: string
  overall_score: number
  technical_score: number
  performance_score: number
  onpage_score: number
  mobile_score: number
  content_score: number
  response_time_ms: number
  page_size_kb: number
  meta_title: string
  meta_description: string
  h1_count: number
  h1_sample: string
  images_count: number
  images_missing_alt: number
  has_ssl: boolean
  has_canonical: boolean
  has_robots: boolean
  has_sitemap: boolean
  opportunities: string[]
  created_at: string
}

export interface LeadRecord {
  id: number
  ref_code: string
  name: string
  email: string
  website_or_goal: string
  package_tier: string
  status: "new" | "in_review" | "contacted" | "proposal_sent" | "closed"
  internal_notes?: string
  created_at: string
}

export interface PackageRecord {
  id: number
  tier: "BASIC" | "STANDARD" | "ADVANCED"
  headline: string
  price_usd: number
  price_inr: number
  color: string
  popular: boolean
  features: string[]
  deliverables: string[]
}

export interface DashboardStats {
  metrics: {
    totalLeads: number
    totalAudits: number
    averageAuditScore: number
    newsletterSubscribers: number
  }
  leadsByStatus: Record<string, number>
  recentLeads: LeadRecord[]
  recentAudits: Array<{
    id: number
    url: string
    hostname: string
    overall_score: number
    response_time_ms: number
    created_at: string
  }>
}

const API_BASE = ""

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem("tdl_admin_token")
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// 1. Audit API
export async function runWebsiteAudit(url: string): Promise<AuditRecord> {
  const res = await fetch(`${API_BASE}/api/audit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to analyze website.")
  }
  return data.data
}

export async function getAuditsList(page = 1, limit = 10, search = ""): Promise<{ data: AuditRecord[]; total: number }> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), search })
  const res = await fetch(`${API_BASE}/api/audits?${query}`)
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to fetch audits.")
  }
  return { data: data.data, total: data.pagination.total }
}

// 2. Leads API
export async function submitLead(payload: {
  name: string
  email: string
  message: string
  packageTier?: string
  website?: string
}): Promise<{ ref_code: string; lead: LeadRecord }> {
  const res = await fetch(`${API_BASE}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to submit enquiry.")
  }
  return { ref_code: data.ref_code, lead: data.lead }
}

export async function getLeadsList(
  status = "",
  search = "",
  page = 1,
  limit = 20,
): Promise<{ data: LeadRecord[]; total: number }> {
  const query = new URLSearchParams({ status, search, page: String(page), limit: String(limit) })
  const res = await fetch(`${API_BASE}/api/leads?${query}`, {
    headers: { ...getAuthHeader() },
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to fetch leads.")
  }
  return { data: data.data, total: data.pagination.total }
}

export async function updateLeadStatus(
  id: number,
  status: string,
  internal_notes?: string,
): Promise<LeadRecord> {
  const res = await fetch(`${API_BASE}/api/leads/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify({ status, internal_notes }),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to update lead.")
  }
  return data.data
}

export async function deleteLeadRecord(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/api/leads/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeader() },
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to delete lead.")
  }
}

// 3. Packages API
export async function getPackages(): Promise<PackageRecord[]> {
  const res = await fetch(`${API_BASE}/api/packages`)
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to fetch packages.")
  }
  return data.data
}

// 4. Newsletter API
export async function subscribeNewsletter(email: string, source = "footer"): Promise<{ message: string; alreadySubscribed: boolean }> {
  const res = await fetch(`${API_BASE}/api/newsletter/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, source }),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to subscribe.")
  }
  return { message: data.message, alreadySubscribed: data.alreadySubscribed }
}

export async function getSubscribersList(): Promise<Array<{ id: number; email: string; source: string; created_at: string }>> {
  const res = await fetch(`${API_BASE}/api/newsletter`, {
    headers: { ...getAuthHeader() },
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to fetch subscribers.")
  }
  return data.data
}

// 5. Auth API
export async function loginAdmin(
  email: string,
  password: string,
): Promise<{ token: string; user: { id: number; name: string; email: string; role: string } }> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Login failed.")
  }
  localStorage.setItem("tdl_admin_token", data.token)
  return data
}

export async function verifyAdminSession(): Promise<boolean> {
  const token = localStorage.getItem("tdl_admin_token")
  if (!token) return false
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    return res.ok && data.success
  } catch {
    return false
  }
}

export function logoutAdmin(): void {
  localStorage.removeItem("tdl_admin_token")
}

// 6. Dashboard Stats API
export async function getDashboardStats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/stats/dashboard`, {
    headers: { ...getAuthHeader() },
  })
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Failed to load dashboard stats.")
  }
  return data.data
}
