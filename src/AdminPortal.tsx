import { useState, useEffect, useCallback } from "react"
import {
  loginAdmin,
  verifyAdminSession,
  logoutAdmin,
  getDashboardStats,
  getLeadsList,
  updateLeadStatus,
  deleteLeadRecord,
  getSubscribersList,
  getAuditsList,
  type DashboardStats,
  type LeadRecord,
  type AuditRecord,
} from "./api"

interface AdminPortalProps {
  isOpen: boolean
  onClose: () => void
}

export default function AdminPortal({ isOpen, onClose }: AdminPortalProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [email, setEmail] = useState("admin@tdltechsphere.com")
  const [password, setPassword] = useState("Admin@TDL2026!")
  const [loginError, setLoginError] = useState("")
  const [isLoggingIn, setIsLoggingIn] = useState(false)

  // Portal tabs: 'overview' | 'leads' | 'audits' | 'subscribers'
  const [activeTab, setActiveTab] = useState<"overview" | "leads" | "audits" | "subscribers">("overview")

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [leads, setLeads] = useState<LeadRecord[]>([])
  const [audits, setAudits] = useState<AuditRecord[]>([])
  const [subscribers, setSubscribers] = useState<Array<{ id: number; email: string; source: string; created_at: string }>>([])

  const [leadStatusFilter, setLeadStatusFilter] = useState("all")
  const [leadSearch, setLeadSearch] = useState("")
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [actionMessage, setActionMessage] = useState("")

  const checkAuth = useCallback(async () => {
    const isAuthed = await verifyAdminSession()
    setIsAuthenticated(isAuthed)
    if (isAuthed) {
      loadPortalData()
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      checkAuth()
    }
  }, [isOpen, checkAuth])

  const loadPortalData = async () => {
    setIsLoadingData(true)
    try {
      const [statsData, leadsRes, auditsRes, subsData] = await Promise.all([
        getDashboardStats().catch(() => null),
        getLeadsList(leadStatusFilter, leadSearch).catch(() => ({ data: [], total: 0 })),
        getAuditsList(1, 15).catch(() => ({ data: [], total: 0 })),
        getSubscribersList().catch(() => []),
      ])
      if (statsData) setStats(statsData)
      setLeads(leadsRes.data)
      setAudits(auditsRes.data)
      setSubscribers(subsData)
    } finally {
      setIsLoadingData(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError("")
    setIsLoggingIn(true)
    try {
      await loginAdmin(email, password)
      setIsAuthenticated(true)
      await loadPortalData()
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Invalid credentials"
      setLoginError(errorMsg)
    } finally {
      setIsLoggingIn(false)
    }
  }

  const handleLogout = () => {
    logoutAdmin()
    setIsAuthenticated(false)
    setStats(null)
  }

  const handleStatusChange = async (leadId: number, newStatus: string) => {
    try {
      await updateLeadStatus(leadId, newStatus)
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: newStatus as LeadRecord["status"] } : l)),
      )
      setActionMessage(`Lead #${leadId} status updated to ${newStatus}`)
      setTimeout(() => setActionMessage(""), 3500)
    } catch {
      alert("Failed to update status")
    }
  }

  const handleDeleteLead = async (leadId: number) => {
    if (!confirm(`Are you sure you want to delete lead #${leadId}?`)) return
    try {
      await deleteLeadRecord(leadId)
      setLeads((prev) => prev.filter((l) => l.id !== leadId))
      setActionMessage(`Lead #${leadId} deleted.`)
      setTimeout(() => setActionMessage(""), 3500)
    } catch {
      alert("Failed to delete lead")
    }
  }

  const handleExportCsv = () => {
    const token = localStorage.getItem("tdl_admin_token")
    window.open(`/api/leads/export/csv?token=${token}`, "_blank")
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 lg:p-6"
      style={{
        background: "rgba(3, 7, 18, 0.85)",
        backdropFilter: "blur(16px)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl border"
        style={{
          background: "var(--theme-surface-elevated, #0d1526)",
          borderColor: "rgba(14, 165, 233, 0.3)",
          color: "var(--theme-text-primary, #f8fafc)",
        }}
      >
        {/* Top Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
          style={{
            borderColor: "rgba(14, 165, 233, 0.2)",
            background: "rgba(14, 165, 233, 0.05)",
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm text-white"
              style={{ background: "linear-gradient(135deg, #0ea5e9, #6366f1)" }}
            >
              T
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-lg text-content">
                  TDL Agency Command Center
                </h3>
                <span className="font-mono-data text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  SQLite Persistence Active
                </span>
              </div>
              <p className="text-xs text-muted-copy">
                Real-time SEO audits, customer leads, and growth analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs text-muted-copy hover:text-red-400 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-red-400/50 transition-colors"
              >
                Log Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-copy hover:text-white bg-slate-800/60 hover:bg-slate-800 transition-colors"
              aria-label="Close portal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!isAuthenticated ? (
            /* Login Form */
            <div className="max-w-md mx-auto py-8">
              <div className="text-center mb-8">
                <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center text-cyan-400 bg-cyan-500/10 border border-cyan-500/30">
                  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0110 0v4" />
                  </svg>
                </div>
                <h4 className="font-display font-bold text-2xl text-content">
                  Agency Staff Sign In
                </h4>
                <p className="text-sm text-muted-copy mt-1">
                  Authenticate to access the persistent CRM and audit database
                </p>
              </div>

              {loginError && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono-data text-muted-copy mb-1">
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none bg-slate-900 border border-slate-700 focus:border-cyan-500 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono-data text-muted-copy mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm outline-none bg-slate-900 border border-slate-700 focus:border-cyan-500 text-white"
                  />
                </div>

                <div className="p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/20 text-xs text-cyan-300">
                  <span className="font-bold">Demo Admin Credentials:</span>
                  <div className="font-mono-data mt-1">admin@tdltechsphere.com / Admin@TDL2026!</div>
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity hover:opacity-90 flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg, #0ea5e9, #6366f1)" }}
                >
                  {isLoggingIn ? "Authenticating…" : "Sign In to Portal →"}
                </button>
              </form>
            </div>
          ) : (
            /* Authenticated Portal Dashboard */
            <div>
              {actionMessage && (
                <div className="mb-4 p-3 rounded-xl bg-green-500/15 border border-green-500/30 text-green-400 text-xs flex items-center gap-2 animate-fade-in">
                  <span>✓</span> {actionMessage}
                </div>
              )}

              {/* Navigation Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-6">
                {[
                  { id: "overview", label: "Overview & KPIs" },
                  { id: "leads", label: `Enquiries (${leads.length})` },
                  { id: "audits", label: `Audits Run (${audits.length})` },
                  { id: "subscribers", label: `Newsletter (${subscribers.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === tab.id
                        ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"
                        : "text-muted-copy hover:text-white hover:bg-slate-800/50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={loadPortalData}
                  disabled={isLoadingData}
                  className="ml-auto text-xs px-3 py-1.5 rounded-lg border border-slate-700 text-muted-copy hover:text-white"
                >
                  {isLoadingData ? "Refreshing…" : "↻ Refresh Data"}
                </button>
              </div>

              {/* Tab 1: Overview */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                      <p className="text-xs text-muted-copy uppercase tracking-wider mb-1">
                        Total Client Leads
                      </p>
                      <p className="font-mono-data text-2xl font-bold text-cyan-400">
                        {stats?.metrics.totalLeads ?? leads.length}
                      </p>
                      <span className="text-[11px] text-green-400 font-mono-data">
                        Real enquiries stored in DB
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                      <p className="text-xs text-muted-copy uppercase tracking-wider mb-1">
                        Total Audits Conducted
                      </p>
                      <p className="font-mono-data text-2xl font-bold text-indigo-400">
                        {stats?.metrics.totalAudits ?? audits.length}
                      </p>
                      <span className="text-[11px] text-indigo-300 font-mono-data">
                        Live scanner records
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                      <p className="text-xs text-muted-copy uppercase tracking-wider mb-1">
                        Average SEO Health
                      </p>
                      <p className="font-mono-data text-2xl font-bold text-emerald-400">
                        {stats?.metrics.averageAuditScore ?? 84}%
                      </p>
                      <span className="text-[11px] text-muted-copy font-mono-data">
                        Benchmark across scans
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                      <p className="text-xs text-muted-copy uppercase tracking-wider mb-1">
                        Subscribers
                      </p>
                      <p className="font-mono-data text-2xl font-bold text-orange-400">
                        {stats?.metrics.newsletterSubscribers ?? subscribers.length}
                      </p>
                      <span className="text-[11px] text-muted-copy font-mono-data">
                        Active newsletter list
                      </span>
                    </div>
                  </div>

                  {/* Recent Leads Preview */}
                  <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display font-bold text-base text-content">
                        Latest Enquiries & Strategy Requests
                      </h4>
                      <button
                        type="button"
                        onClick={() => setActiveTab("leads")}
                        className="text-xs text-cyan-400 hover:underline"
                      >
                        View all leads →
                      </button>
                    </div>

                    {leads.length === 0 ? (
                      <p className="text-sm text-muted-copy py-4 text-center">No leads recorded yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {leads.slice(0, 4).map((l) => (
                          <div
                            key={l.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 gap-2"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono-data text-xs font-bold text-cyan-400">
                                  {l.ref_code}
                                </span>
                                <span className="font-semibold text-sm text-content">{l.name}</span>
                                <span className="text-xs text-muted-copy">({l.email})</span>
                              </div>
                              <p className="text-xs text-muted-copy mt-0.5 line-clamp-1">
                                {l.website_or_goal}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[11px] font-mono-data px-2 py-0.5 rounded ${
                                  l.status === "new"
                                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                    : l.status === "contacted"
                                      ? "bg-blue-500/20 text-blue-400"
                                      : "bg-green-500/20 text-green-400"
                                }`}
                              >
                                {l.status}
                              </span>
                              <span className="text-xs text-muted-copy">
                                {new Date(l.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Leads Management */}
              {activeTab === "leads" && (
                <div className="space-y-4">
                  {/* Filters & Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={leadStatusFilter}
                        onChange={(e) => {
                          setLeadStatusFilter(e.target.value)
                          getLeadsList(e.target.value, leadSearch).then((r) => setLeads(r.data))
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white outline-none"
                      >
                        <option value="all">All Statuses</option>
                        <option value="new">New</option>
                        <option value="in_review">In Review</option>
                        <option value="contacted">Contacted</option>
                        <option value="proposal_sent">Proposal Sent</option>
                        <option value="closed">Closed</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Search leads..."
                        value={leadSearch}
                        onChange={(e) => {
                          setLeadSearch(e.target.value)
                          getLeadsList(leadStatusFilter, e.target.value).then((r) => setLeads(r.data))
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white outline-none w-48"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/30 flex items-center gap-1.5 transition-colors"
                    >
                      <span>↓</span> Export CSV
                    </button>
                  </div>

                  {/* Leads Table */}
                  <div className="rounded-xl border border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-muted-copy uppercase tracking-wider font-mono-data border-b border-slate-800">
                        <tr>
                          <th className="p-3">Ref</th>
                          <th className="p-3">Client</th>
                          <th className="p-3">Tier</th>
                          <th className="p-3">Website / Goal</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Date</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                        {leads.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-6 text-center text-muted-copy">
                              No enquiries match your filter.
                            </td>
                          </tr>
                        ) : (
                          leads.map((l) => (
                            <tr key={l.id} className="hover:bg-slate-900/40 transition-colors">
                              <td className="p-3 font-mono-data text-cyan-400 font-bold">
                                {l.ref_code}
                              </td>
                              <td className="p-3">
                                <div className="font-semibold text-content">{l.name}</div>
                                <div className="text-muted-copy">{l.email}</div>
                              </td>
                              <td className="p-3 font-mono-data text-indigo-400">
                                {l.package_tier}
                              </td>
                              <td className="p-3 max-w-xs truncate text-muted-copy">
                                {l.website_or_goal}
                              </td>
                              <td className="p-3">
                                <select
                                  value={l.status}
                                  onChange={(e) => handleStatusChange(l.id, e.target.value)}
                                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono-data text-white outline-none"
                                >
                                  <option value="new">new</option>
                                  <option value="in_review">in_review</option>
                                  <option value="contacted">contacted</option>
                                  <option value="proposal_sent">proposal_sent</option>
                                  <option value="closed">closed</option>
                                </select>
                              </td>
                              <td className="p-3 text-muted-copy font-mono-data">
                                {new Date(l.created_at).toLocaleDateString()}
                              </td>
                              <td className="p-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLead(l.id)}
                                  className="text-red-400 hover:text-red-300 transition-colors"
                                  title="Delete lead"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab 3: Website Audits */}
              {activeTab === "audits" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-muted-copy uppercase tracking-wider font-mono-data border-b border-slate-800">
                        <tr>
                          <th className="p-3">ID</th>
                          <th className="p-3">Target URL</th>
                          <th className="p-3">Overall Score</th>
                          <th className="p-3">Response Time</th>
                          <th className="p-3">Date</th>
                          <th className="p-3 text-right">Report</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                        {audits.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-muted-copy">
                              No audits in database. Run one from the homepage!
                            </td>
                          </tr>
                        ) : (
                          audits.map((a) => (
                            <tr key={a.id} className="hover:bg-slate-900/40 transition-colors">
                              <td className="p-3 font-mono-data text-muted-copy">#{a.id}</td>
                              <td className="p-3">
                                <div className="font-semibold text-content line-clamp-1">{a.url}</div>
                                <div className="text-muted-copy text-[11px]">{a.meta_title || a.hostname}</div>
                              </td>
                              <td className="p-3">
                                <span
                                  className={`font-mono-data font-bold px-2 py-0.5 rounded ${
                                    a.overall_score >= 80
                                      ? "bg-green-500/20 text-green-400"
                                      : a.overall_score >= 60
                                        ? "bg-amber-500/20 text-amber-400"
                                        : "bg-red-500/20 text-red-400"
                                  }`}
                                >
                                  {a.overall_score}/100
                                </span>
                              </td>
                              <td className="p-3 font-mono-data text-muted-copy">{a.response_time_ms}ms</td>
                              <td className="p-3 font-mono-data text-muted-copy">
                                {new Date(a.created_at).toLocaleDateString()}
                              </td>
                              <td className="p-3 text-right">
                                <a
                                  href={`/api/audit/${a.id}/export`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-cyan-400 hover:underline font-medium"
                                >
                                  View Report ↗
                                </a>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab 4: Newsletter Subscribers */}
              {activeTab === "subscribers" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-muted-copy uppercase tracking-wider font-mono-data border-b border-slate-800">
                        <tr>
                          <th className="p-3">Email</th>
                          <th className="p-3">Source</th>
                          <th className="p-3">Subscribed On</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                        {subscribers.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="p-6 text-center text-muted-copy">
                              No subscribers recorded yet.
                            </td>
                          </tr>
                        ) : (
                          subscribers.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-900/40 transition-colors">
                              <td className="p-3 font-semibold text-content">{s.email}</td>
                              <td className="p-3 font-mono-data text-muted-copy">{s.source}</td>
                              <td className="p-3 font-mono-data text-muted-copy">
                                {new Date(s.created_at).toLocaleString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
