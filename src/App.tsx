import { useState, useEffect, useRef, useCallback, type ReactNode } from "react"
import { runWebsiteAudit, submitLead, subscribeNewsletter, type AuditRecord } from "./api"
import AdminPortal from "./AdminPortal"

// ─────────────────────────────────────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

function useReveal(threshold = 0.12) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.querySelectorAll(".reveal").forEach((n) =>
            n.classList.add("visible"),
          )
          obs.disconnect()
        }
      },
      { threshold },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [threshold])
  return ref
}

function useCounter(target: number, active: boolean, duration = 1800) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!active) return
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setVal(Math.round(eased * target))
      if (t < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [active, target, duration])
  return val
}

// ─────────────────────────────────────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────────────────────────────────────
const I = {
  Arrow: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  Check: ({ size = 14 }: { size?: number }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Chevron: () => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  Menu: () => (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <line x1="3" y1="7" x2="21" y2="7" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="17" x2="21" y2="17" />
    </svg>
  ),
  X: () => (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Plus: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Minus: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  TrendUp: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
  LinkedIn: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  ),
  Instagram: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  ),
  YouTube: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58A2.78 2.78 0 0 0 3.41 19.6C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.95A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z" />
      <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="white" />
    </svg>
  ),
  Mail: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Pin: () => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  ),
  Search: () => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="20" y1="20" x2="16.2" y2="16.2" />
    </svg>
  ),
  Sun: () => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
    </svg>
  ),
  Moon: () => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
    </svg>
  ),
}

type Theme = "light" | "dark"

function getInitialTheme(): Theme {
  try {
    const savedTheme = localStorage.getItem("tdl-theme")
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme
  } catch {
    // Storage can be unavailable in privacy-restricted contexts.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

const initialTheme = getInitialTheme()
document.documentElement.dataset.theme = initialTheme
document.documentElement.style.colorScheme = initialTheme

// ─────────────────────────────────────────────────────────────────────────────
// SCROLL PROGRESS BAR
// ─────────────────────────────────────────────────────────────────────────────
function ScrollProgress() {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    const handler = () => {
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement
      setPct((scrollTop / (scrollHeight - clientHeight)) * 100)
    }
    window.addEventListener("scroll", handler, { passive: true })
    return () => window.removeEventListener("scroll", handler)
  }, [])
  return <div className="scroll-progress" style={{ width: `${pct}%` }} />
}

// ─────────────────────────────────────────────────────────────────────────────
// PARTICLE CANVAS
// ─────────────────────────────────────────────────────────────────────────────
function ParticleCanvas({
  mouseX,
  mouseY,
}: Record<"mouseX" | "mouseY", number>) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)
  const particlesRef = useRef<Array<{
    x: number
    y: number
    vx: number
    vy: number
    r: number
    alpha: number
    type: string
  }>>([])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const resize = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    resize()
    window.addEventListener("resize", resize)

    const isMobile = window.innerWidth < 768
    const count = isMobile ? 25 : 55
    const keywords = [
      "SEO",
      "Rank #1",
      "Traffic",
      "Links",
      "CWV",
      "GA4",
      "SERP",
      "KW",
    ]
    const types = ["dot", "dot", "dot", "dot", "keyword", "node"]

    particlesRef.current = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 2 + 1,
      alpha: Math.random() * 0.4 + 0.1,
      type: types[i % types.length],
    }))

    let kwIdx = 0

    const draw = () => {
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)
      const pts = particlesRef.current
      const mx = mouseX * w
      const my = mouseY * h

      pts.forEach((p) => {
        // subtle mouse attraction
        const dx = mx - p.x
        const dy = my - p.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < 180) {
          p.vx += dx * 0.000015
          p.vy += dy * 0.000015
        }
        p.vx *= 0.995
        p.vy *= 0.995
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0) p.x = w
        if (p.x > w) p.x = 0
        if (p.y < 0) p.y = h
        if (p.y > h) p.y = 0
      })

      // Lines
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x
          const dy = pts[i].y - pts[j].y
          const d = Math.sqrt(dx * dx + dy * dy)
          if (d < 110) {
            ctx.beginPath()
            ctx.moveTo(pts[i].x, pts[i].y)
            ctx.lineTo(pts[j].x, pts[j].y)
            ctx.strokeStyle = `rgba(14,165,233,${0.08 * (1 - d / 110)})`
            ctx.lineWidth = 0.6
            ctx.stroke()
          }
        }
      }

      // Dots
      pts.forEach((p, i) => {
        if (p.type === "keyword") {
          const label = keywords[i % keywords.length]
          ctx.font = "10px JetBrains Mono"
          ctx.fillStyle = `rgba(34,211,238,${p.alpha * 0.7})`
          ctx.fillText(label, p.x - 12, p.y + 3)
          ctx.beginPath()
          ctx.arc(p.x - 16, p.y, 3, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(14,165,233,${p.alpha})`
          ctx.fill()
        } else if (p.type === "node") {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(99,102,241,${p.alpha * 0.3})`
          ctx.fill()
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(99,102,241,${p.alpha})`
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(14,165,233,${p.alpha})`
          ctx.fill()
        }
      })

      kwIdx++
      animRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener("resize", resize)
    }
  }, [])

  // update mouse reactivity without re-running effect
  useEffect(() => {}, [mouseX, mouseY])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.75 }}
    />
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────
function HeroDashboard({ tiltX, tiltY }: Record<"tiltX" | "tiltY", number>) {
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 800)
    return () => clearTimeout(t)
  }, [])

  const graphPts = [72, 60, 68, 45, 38, 28, 20, 12, 6, 4]
  const W = 280,
    H = 70
  const toSVG = (pts: number[]) =>
    pts.map((y, i) => `${(i / (pts.length - 1)) * W},${y * (H / 80)}`).join(" ")
  const svgPts = toSVG(graphPts)

  return (
    <div
      className="relative w-full max-w-lg mx-auto lg:ml-auto"
      style={{
        transform: `perspective(1200px) rotateX(${tiltY * 6}deg) rotateY(${tiltX * 8}deg)`,
        transition: "transform 0.15s ease-out",
      }}
    >
      {/* Outer glow */}
      <div
        className="absolute -inset-6 rounded-3xl opacity-20"
        style={{
          background: "radial-gradient(ellipse, #0ea5e9 0%, transparent 70%)",
          filter: "blur(24px)",
        }}
      />

      {/* Main card */}
      <div
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: "var(--theme-panel-gradient)",
          border: "1px solid rgba(14,165,233,0.2)",
          boxShadow: "var(--theme-shadow-panel)",
        }}
      >
        {/* Top bar */}
        <div
          className="flex items-center justify-between px-5 py-3.5"
          style={{
            borderBottom: "1px solid var(--theme-border-subtle)",
            background: "var(--theme-surface-soft)",
          }}
        >
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 opacity-70" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 opacity-70" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 opacity-70" />
          </div>
          <p className="font-mono-data text-muted-copy text-xs">
            seo-analytics.tdl
          </p>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="font-mono-data text-success text-xs">live</span>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Metric grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: "Organic Traffic",
                val: "+147%",
                color: "var(--theme-accent-text)",
                icon: "↑",
              },
              {
                label: "Ranking Keywords",
                val: "+83",
                color: "var(--theme-indigo-text)",
                icon: "↑",
              },
              {
                label: "Search Visibility",
                val: "84.6%",
                color: "var(--theme-success-text)",
                icon: "●",
              },
              {
                label: "Conversions",
                val: "+42%",
                color: "var(--theme-orange-text)",
                icon: "↑",
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl p-3"
                style={{
                  background: "var(--theme-surface-soft)",
                  border: "1px solid var(--theme-border-subtle)",
                }}
              >
                <p className="text-muted-copy text-xs mb-1 leading-tight">
                  {m.label}
                </p>
                <p
                  className="font-mono-data font-bold text-xl leading-none"
                  style={{ color: m.color }}
                >
                  {m.val}
                </p>
              </div>
            ))}
          </div>

          {/* Animated line chart */}
          <div
            className="rounded-xl overflow-hidden"
            style={{
              background: "var(--theme-surface-soft)",
              border: "1px solid var(--theme-border-subtle)",
            }}
          >
            <div className="flex items-center justify-between px-4 pt-3 pb-1">
              <span className="font-mono-data text-muted-copy text-xs">
                ORGANIC TRAFFIC
              </span>
              <span className="font-mono-data text-accent text-xs">
                ↑ 147% vs last period
              </span>
            </div>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full"
              style={{ height: "70px" }}
            >
              <defs>
                <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon
                points={`${svgPts} ${W},${H} 0,${H}`}
                fill="url(#heroGrad)"
              />
              <polyline
                points={svgPts}
                fill="none"
                stroke="#0ea5e9"
                strokeWidth="2"
                strokeLinejoin="round"
                style={
                  drawn
                    ? {
                        strokeDasharray: 600,
                        strokeDashoffset: 0,
                        transition: "stroke-dashoffset 2s ease-out",
                      }
                    : { strokeDasharray: 600, strokeDashoffset: 600 }
                }
              />
              {graphPts.map((y, i) => (
                <circle
                  key={i}
                  cx={(i / (graphPts.length - 1)) * W}
                  cy={y * (H / 80)}
                  r="3"
                  fill="#0ea5e9"
                  style={{
                    opacity: drawn ? 1 : 0,
                    transition: `opacity 0.3s ${i * 0.15}s`,
                  }}
                />
              ))}
            </svg>
          </div>

          {/* Keyword ranking list */}
          <div
            className="rounded-xl p-3 space-y-2"
            style={{
              background: "var(--theme-surface-soft)",
              border: "1px solid var(--theme-border-subtle)",
            }}
          >
            <p className="font-mono-data text-muted-copy text-xs mb-2">
              TOP KEYWORD RANKINGS
            </p>
            {[
              { kw: "seo agency india", pos: "#1", delta: "+12" },
              { kw: "technical seo services", pos: "#2", delta: "+8" },
              { kw: "local seo optimization", pos: "#3", delta: "+5" },
            ].map((k) => (
              <div key={k.kw} className="flex items-center justify-between">
                <span className="text-copy text-xs truncate">{k.kw}</span>
                <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                  <span className="font-mono-data text-xs text-success">
                    {k.delta}
                  </span>
                  <span
                    className="font-mono-data text-xs font-semibold px-1.5 py-0.5 rounded"
                    style={{
                      background: "rgba(14,165,233,0.15)",
                      color: "var(--theme-accent-text)",
                    }}
                  >
                    {k.pos}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Notification toast */}
          <div
            className="animate-float-sm flex items-center gap-3 rounded-xl px-3 py-2.5"
            style={{
              background: "rgba(34,197,94,0.1)",
              border: "1px solid rgba(34,197,94,0.25)",
            }}
          >
            <div className="w-7 h-7 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <span className="text-success text-sm">↑</span>
            </div>
            <div>
              <p className="text-success text-xs font-medium">
                &ldquo;seo agency india&rdquo; moved to #1
              </p>
              <p className="text-success text-xs">2 minutes ago</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// NAVBAR
// ─────────────────────────────────────────────────────────────────────────────
function Navbar({
  theme,
  onToggleTheme,
  onOpenPortal,
}: {
  theme: Theme
  onToggleTheme: () => void
  onOpenPortal?: () => void
}) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [
    { label: "Home", href: "#home" },
    { label: "Services", href: "#services" },
    { label: "Process", href: "#process" },
    { label: "Pricing", href: "#pricing" },
    { label: "Results", href: "#results" },
    { label: "FAQ", href: "#faq" },
  ]

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 40)
    window.addEventListener("scroll", h, { passive: true })
    return () => window.removeEventListener("scroll", h)
  }, [])

  return (
    <>
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
        style={
          scrolled
            ? {
                background: "var(--theme-nav)",
                backdropFilter: "blur(20px)",
                borderBottom: "1px solid rgba(14,165,233,0.12)",
                boxShadow: "var(--theme-shadow-sm)",
              }
            : { background: "transparent" }
        }
      >
        <div className="max-w-7xl mx-auto px-5 lg:px-10 flex items-center justify-between h-16">
          {/* Logo */}
          <a
            href="#home"
            className="flex items-center gap-2.5 group"
            aria-label="TDL TechSphere home"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-on-accent font-bold text-sm font-display"
              style={{ background: "var(--theme-action-gradient)" }}
            >
              T
            </div>
            <span className="font-display font-semibold text-sm tracking-tight hidden sm:block">
              TDL <span className="text-accent">TechSphere</span>
            </span>
          </a>

          {/* Desktop links */}
          <div className="hidden lg:flex items-center gap-8">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-copy hover:text-content text-sm transition-colors duration-200 relative group"
              >
                {link.label}
                <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-cyan-400 group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <button
              type="button"
              className="theme-toggle"
              onClick={onToggleTheme}
              aria-label={`Switch to ${
                theme === "dark" ? "light" : "dark"
              } mode`}
              aria-pressed={theme === "dark"}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              <span className="theme-toggle-icon" aria-hidden="true">
                {theme === "dark" ? <I.Sun /> : <I.Moon />}
              </span>
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
            <button
              type="button"
              onClick={onOpenPortal}
              className="px-3 py-1.5 rounded-lg text-xs font-mono-data text-cyan-400 hover:text-white border border-cyan-500/30 hover:border-cyan-400 bg-cyan-500/10 transition-all flex items-center gap-1.5"
              title="Agency Command Center (CRM & Audits)"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              Portal
            </button>
            <a
              href="#audit"
              className="px-5 py-2 rounded-lg text-sm font-semibold text-on-accent transition-all duration-200 hover:opacity-85 hover:scale-105"
              style={{
                background: "var(--theme-action-gradient)",
                boxShadow: "0 0 20px rgba(14,165,233,0.3)",
              }}
            >
              Free SEO Audit
            </a>
          </div>

          <div className="lg:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPortal}
              className="px-2.5 py-1 rounded-lg text-xs font-mono-data text-cyan-400 border border-cyan-500/30 bg-cyan-500/10"
              title="Agency Command Center"
            >
              Portal
            </button>
            <button
              type="button"
              className="theme-toggle theme-toggle-compact"
              onClick={onToggleTheme}
              aria-label={`Switch to ${
                theme === "dark" ? "light" : "dark"
              } mode`}
              aria-pressed={theme === "dark"}
            >
              {theme === "dark" ? <I.Sun /> : <I.Moon />}
            </button>
            <button
              type="button"
              className="text-copy hover:text-content p-1 z-50"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <I.X /> : <I.Menu />}
            </button>
          </div>
        </div>
      </nav>

      {/* Fullscreen mobile menu */}
      <div
        className="mobile-menu fixed inset-0 z-40 lg:hidden flex flex-col justify-center px-8 transition-all duration-500"
        style={{
          background: "var(--theme-mobile-nav)",
          backdropFilter: "blur(24px)",
          opacity: menuOpen ? 1 : 0,
          pointerEvents: menuOpen ? "auto" : "none",
          transform: menuOpen ? "translateY(0)" : "translateY(-8px)",
        }}
      >
        <div className="space-y-6 mt-10">
          {links.map((link, i) => (
            <div
              key={link.label}
              style={{
                transform: menuOpen ? "translateY(0)" : "translateY(20px)",
                opacity: menuOpen ? 1 : 0,
                transition: `transform 0.4s ${i * 0.06}s ease, opacity 0.4s ${i * 0.06}s ease`,
              }}
            >
              <a
                href={link.href}
                className="text-content font-display font-bold text-4xl hover:text-accent transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            </div>
          ))}
        </div>
        <div className="mt-12 space-y-3">
          <a
            href="#audit"
            onClick={() => setMenuOpen(false)}
            className="w-full py-4 rounded-xl font-semibold text-on-accent text-base flex items-center justify-center"
            style={{ background: "var(--theme-action-gradient)" }}
          >
            Get Free SEO Audit
          </a>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false)
              onOpenPortal?.()
            }}
            className="w-full py-3 rounded-xl font-semibold text-cyan-400 border border-cyan-500/40 bg-cyan-500/10 text-sm flex items-center justify-center gap-2"
          >
            Agency Command Center (CRM)
          </button>
        </div>
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO SECTION
// ─────────────────────────────────────────────────────────────────────────────
function HeroSection() {
  const [mouseX, setMouseX] = useState(0.5)
  const [mouseY, setMouseY] = useState(0.5)
  const [visible, setVisible] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100)
    return () => clearTimeout(t)
  }, [])

  const handleMouse = useCallback((e: React.MouseEvent) => {
    const rect = sectionRef.current?.getBoundingClientRect()
    if (!rect) return
    setMouseX((e.clientX - rect.left) / rect.width - 0.5)
    setMouseY((e.clientY - rect.top) / rect.height - 0.5)
  }, [])

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative min-h-screen flex items-center overflow-hidden grain"
      style={{ background: "var(--theme-hero-gradient)" }}
      onMouseMove={handleMouse}
    >
      <ParticleCanvas mouseX={mouseX + 0.5} mouseY={mouseY + 0.5} />

      {/* Radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 65% 45%, rgba(14,165,233,0.07) 0%, transparent 55%)",
        }}
      />

      <div className="max-w-7xl mx-auto px-5 lg:px-10 w-full pt-24 pb-20 relative z-10">
        <div className="grid lg:grid-cols-2 gap-14 lg:gap-8 items-center">
          {/* Left */}
          <div>
            {/* Badge */}
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-8"
              style={{
                border: "1px solid rgba(14,165,233,0.3)",
                background: "rgba(14,165,233,0.06)",
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(16px)",
                transition: "opacity 0.6s 0.1s ease, transform 0.6s 0.1s ease",
              }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="font-mono-data text-accent text-xs tracking-[0.12em]">
                SEO • DATA • GROWTH
              </span>
            </div>

            {/* Headline */}
            <h1 className="font-display font-bold leading-[1.05] tracking-tight mb-6">
              {[
                { text: "Get Found.", em: true, delay: 0.2 },
                { text: "Get Chosen.", em: false, delay: 0.35 },
                { text: "Get Growing.", em: true, delay: 0.5 },
              ].map((line, i) => (
                <span
                  key={i}
                  className="block"
                  style={{
                    fontSize: "clamp(2.4rem, 5vw, 3.8rem)",
                    opacity: visible ? 1 : 0,
                    transform: visible ? "translateY(0)" : "translateY(32px)",
                    transition: `opacity 0.7s ${line.delay}s cubic-bezier(0.16,1,0.3,1), transform 0.7s ${line.delay}s cubic-bezier(0.16,1,0.3,1)`,
                    ...(line.em
                      ? {
                          background: "var(--theme-heading-gradient)",
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                        }
                      : { color: "var(--theme-text-primary)" }),
                  }}
                >
                  {line.text}
                </span>
              ))}
            </h1>

            <p
              className="text-copy text-lg leading-relaxed mb-8 max-w-lg"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(20px)",
                transition:
                  "opacity 0.7s 0.65s ease, transform 0.7s 0.65s ease",
              }}
            >
              Turn search visibility into measurable business growth with
              technical SEO, intelligent content strategy and performance-driven
              optimization.
            </p>

            <div
              className="flex flex-wrap gap-3 mb-12"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? "translateY(0)" : "translateY(16px)",
                transition: "opacity 0.7s 0.8s ease, transform 0.7s 0.8s ease",
              }}
            >
              <a
                href="#audit"
                className="group relative px-7 py-3.5 rounded-xl font-semibold text-on-accent text-sm flex items-center gap-2.5 overflow-hidden animate-glow-pulse hover:scale-105 transition-transform duration-200"
                style={{ background: "var(--theme-action-gradient)" }}
              >
                <span>Get Your Free SEO Audit</span>
                <span className="transition-transform duration-200 group-hover:translate-x-1">
                  <I.Arrow />
                </span>
              </a>
              <a
                href="#process"
                className="px-7 py-3.5 rounded-xl font-medium text-copy text-sm transition-all duration-200 hover:text-content hover:border-slate-500"
                style={{ border: "1px solid var(--theme-border)" }}
              >
                Explore Our SEO Strategy
              </a>
            </div>

            {/* Scroll cue */}
            <div
              className="flex items-center gap-3"
              style={{
                opacity: visible ? 0.5 : 0,
                transition: "opacity 0.7s 1.2s ease",
              }}
            >
              <div className="flex flex-col items-center gap-1">
                <div
                  className="w-px h-8"
                  style={{
                    background:
                      "linear-gradient(to bottom, transparent, #0ea5e9)",
                  }}
                />
                <div className="w-3 h-3 rounded-full border border-cyan-500 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-cyan-400" />
                </div>
              </div>
              <span className="font-mono-data text-xs text-muted-copy tracking-widest">
                SCROLL TO EXPLORE
              </span>
            </div>
          </div>

          {/* Right: Dashboard */}
          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible
                ? "translateY(0) scale(1)"
                : "translateY(30px) scale(0.95)",
              transition:
                "opacity 0.9s 0.5s cubic-bezier(0.16,1,0.3,1), transform 0.9s 0.5s cubic-bezier(0.16,1,0.3,1)",
            }}
          >
            <HeroDashboard tiltX={mouseX} tiltY={mouseY} />
          </div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// MARQUEE STRIP
// ─────────────────────────────────────────────────────────────────────────────
function MarqueeStrip() {
  const items = [
    "TECHNICAL SEO",
    "CONTENT STRATEGY",
    "LOCAL SEO",
    "LINK BUILDING",
    "CORE WEB VITALS",
    "ANALYTICS",
    "KEYWORD RESEARCH",
    "ON-PAGE SEO",
  ]
  const doubled = [...items, ...items]

  return (
    <div
      className="py-5 marquee-track relative overflow-hidden"
      style={{
        background: "var(--theme-nav)",
        borderTop: "1px solid rgba(14,165,233,0.1)",
        borderBottom: "1px solid rgba(14,165,233,0.1)",
      }}
    >
      <div className="marquee-inner animate-marquee">
        {doubled.map((item, i) => (
          <div key={i} className="flex items-center gap-6 mx-6 flex-shrink-0">
            <span className="font-mono-data text-xs tracking-[0.18em] text-muted-copy whitespace-nowrap">
              {item}
            </span>
            <span className="w-1 h-1 rounded-full bg-cyan-500 opacity-40 flex-shrink-0" />
          </div>
        ))}
      </div>
      <p className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-mono-data text-xs tracking-[0.25em] text-accent opacity-70 whitespace-nowrap pointer-events-none">
        BUILT FOR SEARCH. ENGINEERED FOR GROWTH.
      </p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// GROWTH SYSTEM
// ─────────────────────────────────────────────────────────────────────────────
function GrowthSystem() {
  const [activeStep, setActiveStep] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const steps = [
    {
      num: "01",
      label: "DISCOVER",
      desc: "Understand your market, audience and search intent to build a data-backed SEO foundation.",
      color: "#22d3ee",
      textColor: "var(--theme-accent-text)",
      nodeText: "#07111f",
    },
    {
      num: "02",
      label: "AUDIT",
      desc: "Find technical issues, indexing problems and missed opportunities across your entire site.",
      color: "#0ea5e9",
      textColor: "var(--theme-accent-text)",
      nodeText: "#07111f",
    },
    {
      num: "03",
      label: "OPTIMIZE",
      desc: "Improve content, structure, performance and user experience for peak search relevance.",
      color: "#6366f1",
      textColor: "var(--theme-indigo-text)",
      nodeText: "#ffffff",
    },
    {
      num: "04",
      label: "RANK",
      desc: "Build authority with white-hat links and increase search visibility across target keywords.",
      color: "#818cf8",
      textColor: "var(--theme-indigo-text)",
      nodeText: "#07111f",
    },
    {
      num: "05",
      label: "CONVERT",
      desc: "Turn organic visitors into qualified leads with CRO-aligned content and UX.",
      color: "#34d399",
      textColor: "var(--theme-success-text)",
      nodeText: "#07111f",
    },
    {
      num: "06",
      label: "GROW",
      desc: "Continuously measure, test and improve performance for compounding long-term results.",
      color: "#22d3ee",
      textColor: "var(--theme-accent-text)",
      nodeText: "#07111f",
    },
  ]

  const revealRef = useReveal()

  // step cycles while in view
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((p) => (p + 1) % steps.length)
    }, 2400)
    return () => clearInterval(interval)
  }, [steps.length])

  // orbit positions
  const angles = steps.map(
    (_, i) => (i / steps.length) * 2 * Math.PI - Math.PI / 2,
  )
  const R = 140
  const cx = 170,
    cy = 170

  return (
    <section
      id="process"
      className="py-20 lg:py-28 relative overflow-hidden grain"
      style={{ background: "var(--theme-section-gradient)" }}
      ref={revealRef}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-10">
        <div className="text-center mb-14 reveal">
          <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-3">
            THE SYSTEM
          </p>
          <h2 className="font-display font-bold text-4xl lg:text-5xl text-content leading-tight tracking-tight">
            SEO Isn&rsquo;t Just Rankings.
            <br />
            <span
              style={{
                background: "var(--theme-heading-gradient)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              It&rsquo;s a Growth System.
            </span>
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20 reveal reveal-delay-1">
          {/* Circular diagram */}
          <div
            className="relative flex-shrink-0"
            style={{ width: 340, height: 340 }}
          >
            <svg
              viewBox="0 0 340 340"
              className="w-full h-full absolute inset-0"
            >
              {/* Orbit ring */}
              <circle
                cx={cx}
                cy={cy}
                r={R}
                fill="none"
                stroke="rgba(14,165,233,0.1)"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              {/* Connecting lines to active */}
              {steps.map((_, i) => {
                const x = cx + Math.cos(angles[i]) * R
                const y = cy + Math.sin(angles[i]) * R
                return (
                  <line
                    key={i}
                    x1={cx}
                    y1={cy}
                    x2={x}
                    y2={y}
                    stroke={
                      i === activeStep
                        ? steps[activeStep].color
                        : "var(--theme-border-subtle)"
                    }
                    strokeWidth={i === activeStep ? 1.5 : 0.8}
                    style={{ transition: "stroke 0.4s, stroke-width 0.4s" }}
                  />
                )
              })}
              {/* Nodes */}
              {steps.map((s, i) => {
                const x = cx + Math.cos(angles[i]) * R
                const y = cy + Math.sin(angles[i]) * R
                const active = i === activeStep
                return (
                  <g
                    key={i}
                    style={{ cursor: "pointer" }}
                    onClick={() => setActiveStep(i)}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={active ? 20 : 14}
                      fill={active ? s.color : "var(--theme-surface-elevated)"}
                      stroke={active ? s.color : "var(--theme-border)"}
                      strokeWidth={active ? 0 : 1}
                      style={{
                        transition: "all 0.4s cubic-bezier(0.16,1,0.3,1)",
                      }}
                    />
                    {active && (
                      <circle
                        cx={x}
                        cy={y}
                        r={28}
                        fill="none"
                        stroke={s.color}
                        strokeWidth="1"
                        opacity="0.3"
                      />
                    )}
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      fontSize="8"
                      fill={active ? s.nodeText : "var(--theme-text-muted)"}
                      fontFamily="JetBrains Mono"
                      fontWeight="600"
                      style={{ transition: "fill 0.3s" }}
                    >
                      {s.num}
                    </text>
                  </g>
                )
              })}
            </svg>

            {/* Center */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="w-20 h-20 rounded-full flex flex-col items-center justify-center"
                style={{
                  background: "rgba(14,165,233,0.08)",
                  border: "1.5px solid rgba(14,165,233,0.25)",
                  boxShadow: "0 0 24px rgba(14,165,233,0.2)",
                }}
              >
                <span className="font-mono-data text-xs text-muted-copy leading-tight">
                  YOUR
                </span>
                <span className="font-display font-bold text-sm text-content">
                  SITE
                </span>
              </div>
            </div>
          </div>

          {/* Step details */}
          <div className="flex-1 min-w-0">
            <div className="space-y-3">
              {steps.map((s, i) => (
                <div
                  key={i}
                  className="rounded-xl p-4 cursor-pointer transition-all duration-300"
                  style={{
                    background:
                      i === activeStep
                        ? `${s.color}10`
                        : "var(--theme-surface-soft)",
                    border:
                      i === activeStep
                        ? `1px solid ${s.color}60`
                        : "1px solid var(--theme-border-subtle)",
                  }}
                  onClick={() => setActiveStep(i)}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className="font-mono-data text-xs font-semibold flex-shrink-0 mt-0.5"
                      style={{
                        color:
                          i === activeStep
                            ? s.textColor
                            : "var(--theme-text-muted)",
                      }}
                    >
                      {s.num}
                    </span>
                    <div>
                      <p
                        className="font-display font-semibold text-sm mb-0.5 transition-colors duration-300"
                        style={{
                          color:
                            i === activeStep
                              ? "var(--theme-text-primary)"
                              : "var(--theme-text-secondary)",
                        }}
                      >
                        — {s.label}
                      </p>
                      <div
                        style={{
                          maxHeight: i === activeStep ? "60px" : "0",
                          overflow: "hidden",
                          transition: "max-height 0.4s ease",
                        }}
                      >
                        <p className="text-copy text-sm leading-relaxed">
                          {s.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// BENTO SERVICES GRID
// ─────────────────────────────────────────────────────────────────────────────
function BentoCard({
  children,
  className = "",
  style = {},
  glowColor = "#0ea5e9",
}: {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
  glowColor?: string
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      className={`rounded-2xl overflow-hidden relative transition-all duration-300 ${className}`}
      style={{
        background: "var(--theme-surface)",
        border: hovered
          ? `1px solid ${glowColor}80`
          : "1px solid var(--theme-border-subtle)",
        boxShadow: hovered
          ? `var(--theme-shadow-lg), 0 0 0 1px ${glowColor}20`
          : "var(--theme-shadow-sm)",
        transform: hovered
          ? "translateY(-4px) scale(1.01)"
          : "translateY(0) scale(1)",
        ...style,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
    </div>
  )
}

function ArchDiagram() {
  const nodes = [
    { x: 50, y: 15, label: "HTML" },
    { x: 25, y: 50, label: "CSS" },
    { x: 75, y: 50, label: "JS" },
    { x: 10, y: 80, label: "Schema" },
    { x: 50, y: 80, label: "Meta" },
    { x: 90, y: 80, label: "CWV" },
  ]
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {[
        [0, 1],
        [0, 2],
        [1, 3],
        [1, 4],
        [2, 4],
        [2, 5],
      ].map(([a, b], i) => (
        <line
          key={i}
          x1={`${nodes[a].x}%`}
          y1={`${nodes[a].y}%`}
          x2={`${nodes[b].x}%`}
          y2={`${nodes[b].y}%`}
          stroke="rgba(14,165,233,0.25)"
          strokeWidth="0.8"
        />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle
            cx={`${n.x}%`}
            cy={`${n.y}%`}
            r="6"
            fill="rgba(14,165,233,0.15)"
            stroke="rgba(14,165,233,0.5)"
            strokeWidth="0.8"
          />
          <text
            x={`${n.x}%`}
            y={`${n.y + 1}%`}
            textAnchor="middle"
            fontSize="3.5"
            fill="var(--theme-text-secondary)"
            fontFamily="JetBrains Mono"
          >
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  )
}

function KeywordCloud() {
  const kws = [
    {
      text: "seo agency",
      size: 14,
      x: 10,
      y: 20,
      color: "var(--theme-accent-text)",
    },
    {
      text: "rank #1",
      size: 11,
      x: 55,
      y: 15,
      color: "var(--theme-indigo-text)",
    },
    {
      text: "backlinks",
      size: 10,
      x: 5,
      y: 55,
      color: "var(--theme-text-secondary)",
    },
    {
      text: "traffic",
      size: 13,
      x: 45,
      y: 40,
      color: "var(--theme-accent-text)",
    },
    {
      text: "keywords",
      size: 9,
      x: 70,
      y: 55,
      color: "var(--theme-text-secondary)",
    },
    {
      text: "on-page",
      size: 10,
      x: 20,
      y: 75,
      color: "var(--theme-text-secondary)",
    },
    {
      text: "local seo",
      size: 11,
      x: 55,
      y: 70,
      color: "var(--theme-success-text)",
    },
  ]
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {kws.map((k, i) => (
        <text
          key={i}
          x={`${k.x}%`}
          y={`${k.y}%`}
          fontSize={k.size * 0.3}
          fill={k.color}
          fontFamily="JetBrains Mono"
          opacity="0.8"
        >
          {k.text}
        </text>
      ))}
    </svg>
  )
}

function NetworkGraph() {
  const nodes = [
    [50, 50],
    [25, 25],
    [75, 25],
    [20, 70],
    [80, 65],
    [50, 80],
  ]
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {[
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [0, 5],
        [1, 2],
        [3, 5],
      ].map(([a, b], i) => (
        <line
          key={i}
          x1={`${nodes[a][0]}%`}
          y1={`${nodes[a][1]}%`}
          x2={`${nodes[b][0]}%`}
          y2={`${nodes[b][1]}%`}
          stroke="rgba(99,102,241,0.3)"
          strokeWidth="1"
        />
      ))}
      {nodes.map((n, i) => (
        <circle
          key={i}
          cx={`${n[0]}%`}
          cy={`${n[1]}%`}
          r={i === 0 ? 6 : 3.5}
          fill={i === 0 ? "rgba(99,102,241,0.6)" : "rgba(99,102,241,0.3)"}
          stroke="rgba(99,102,241,0.7)"
          strokeWidth="0.8"
        />
      ))}
    </svg>
  )
}

function AnalyticsChart() {
  const bars = [20, 35, 28, 50, 42, 68, 55, 82, 70, 91]
  return (
    <svg viewBox="0 0 100 60" className="w-full" style={{ height: "60px" }}>
      {bars.map((h, i) => (
        <rect
          key={i}
          x={i * 10 + 1}
          y={60 - h * 0.58}
          width="8"
          height={h * 0.58}
          fill={`rgba(14,165,233,${0.3 + (i / bars.length) * 0.5})`}
          rx="1.5"
        />
      ))}
    </svg>
  )
}

function BentoServices() {
  const revealRef = useReveal()
  return (
    <section
      id="services"
      className="py-20 lg:py-28"
      style={{ background: "var(--theme-bg-alt)" }}
      ref={revealRef}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-10">
        <div className="mb-12 reveal">
          <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-3">
            SERVICES
          </p>
          <h2 className="font-display font-bold text-4xl lg:text-5xl text-content tracking-tight">
            Everything Your Search
            <br />
            Strategy Needs.
          </h2>
        </div>

        <div className="bento-grid reveal reveal-delay-1">
          {/* Large: Technical SEO */}
          <BentoCard className="bento-large-left p-6" glowColor="#0ea5e9">
            <div className="h-40 mb-5 opacity-70">
              <ArchDiagram />
            </div>
            <p className="font-mono-data text-xs text-accent tracking-widest mb-2">
              01
            </p>
            <h3 className="font-display font-bold text-xl text-content mb-2">
              Technical SEO
            </h3>
            <p className="text-copy text-sm leading-relaxed mb-4">
              Build a technically strong foundation that search engines can
              crawl, understand and index with precision.
            </p>
            <a
              href="#blueprint"
              className="group inline-flex items-center gap-2 text-accent text-xs font-medium"
            >
              Learn more{" "}
              <span className="transition-transform group-hover:translate-x-1">
                <I.Arrow />
              </span>
            </a>
          </BentoCard>

          {/* Medium top: Keyword */}
          <BentoCard className="bento-medium-top p-5" glowColor="#818cf8">
            <div className="h-24 mb-4 opacity-70">
              <KeywordCloud />
            </div>
            <p className="font-mono-data text-xs text-indigo-theme tracking-widest mb-1">
              02
            </p>
            <h3 className="font-display font-semibold text-lg text-content mb-1">
              Keyword Intelligence
            </h3>
            <p className="text-muted-copy text-sm leading-relaxed">
              High-intent keyword discovery and competitive gap analysis.
            </p>
          </BentoCard>

          {/* Small top: Local SEO */}
          <BentoCard className="bento-small-top p-5" glowColor="#34d399">
            <div className="flex items-center justify-center mb-3">
              <div className="w-12 h-12 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center text-success text-xl">
                <I.Pin />
              </div>
            </div>
            <p className="font-mono-data text-xs text-success tracking-widest mb-1">
              03
            </p>
            <h3 className="font-display font-semibold text-base text-content mb-1">
              Local SEO
            </h3>
            <p className="text-muted-copy text-xs leading-relaxed">
              Dominate local search and Google Maps results.
            </p>
          </BentoCard>

          {/* Medium bottom: Content */}
          <BentoCard className="bento-medium-bottom p-5" glowColor="#fb923c">
            <div className="mb-3 space-y-2">
              {["Research", "Draft", "Optimize", "Publish"].map((stage, i) => (
                <div key={stage} className="flex items-center gap-3">
                  <div
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background: `rgba(251,146,60,${0.3 + i * 0.18})` }}
                  />
                  <div
                    className="flex-1 h-1.5 rounded-full"
                    style={{
                      background: `rgba(251,146,60,${0.15 + i * 0.12})`,
                    }}
                  />
                  <span className="font-mono-data text-xs text-muted-copy">
                    {stage}
                  </span>
                </div>
              ))}
            </div>
            <p className="font-mono-data text-xs text-orange-theme tracking-widest mb-1">
              04
            </p>
            <h3 className="font-display font-semibold text-base text-content mb-1">
              Content Strategy
            </h3>
            <p className="text-muted-copy text-xs leading-relaxed">
              Editorial planning built around user intent and keyword
              opportunity.
            </p>
          </BentoCard>

          {/* Small bottom: Link Building */}
          <BentoCard className="bento-small-bottom p-5" glowColor="#6366f1">
            <div className="h-20 mb-3 opacity-70">
              <NetworkGraph />
            </div>
            <p className="font-mono-data text-xs text-indigo-theme tracking-widest mb-1">
              05
            </p>
            <h3 className="font-display font-semibold text-base text-content mb-1">
              Link Building
            </h3>
            <p className="text-muted-copy text-xs leading-relaxed">
              White-hat authority acquisition that moves rankings.
            </p>
          </BentoCard>

          {/* Large: Analytics */}
          <BentoCard className="bento-large-right p-6" glowColor="#22d3ee">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono-data text-xs text-muted-copy">
                  CONVERSIONS FUNNEL
                </span>
                <span className="font-mono-data text-xs text-accent">
                  ↑ 42%
                </span>
              </div>
              <AnalyticsChart />
            </div>
            <div className="grid grid-cols-3 gap-3 mb-5">
              {[
                ["Traffic", "↑ 147%", "var(--theme-accent-text)"],
                ["Leads", "↑ 64%", "var(--theme-indigo-text)"],
                ["Revenue", "↑ 38%", "var(--theme-success-text)"],
              ].map(([l, v, c]) => (
                <div
                  key={l}
                  className="rounded-lg p-2.5 text-center"
                  style={{
                    background: "var(--theme-surface-soft)",
                    border: "1px solid var(--theme-border-subtle)",
                  }}
                >
                  <p className="text-xs text-muted-copy mb-1">{l}</p>
                  <p
                    className="font-mono-data text-sm font-bold"
                    style={{ color: c }}
                  >
                    {v}
                  </p>
                </div>
              ))}
            </div>
            <p className="font-mono-data text-xs text-accent tracking-widest mb-2">
              06
            </p>
            <h3 className="font-display font-bold text-xl text-content mb-2">
              Analytics & Conversion
            </h3>
            <p className="text-copy text-sm leading-relaxed mb-4">
              GA4, Search Console and goal tracking that connects every SEO
              action to measurable business outcomes.
            </p>
            <a
              href="#audit"
              className="group inline-flex items-center gap-2 text-accent text-xs font-medium"
            >
              Explore{" "}
              <span className="transition-transform group-hover:translate-x-1">
                <I.Arrow />
              </span>
            </a>
          </BentoCard>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// INTERACTIVE AUDIT
// ─────────────────────────────────────────────────────────────────────────────
type AuditState = "idle" | "scanning" | "done"

function AuditSection({ onAuditComplete }: { onAuditComplete?: (audit: AuditRecord) => void }) {
  const [url, setUrl] = useState("")
  const [state, setState] = useState<AuditState>("idle")
  const [progress, setProgress] = useState(0)
  const revealRef = useReveal()
  const [barWidths, setBarWidths] = useState([0, 0, 0, 0, 0])
  const [error, setError] = useState("")
  const [auditResult, setAuditResult] = useState<AuditRecord | null>(null)

  const scores = auditResult
    ? [
        { label: "Technical SEO", val: auditResult.technical_score, color: "var(--theme-accent-text)" },
        { label: "Performance", val: auditResult.performance_score, color: "var(--theme-success-text)" },
        { label: "On-Page SEO", val: auditResult.onpage_score, color: "var(--theme-indigo-text)" },
        { label: "Mobile Experience", val: auditResult.mobile_score, color: "var(--theme-orange-text)" },
        { label: "Content Quality", val: auditResult.content_score, color: "var(--theme-accent-text)" },
      ]
    : [
        { label: "Technical SEO", val: 88, color: "var(--theme-accent-text)" },
        { label: "Performance", val: 91, color: "var(--theme-success-text)" },
        { label: "On-Page SEO", val: 79, color: "var(--theme-indigo-text)" },
        { label: "Mobile Experience", val: 86, color: "var(--theme-orange-text)" },
        { label: "Content", val: 81, color: "var(--theme-accent-text)" },
      ]

  const opportunities = auditResult?.opportunities?.length
    ? auditResult.opportunities
    : [
        "Improve Core Web Vitals — LCP over threshold",
        "Optimize page titles and meta descriptions for target keywords",
        "Improve internal linking architecture",
      ]

  const handleAnalyze = async () => {
    if (state !== "idle") return
    let clean = url.trim()
    if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
      clean = "https://" + clean
    }

    try {
      const parsed = new URL(clean)
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Invalid protocol")
      }
    } catch {
      setError("Enter a complete website URL, including https://")
      return
    }

    setError("")
    setState("scanning")
    setProgress(15)

    // Dynamic progress ticker while backend crawler executes
    let p = 15
    const progressTimer = setInterval(() => {
      p += Math.random() * 15
      if (p > 92) p = 92
      setProgress(p)
    }, 250)

    try {
      const result = await runWebsiteAudit(clean)
      clearInterval(progressTimer)
      setProgress(100)
      setAuditResult(result)
      if (onAuditComplete) {
        onAuditComplete(result)
      }

      setTimeout(() => {
        setState("done")
        const newWidths = [
          result.technical_score,
          result.performance_score,
          result.onpage_score,
          result.mobile_score,
          result.content_score,
        ]
        setTimeout(() => {
          setBarWidths(newWidths)
        }, 120)
      }, 400)
    } catch (err: unknown) {
      clearInterval(progressTimer)
      setState("idle")
      setProgress(0)
      const errorMsg = err instanceof Error ? err.message : "Failed to audit website. Please check URL and try again."
      setError(errorMsg)
    }
  }

  return (
    <section
      id="audit"
      className="py-20 lg:py-28 grain relative overflow-hidden"
      style={{ background: "var(--theme-section-gradient-reverse)" }}
      ref={revealRef}
    >
      <div
        className="absolute inset-0 opacity-10"
        style={{
          background:
            "radial-gradient(ellipse at 50% 60%, #0ea5e9 0%, transparent 55%)",
        }}
      />

      <div className="max-w-5xl mx-auto px-5 lg:px-10 relative">
        <div className="text-center mb-12 reveal">
          <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-3">
            LIVE TECHNICAL AUDIT
          </p>
          <h2 className="font-display font-bold text-4xl lg:text-5xl text-content tracking-tight mb-4">
            Let&rsquo;s See What&rsquo;s Holding
            <br />
            Your Website Back.
          </h2>
          <p className="text-copy text-base max-w-md mx-auto">
            Enter your website for a real-time inspection of Core Web Vitals, indexation, tags, and SEO authority.
          </p>
        </div>

        {/* Input */}
        <form
          className="flex flex-wrap sm:flex-nowrap gap-3 max-w-2xl mx-auto mb-2 reveal reveal-delay-1"
          onSubmit={(event) => {
            event.preventDefault()
            handleAnalyze()
          }}
        >
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setError("")
            }}
            placeholder="https://yourwebsite.com"
            className="flex-1 px-5 py-3.5 rounded-xl font-mono-data text-sm outline-none transition-all"
            style={{
              background: "var(--theme-input)",
              border: "1px solid rgba(14,165,233,0.2)",
              color: "var(--theme-text-primary)",
              caretColor: "#0ea5e9",
            }}
            onFocus={(e) => {
              e.target.style.borderColor = "rgba(14,165,233,0.5)"
              e.target.style.boxShadow = "0 0 0 3px rgba(14,165,233,0.1)"
            }}
            onBlur={(e) => {
              e.target.style.borderColor = "rgba(14,165,233,0.2)"
              e.target.style.boxShadow = "none"
            }}
            disabled={state !== "idle"}
            aria-describedby={error ? "audit-error" : undefined}
          />
          <button
            type="submit"
            disabled={state !== "idle"}
            className="group px-6 py-3.5 rounded-xl font-semibold text-on-accent text-sm flex items-center gap-2.5 transition-all duration-200 hover:opacity-90 disabled:hover:opacity-60"
            style={{
              background: "var(--theme-action-gradient)",
              opacity: state === "scanning" ? 0.7 : 1,
            }}
          >
            {state === "scanning"
              ? "Running Live Audit…"
              : state === "done"
                ? "Analysis Complete"
                : "Analyze Website"}
            <span className="transition-transform group-hover:translate-x-1">
              <I.Arrow />
            </span>
          </button>
        </form>
        <div className="max-w-2xl mx-auto mb-8 min-h-5">
          {error && (
            <p
              id="audit-error"
              role="alert"
              className="font-mono-data text-xs text-error text-center"
            >
              {error}
            </p>
          )}
        </div>

        {/* Scanning progress */}
        {state === "scanning" && (
          <div className="max-w-2xl mx-auto mb-8 animate-fade-in">
            <div
              className="h-1.5 rounded-full overflow-hidden"
              style={{ background: "var(--theme-track)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progress}%`,
                  background: "var(--theme-action-gradient)",
                }}
              />
            </div>
            <p className="font-mono-data text-xs text-muted-copy text-center mt-2 flex items-center justify-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              Crawling &amp; evaluating metadata, SSL, performance… {Math.round(progress)}%
            </p>
          </div>
        )}

        {/* Results */}
        {state === "done" && auditResult && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{
              background: "var(--theme-surface)",
              border: "1px solid rgba(14,165,233,0.2)",
              boxShadow:
                "var(--theme-shadow-lg), 0 0 0 1px rgba(14,165,233,0.1)",
              animation: "fade-up 0.5s ease forwards",
            }}
          >
            <div
              className="flex items-center justify-between px-6 py-4 flex-wrap gap-2"
              style={{ borderBottom: "1px solid var(--theme-border-subtle)" }}
            >
              <div className="flex items-center gap-3">
                <p className="font-display font-semibold text-content">
                  SEO Health Report: <span className="text-accent">{auditResult.hostname}</span>
                </p>
                <span className="text-xs font-mono-data text-muted-copy">
                  (TTFB: {auditResult.response_time_ms}ms • Size: {auditResult.page_size_kb} KB)
                </span>
              </div>
              <span
                className="font-mono-data text-xs text-success px-2.5 py-1 rounded-lg"
                style={{
                  background: "rgba(34,197,94,0.1)",
                  border: "1px solid rgba(34,197,94,0.2)",
                }}
              >
                Saved to Database #{auditResult.id}
              </span>
            </div>

            <div className="p-6 grid md:grid-cols-2 gap-8">
              {/* Score */}
              <div>
                <div className="flex items-center gap-6 mb-6">
                  <div className="relative flex-shrink-0">
                    <svg viewBox="0 0 80 80" className="w-24 h-24 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        fill="none"
                        stroke="var(--theme-track)"
                        strokeWidth="8"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        fill="none"
                        stroke="#0ea5e9"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 32 * (auditResult.overall_score / 100)} ${2 * Math.PI * 32}`}
                        style={{ transition: "stroke-dasharray 1s ease" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono-data text-content font-bold text-2xl leading-none">
                        {auditResult.overall_score}
                      </span>
                      <span className="font-mono-data text-muted-copy text-xs">
                        /100
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="font-display font-bold text-content text-lg mb-1">
                      Overall Search Score
                    </p>
                    <p className={auditResult.overall_score >= 80 ? "text-success text-sm" : auditResult.overall_score >= 60 ? "text-warning text-sm" : "text-error text-sm"}>
                      {auditResult.overall_score >= 80
                        ? "Strong — High search visibility potential"
                        : auditResult.overall_score >= 60
                          ? "Moderate — Optimization opportunities found"
                          : "Urgent — Critical technical issues detected"}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {scores.map((s, i) => (
                    <div key={s.label}>
                      <div className="flex justify-between mb-1">
                        <span className="text-copy text-xs">{s.label}</span>
                        <span
                          className="font-mono-data text-xs"
                          style={{ color: s.color }}
                        >
                          {s.val}%
                        </span>
                      </div>
                      <div
                        className="h-1.5 rounded-full"
                        style={{ background: "var(--theme-surface-soft)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-1000"
                          style={{
                            width: `${barWidths[i] || 0}%`,
                            background: s.color,
                            transitionDelay: `${i * 0.12}s`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Opportunities */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="font-mono-data text-warning font-bold text-lg">
                    {opportunities.length}
                  </span>
                  <span className="font-display text-content font-semibold">
                    Actionable Opportunities Identified
                  </span>
                </div>
                <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                  {opportunities.map((o, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 p-3 rounded-xl"
                      style={{
                        background: "rgba(251,191,36,0.05)",
                        border: "1px solid rgba(251,191,36,0.12)",
                      }}
                    >
                      <span className="text-warning mt-0.5 flex-shrink-0">
                        <I.Arrow />
                      </span>
                      <p className="text-copy text-sm leading-snug">{o}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
                  <a
                    href="#contact"
                    className="py-3 px-4 rounded-xl font-semibold text-on-accent text-xs transition-all hover:opacity-90 flex items-center justify-center text-center"
                    style={{ background: "var(--theme-action-gradient)" }}
                  >
                    Request Strategy Call →
                  </a>
                  <a
                    href={`/api/audit/${auditResult.id}/export`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-4 rounded-xl font-semibold text-copy text-xs transition-all hover:text-white flex items-center justify-center border text-center"
                    style={{ borderColor: "var(--theme-border)" }}
                  >
                    Download PDF Report ↗
                  </a>
                </div>

                <button
                  type="button"
                  className="mt-3 w-full text-muted-copy text-xs hover:text-copy transition-colors text-center"
                  onClick={() => {
                    setState("idle")
                    setBarWidths([0, 0, 0, 0, 0])
                    setAuditResult(null)
                  }}
                >
                  ← Analyze another website
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PACKAGES
// ─────────────────────────────────────────────────────────────────────────────
function PackagesSection({ onSelectPackage }: { onSelectPackage?: (tier: string) => void }) {
  const revealRef = useReveal()
  const pkgs = [
    {
      tier: "BASIC",
      headline: "Build the foundation.",
      features: [
        "In-Depth Keyword Research",
        "Meta Tags Optimization",
        "Google Search Console Setup",
        "XML Sitemap & Robots.txt",
        "Technical SEO Audit & Basic Fixes",
        "Monthly Search Performance Report",
      ],
      color: "#64748b",
      textColor: "var(--theme-text-secondary)",
      popular: false,
    },
    {
      tier: "STANDARD",
      headline: "Accelerate your growth.",
      features: [
        "Everything in Basic SEO",
        "Comprehensive On-Page SEO",
        "Content Tuning & Keyword Optimization",
        "Internal Linking Architecture",
        "Competitor SEO Analysis",
        "Local SEO & Google Business Profile",
        "Monthly Competitor Report",
      ],
      color: "#0ea5e9",
      textColor: "var(--theme-accent-text)",
      popular: true,
    },
    {
      tier: "ADVANCED",
      headline: "Dominate your market.",
      features: [
        "Everything in Standard SEO",
        "White-Hat Link Building",
        "Core Web Vitals Optimization",
        "Long-Term Blog Content Strategy",
        "Goal & Conversion Tracking",
        "Google Analytics 4 Reporting",
        "Bi-Weekly Strategy Consultation",
      ],
      color: "#6366f1",
      textColor: "var(--theme-indigo-text)",
      popular: false,
    },
  ]

  return (
    <section
      id="pricing"
      className="py-20 lg:py-28 grain"
      style={{ background: "var(--theme-section-gradient)" }}
      ref={revealRef}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-10">
        <div className="text-center mb-14 reveal">
          <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-3">
            PACKAGES
          </p>
          <h2 className="font-display font-bold text-4xl lg:text-5xl text-content tracking-tight">
            Choose Your Growth Level.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4 items-start reveal reveal-delay-1">
          {pkgs.map((pkg, i) => (
            <div
              key={i}
              className="relative rounded-2xl p-7 transition-all duration-400 group cursor-default"
              style={{
                background: pkg.popular
                  ? "var(--theme-accent-surface-gradient)"
                  : "var(--theme-surface)",
                border: pkg.popular
                  ? `1.5px solid ${pkg.color}80`
                  : "1px solid var(--theme-border-subtle)",
                boxShadow: pkg.popular
                  ? `0 0 0 1px ${pkg.color}20, var(--theme-shadow-lg)`
                  : "var(--theme-shadow-sm)",
                animation: pkg.popular
                  ? "glow-pulse 4s ease-in-out infinite"
                  : "none",
                transform: pkg.popular ? "scale(1.03)" : "scale(1)",
              }}
            >
              {pkg.popular && (
                <div
                  className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full font-mono-data text-xs font-semibold tracking-widest"
                  style={{
                    background: "var(--theme-action-gradient)",
                    color: "var(--color-on-accent)",
                  }}
                >
                  MOST POPULAR
                </div>
              )}

              <p
                className="font-mono-data text-xs tracking-[0.2em] font-semibold mb-3"
                style={{ color: pkg.textColor }}
              >
                {pkg.tier}
              </p>
              <h3 className="font-display font-bold text-xl text-content mb-6 leading-snug">
                {pkg.headline}
              </h3>

              <ul className="space-y-3 mb-8">
                {pkg.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-3">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{
                        background: `${pkg.color}20`,
                        color: pkg.textColor,
                      }}
                    >
                      <I.Check />
                    </span>
                    <span className="text-copy text-sm">{f}</span>
                  </li>
                ))}
              </ul>

              <a
                href="#contact"
                onClick={() => onSelectPackage?.(pkg.tier)}
                className="group/btn w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200 hover:opacity-90"
                style={
                  pkg.popular
                    ? {
                        background: "var(--theme-action-gradient)",
                        color: "var(--color-on-accent)",
                      }
                    : {
                        background: "transparent",
                        color: pkg.textColor,
                        border: `1px solid ${pkg.color}60`,
                      }
                }
              >
                Select {pkg.tier} Strategy
                <span className="transition-transform group-hover/btn:translate-x-1">
                  <I.Arrow />
                </span>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// BEFORE / AFTER SLIDER
// ─────────────────────────────────────────────────────────────────────────────
function BeforeAfterSection() {
  const [pos, setPos] = useState(50)
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const revealRef = useReveal()

  const updatePos = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const p = Math.max(
      5,
      Math.min(95, ((clientX - rect.left) / rect.width) * 100),
    )
    setPos(p)
  }, [])

  const beforeMetrics = [
    {
      label: "Search Visibility",
      val: "32%",
      color: "var(--theme-error-text)",
    },
    { label: "Organic Traffic", val: "1.2K", color: "var(--theme-error-text)" },
    { label: "Ranking Keywords", val: "24", color: "var(--theme-error-text)" },
  ]

  const afterMetrics = [
    {
      label: "Search Visibility",
      val: "84%",
      color: "var(--theme-accent-text)",
    },
    {
      label: "Organic Traffic",
      val: "4.8K",
      color: "var(--theme-accent-text)",
    },
    {
      label: "Ranking Keywords",
      val: "107",
      color: "var(--theme-accent-text)",
    },
  ]

  return (
    <section
      className="py-20 lg:py-28"
      style={{ background: "var(--theme-bg)" }}
      ref={revealRef}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-10">
        <div className="text-center mb-12 reveal">
          <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-3">
            TRANSFORMATION
          </p>
          <h2 className="font-display font-bold text-4xl lg:text-5xl text-content tracking-tight mb-3">
            From Invisible to Unmissable.
          </h2>
          <p className="text-muted-copy text-sm font-mono-data">
            Illustrative example — slide to compare
          </p>
        </div>

        <div
          ref={containerRef}
          className="relative rounded-2xl overflow-hidden select-none cursor-col-resize reveal reveal-delay-1"
          style={{
            border: "1px solid var(--theme-border)",
            height: "360px",
            background: "var(--theme-surface)",
          }}
          onMouseDown={() => setDragging(true)}
          onMouseMove={(e) => dragging && updatePos(e.clientX)}
          onMouseUp={() => setDragging(false)}
          onMouseLeave={() => setDragging(false)}
          onTouchStart={() => setDragging(true)}
          onTouchMove={(e) => updatePos(e.touches[0].clientX)}
          onTouchEnd={() => setDragging(false)}
        >
          {/* BEFORE panel */}
          <div
            className="absolute inset-0 flex flex-col justify-center px-10"
            style={{ background: "rgba(220,38,38,0.04)" }}
          >
            <p className="font-mono-data text-xs text-error tracking-widest mb-6">
              BEFORE SEO
            </p>
            <div className="space-y-5">
              {beforeMetrics.map((m) => (
                <div key={m.label}>
                  <p className="text-muted-copy text-xs mb-1">{m.label}</p>
                  <p
                    className="font-display font-bold text-4xl"
                    style={{ color: m.color }}
                  >
                    {m.val}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* AFTER panel (clipped) */}
          <div
            className="absolute inset-0 flex flex-col justify-center items-end pr-10"
            style={{
              clipPath: `inset(0 0 0 ${pos}%)`,
              background: "rgba(14,165,233,0.04)",
              backdropFilter: "blur(2px)",
            }}
          >
            <div className="text-right">
              <p className="font-mono-data text-xs text-accent tracking-widest mb-6">
                AFTER OPTIMIZATION
              </p>
              <div className="space-y-5">
                {afterMetrics.map((m) => (
                  <div key={m.label}>
                    <p className="text-muted-copy text-xs mb-1">{m.label}</p>
                    <p
                      className="font-display font-bold text-4xl"
                      style={{ color: m.color }}
                    >
                      {m.val}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div
            className="absolute top-0 bottom-0 w-px"
            style={{
              left: `${pos}%`,
              background: "var(--theme-border-strong)",
            }}
          >
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full flex items-center justify-center text-on-accent"
              style={{
                background: "var(--theme-action-gradient)",
                boxShadow: "0 4px 20px rgba(14,165,233,0.5)",
              }}
            >
              ⇔
            </div>
          </div>

          {/* Labels */}
          <div className="absolute bottom-4 left-4">
            <span className="font-mono-data text-xs text-error opacity-60">
              BEFORE
            </span>
          </div>
          <div className="absolute bottom-4 right-4">
            <span className="font-mono-data text-xs text-accent opacity-60">
              AFTER
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// CASE STUDIES
// ─────────────────────────────────────────────────────────────────────────────
function CaseStudiesSection() {
  const revealRef = useReveal()
  const [expanded, setExpanded] = useState<number | null>(null)
  const cases = [
    {
      industry: "E-Commerce — Fashion",
      challenge:
        "Low organic traffic and poor keyword rankings despite a well-designed storefront.",
      strategy:
        "Full technical audit, on-page overhaul and long-tail keyword targeting.",
      metrics: [
        {
          label: "Organic Traffic",
          val: "+147%",
          color: "var(--theme-accent-text)",
        },
        {
          label: "Ranking Keywords",
          val: "+83",
          color: "var(--theme-indigo-text)",
        },
        {
          label: "Qualified Leads",
          val: "+64%",
          color: "var(--theme-success-text)",
        },
      ],
      color: "#0ea5e9",
      textColor: "var(--theme-accent-text)",
    },
    {
      industry: "B2B SaaS — HR Tech",
      challenge:
        "Technically sound site losing ground on high-intent product keywords to competitors.",
      strategy:
        "Competitor gap analysis, content strategy and authority link building.",
      metrics: [
        {
          label: "Organic Traffic",
          val: "+112%",
          color: "var(--theme-accent-text)",
        },
        {
          label: "Page-1 Keywords",
          val: "+54",
          color: "var(--theme-indigo-text)",
        },
        {
          label: "Demo Requests",
          val: "+38%",
          color: "var(--theme-success-text)",
        },
      ],
      color: "#6366f1",
      textColor: "var(--theme-indigo-text)",
    },
    {
      industry: "Healthcare — Local Services",
      challenge:
        "Invisible in local search and Google Maps, losing patients to nearby clinics.",
      strategy:
        "Google Business Profile optimization, local citations and map pack ranking.",
      metrics: [
        {
          label: "Local Visibility",
          val: "+89%",
          color: "var(--theme-accent-text)",
        },
        {
          label: "Map Pack Rankings",
          val: "+41",
          color: "var(--theme-indigo-text)",
        },
        {
          label: "Appointment Leads",
          val: "+56%",
          color: "var(--theme-success-text)",
        },
      ],
      color: "#34d399",
      textColor: "var(--theme-success-text)",
    },
  ]

  return (
    <section
      id="results"
      className="py-20 lg:py-28 grain"
      style={{ background: "var(--theme-section-gradient)" }}
      ref={revealRef}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-14 reveal">
          <div>
            <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-3">
              CASE STUDIES
            </p>
            <h2 className="font-display font-bold text-4xl lg:text-5xl text-content tracking-tight">
              Search Results That
              <br />
              Mean Business.
            </h2>
          </div>
          <p className="text-muted-copy text-xs font-mono-data max-w-xs">
            Sample presentation — replace with verified client results.
          </p>
        </div>

        <div className="space-y-5">
          {cases.map((c, i) => (
            <div
              key={i}
              className={`reveal reveal-delay-${i + 1} rounded-2xl p-6 lg:p-8 grid lg:grid-cols-3 gap-8`}
              style={{
                background: "var(--theme-surface)",
                border: "1px solid var(--theme-border-subtle)",
              }}
            >
              {/* Left: labels */}
              <div>
                <span
                  className="font-mono-data text-xs px-2.5 py-1 rounded-full mb-4 inline-block"
                  style={{
                    background: `${c.color}15`,
                    color: c.textColor,
                    border: `1px solid ${c.color}50`,
                  }}
                >
                  {c.industry}
                </span>
                <div className="space-y-3 mt-2">
                  <div>
                    <p className="font-mono-data text-xs text-muted-copy uppercase tracking-wider mb-1">
                      Challenge
                    </p>
                    <p className="text-copy text-sm leading-relaxed">
                      {c.challenge}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono-data text-xs text-muted-copy uppercase tracking-wider mb-1">
                      Strategy
                    </p>
                    <p className="text-copy text-sm leading-relaxed">
                      {c.strategy}
                    </p>
                  </div>
                </div>
              </div>

              {/* Middle: metrics */}
              <div className="grid grid-cols-3 lg:grid-cols-1 gap-4">
                {c.metrics.map((m) => (
                  <div key={m.label}>
                    <p
                      className="font-display font-bold text-3xl lg:text-4xl leading-none mb-1"
                      style={{ color: m.color }}
                    >
                      {m.val}
                    </p>
                    <p className="text-muted-copy text-xs">{m.label}</p>
                  </div>
                ))}
              </div>

              {/* Right: chart + CTA */}
              <div className="flex flex-col justify-between">
                <svg
                  viewBox="0 0 200 80"
                  className="w-full mb-4"
                  style={{ height: "80px" }}
                >
                  <defs>
                    <linearGradient
                      id={`caseGrad${i}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor={c.color} stopOpacity="0.3" />
                      <stop offset="100%" stopColor={c.color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {(() => {
                    const pts = [75, 65, 70, 55, 48, 38, 28, 18, 10, 5]
                      .map((y, idx) => `${idx * 22},${y}`)
                      .join(" ")
                    return (
                      <>
                        <polygon
                          points={`${pts} 198,80 0,80`}
                          fill={`url(#caseGrad${i})`}
                        />
                        <polyline
                          points={pts}
                          fill="none"
                          stroke={c.color}
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                      </>
                    )
                  })()}
                </svg>
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === i ? null : i)}
                  aria-expanded={expanded === i}
                  className="group inline-flex items-center gap-2 font-medium text-sm"
                  style={{ color: c.textColor }}
                >
                  {expanded === i ? "Close Case Study" : "View Case Study"}
                  <span className="transition-transform group-hover:translate-x-1">
                    <I.Arrow />
                  </span>
                </button>
              </div>
              {expanded === i && (
                <div
                  className="lg:col-span-3 grid md:grid-cols-3 gap-5 pt-6"
                  style={{
                    borderTop: "1px solid var(--theme-border-subtle)",
                    animation: "fade-up 0.35s ease forwards",
                  }}
                >
                  {[
                    [
                      "01 / Diagnose",
                      `We mapped the technical and search-intent gaps behind the ${c.industry.toLowerCase()} site's stalled visibility.`,
                    ],
                    ["02 / Execute", c.strategy],
                    [
                      "03 / Compound",
                      "Weekly measurement and focused iteration turned early ranking movement into sustained qualified growth.",
                    ],
                  ].map(([label, copy]) => (
                    <div key={label}>
                      <p
                        className="font-mono-data text-xs mb-2"
                        style={{ color: c.textColor }}
                      >
                        {label}
                      </p>
                      <p className="text-copy text-sm leading-relaxed">
                        {copy}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// BLUEPRINT
// ─────────────────────────────────────────────────────────────────────────────
function BlueprintSection() {
  const revealRef = useReveal()
  const [showGuide, setShowGuide] = useState(false)
  const topics = [
    "Core Web Vitals",
    "Structured Metadata",
    "Indexing",
    "Sitemaps",
    "Internal Linking",
    "Next.js SEO",
  ]

  return (
    <section
      id="blueprint"
      className="py-20 lg:py-28"
      style={{ background: "var(--theme-bg)" }}
      ref={revealRef}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Code visual */}
          <div className="reveal order-2 lg:order-1">
            <div
              className="rounded-2xl overflow-hidden"
              style={{
                background: "var(--theme-surface)",
                border: "1px solid rgba(14,165,233,0.15)",
                fontFamily: "JetBrains Mono, monospace",
              }}
            >
              <div
                className="flex items-center gap-3 px-5 py-3"
                style={{
                  borderBottom: "1px solid var(--theme-border-subtle)",
                  background: "var(--theme-surface-soft)",
                }}
              >
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
                </div>
                <span className="text-muted-copy text-xs">
                  seo-blueprint.ts
                </span>
              </div>
              <div className="p-5 text-xs space-y-1 leading-relaxed">
                {[
                  {
                    indent: 0,
                    color: "var(--theme-text-muted)",
                    text: "// TDL TechSphere — SEO Blueprint",
                  },
                  {
                    indent: 0,
                    color: "var(--theme-indigo-text)",
                    text: "export const seoConfig = {",
                  },
                  {
                    indent: 1,
                    color: "var(--theme-accent-text)",
                    text: "coreWebVitals: {",
                  },
                  {
                    indent: 2,
                    color: "var(--theme-text-secondary)",
                    text: "LCP: '< 2.5s',  // Largest Contentful Paint",
                  },
                  {
                    indent: 2,
                    color: "var(--theme-text-secondary)",
                    text: "FID: '< 100ms', // First Input Delay",
                  },
                  {
                    indent: 2,
                    color: "var(--theme-text-secondary)",
                    text: "CLS: '< 0.1',   // Layout Stability",
                  },
                  { indent: 1, color: "var(--theme-accent-text)", text: "}," },
                  {
                    indent: 1,
                    color: "var(--theme-success-text)",
                    text: "metadata: {",
                  },
                  {
                    indent: 2,
                    color: "var(--theme-text-secondary)",
                    text: "title: 'keyword-optimized | brand',",
                  },
                  {
                    indent: 2,
                    color: "var(--theme-text-secondary)",
                    text: "canonical: true, hreflang: true,",
                  },
                  { indent: 1, color: "var(--theme-success-text)", text: "}," },
                  {
                    indent: 1,
                    color: "var(--theme-orange-text)",
                    text: "indexing: {",
                  },
                  {
                    indent: 2,
                    color: "var(--theme-text-secondary)",
                    text: "sitemap: '/sitemap.xml',",
                  },
                  {
                    indent: 2,
                    color: "var(--theme-text-secondary)",
                    text: "robotsTxt: 'optimized',",
                  },
                  { indent: 1, color: "var(--theme-orange-text)", text: "}," },
                  { indent: 0, color: "var(--theme-indigo-text)", text: "};" },
                ].map((line, i) => (
                  <div
                    key={i}
                    className="flex"
                    style={{
                      paddingLeft: `${line.indent * 16}px`,
                      color: line.color,
                    }}
                  >
                    <span className="w-8 text-muted-copy mr-2 select-none text-right flex-shrink-0">
                      {i + 1}
                    </span>
                    <span>{line.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Text */}
          <div className="reveal order-1 lg:order-2">
            <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-4">
              TECHNICAL GUIDE
            </p>
            <h2 className="font-display font-bold text-4xl lg:text-5xl text-content tracking-tight mb-5 leading-tight">
              How We Engineer
              <br />
              Websites For Search.
            </h2>
            <p className="text-copy text-base leading-relaxed mb-7">
              Our technical SEO blueprint covers every dimension of modern
              search performance — from Core Web Vitals to Next.js-specific
              optimizations.
            </p>
            <div className="flex flex-wrap gap-2 mb-8">
              {topics.map((t) => (
                <span
                  key={t}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium"
                  style={{
                    background: "rgba(14,165,233,0.08)",
                    color: "var(--theme-accent-text)",
                    border: "1px solid rgba(14,165,233,0.3)",
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide((value) => !value)}
              aria-expanded={showGuide}
              className="group px-6 py-3.5 rounded-xl font-semibold text-on-accent text-sm flex items-center gap-2.5 transition-all duration-200 hover:opacity-90"
              style={{ background: "var(--theme-action-gradient)" }}
            >
              {showGuide ? "Hide Blueprint" : "Explore Blueprint"}
              <span className="transition-transform group-hover:translate-x-1">
                <I.Arrow />
              </span>
            </button>
            {showGuide && (
              <div
                className="mt-6 rounded-xl p-5"
                style={{
                  background: "rgba(14,165,233,0.06)",
                  border: "1px solid rgba(14,165,233,0.18)",
                  animation: "fade-up 0.35s ease forwards",
                }}
              >
                <p className="font-display font-semibold text-content mb-3">
                  Your technical SEO launch checklist
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {topics.map((topic) => (
                    <div
                      key={topic}
                      className="flex items-center gap-2 text-copy text-sm"
                    >
                      <span className="text-accent">
                        <I.Check />
                      </span>
                      {topic} review
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────────────────────────────────────
function FAQSection() {
  const [open, setOpen] = useState<number | null>(null)
  const revealRef = useReveal()
  const faqs = [
    {
      q: "How long does SEO take to show results?",
      a: "Most websites begin to see measurable improvements in 3–6 months, with significant rankings and traffic gains visible by 6–12 months. Timeline depends on competition, current site authority and consistency of optimization.",
    },
    {
      q: "What is included in your SEO packages?",
      a: "Our packages range from foundational setup — keyword research, meta optimization, technical audit — to comprehensive ongoing SEO with content strategy, link building, local SEO, Core Web Vitals optimization and bi-weekly strategy consultations.",
    },
    {
      q: "Do you provide local SEO?",
      a: "Yes. Our Standard and Advanced packages include full local SEO: Google Business Profile optimization, local citation building, local keyword targeting and Google Maps ranking strategies tailored to your service area.",
    },
    {
      q: "Can you optimize an existing website?",
      a: "Absolutely. We work with existing websites on any platform — WordPress, Webflow, custom builds or Next.js. We start with a full technical audit to identify what's holding your current site back and build a prioritized roadmap.",
    },
    {
      q: "How do you measure SEO success?",
      a: "We track keyword rankings, organic traffic, click-through rates, qualified leads and conversions through Google Analytics 4 and Search Console. You receive monthly reports clearly linking SEO activity to business outcomes.",
    },
  ]

  return (
    <section
      id="faq"
      className="py-20 lg:py-28"
      style={{ background: "var(--theme-bg-alt)" }}
      ref={revealRef}
    >
      <div className="max-w-3xl mx-auto px-5 lg:px-10">
        <div className="mb-12 reveal">
          <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-3">
            FAQ
          </p>
          <h2 className="font-display font-bold text-4xl lg:text-5xl text-content tracking-tight">
            Common Questions.
          </h2>
        </div>

        <div className="space-y-0 reveal reveal-delay-1">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="border-b cursor-pointer group"
              style={{ borderColor: "var(--theme-border-subtle)" }}
              onClick={() => setOpen(open === i ? null : i)}
            >
              <div className="flex items-center gap-6 py-6 transition-colors duration-200">
                <span
                  className="font-mono-data font-semibold text-2xl flex-shrink-0 transition-colors duration-300"
                  style={{
                    color:
                      open === i
                        ? "var(--theme-accent-text)"
                        : "var(--theme-text-muted)",
                    minWidth: "2.5rem",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p
                  className="flex-1 font-display font-semibold text-base lg:text-lg transition-colors duration-200"
                  style={{
                    color:
                      open === i
                        ? "var(--theme-text-primary)"
                        : "var(--theme-text-secondary)",
                  }}
                >
                  {faq.q}
                </p>
                <span
                  className="text-muted-copy group-hover:text-copy transition-all duration-300 flex-shrink-0"
                  style={{
                    transform: open === i ? "rotate(45deg)" : "rotate(0deg)",
                    color: open === i ? "var(--theme-accent-text)" : undefined,
                  }}
                >
                  <I.Plus />
                </span>
              </div>
              <div
                style={{
                  maxHeight: open === i ? "200px" : "0",
                  overflow: "hidden",
                  transition: "max-height 0.4s cubic-bezier(0.16,1,0.3,1)",
                }}
              >
                <p className="text-muted-copy text-sm leading-relaxed pb-6 pl-20">
                  {faq.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ANIMATED SEARCH CTA
// ─────────────────────────────────────────────────────────────────────────────
function AnimatedSearch() {
  const phrases = [
    '"best seo agency india"',
    '"improve google rankings"',
    '"TDL TechSphere"',
  ]
  const [idx, setIdx] = useState(0)
  const [text, setText] = useState("")
  const [typing, setTyping] = useState(true)

  useEffect(() => {
    const target = phrases[idx]
    let i = 0
    let timeout: ReturnType<typeof setTimeout>

    if (typing) {
      const interval = setInterval(() => {
        i++
        setText(target.slice(0, i))
        if (i >= target.length) {
          clearInterval(interval)
          timeout = setTimeout(() => setTyping(false), 1800)
        }
      }, 55)
      return () => {
        clearInterval(interval)
        clearTimeout(timeout)
      }
    } else {
      let len = target.length
      const interval = setInterval(() => {
        len--
        setText(target.slice(0, len))
        if (len <= 0) {
          clearInterval(interval)
          setIdx((p) => (p + 1) % phrases.length)
          setTyping(true)
        }
      }, 30)
      return () => clearInterval(interval)
    }
  }, [idx, typing])

  return (
    <div
      className="inline-flex items-center gap-3 px-5 py-3 rounded-xl mt-8"
      style={{
        background: "var(--theme-surface-soft)",
        border: "1px solid var(--theme-border)",
        minWidth: "280px",
        maxWidth: "400px",
      }}
    >
      <span className="text-muted-copy">
        <I.Search />
      </span>
      <span className="font-mono-data text-sm text-copy">{text}</span>
      <span className="w-0.5 h-4 bg-cyan-400 ml-0.5 animate-pulse flex-shrink-0" />
    </div>
  )
}

function FinalCTA({
  selectedPackage,
  analyzedUrl,
}: {
  selectedPackage?: string
  analyzedUrl?: string
}) {
  const revealRef = useReveal()
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [packageTier, setPackageTier] = useState(selectedPackage || "STANDARD")

  useEffect(() => {
    if (selectedPackage) {
      setPackageTier(selectedPackage)
    }
  }, [selectedPackage])

  useEffect(() => {
    if (analyzedUrl && !message) {
      setMessage(`Website: ${analyzedUrl}. Requesting complete technical SEO and organic traffic acceleration roadmap.`)
    }
  }, [analyzedUrl])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError("")
    setSubmitting(true)

    try {
      const res = await submitLead({
        name,
        email,
        message,
        packageTier,
        website: analyzedUrl,
      })
      setSubmittedRef(res.ref_code)
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to submit enquiry."
      setFormError(errorMsg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      className="py-24 lg:py-36 relative overflow-hidden grain"
      style={{ background: "var(--theme-section-gradient)" }}
      ref={revealRef}
    >
      {/* Grid */}
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "linear-gradient(rgba(14,165,233,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(14,165,233,0.15) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      {/* Glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(14,165,233,0.1) 0%, transparent 60%)",
        }}
      />

      <div className="max-w-3xl mx-auto px-5 lg:px-10 text-center relative z-10 reveal">
        <p className="font-mono-data text-xs tracking-[0.25em] text-accent mb-5">
          READY TO RANK
        </p>
        <h2 className="font-display font-bold text-5xl lg:text-7xl text-content tracking-tight leading-none mb-5">
          Your Next Customer
          <br />
          <span
            style={{
              background: "var(--theme-heading-gradient)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Is Already Searching.
          </span>
        </h2>
        <p className="text-copy text-xl mt-4 mb-8">
          Let&rsquo;s make sure they find you.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href="#audit"
            className="group px-8 py-4 rounded-xl font-bold text-on-accent text-base flex items-center gap-2.5 transition-all duration-200 hover:scale-105 animate-glow-pulse"
            style={{ background: "var(--theme-action-gradient)" }}
          >
            Get Your Free SEO Audit
            <span className="transition-transform group-hover:translate-x-1">
              <I.Arrow />
            </span>
          </a>
          <a
            href="#contact"
            className="px-8 py-4 rounded-xl font-medium text-copy text-base transition-all duration-200 hover:text-content hover:border-slate-400"
            style={{ border: "1px solid var(--theme-border-strong)" }}
          >
            Talk to an SEO Expert
          </a>
        </div>

        <div className="flex justify-center">
          <AnimatedSearch />
        </div>

        <div
          id="contact"
          className="mt-16 rounded-2xl p-6 lg:p-8 text-left scroll-mt-24"
          style={{
            background: "var(--theme-surface)",
            border: "1px solid rgba(14,165,233,0.3)",
            boxShadow: "var(--theme-shadow-lg)",
          }}
        >
          {submittedRef ? (
            <div className="py-8 text-center" role="status">
              <div className="w-14 h-14 rounded-full bg-green-500/15 text-success flex items-center justify-center mx-auto mb-4 border border-green-500/30">
                <I.Check size={26} />
              </div>
              <p className="font-display font-bold text-2xl text-content mb-2">
                Enquiry Registered Successfully
              </p>
              <div className="inline-block px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono-data text-xs font-bold mb-4">
                Reference Code: {submittedRef}
              </div>
              <p className="text-copy text-sm max-w-md mx-auto mb-6">
                Your strategy call request has been saved in our persistent CRM. Our team has received your website details and will reach out to <strong>{email}</strong> within 24 business hours.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef(null)
                  setName("")
                  setEmail("")
                  setMessage("")
                }}
                className="text-accent text-sm font-medium hover:underline transition-colors"
              >
                Submit another enquiry →
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                  <p className="font-mono-data text-xs tracking-[0.18em] text-accent">
                    START A CONVERSATION
                  </p>
                  {packageTier && (
                    <span className="font-mono-data text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
                      Tier: {packageTier}
                    </span>
                  )}
                </div>
                <p className="font-display font-bold text-2xl text-content">
                  Tell us where you want to grow.
                </p>
              </div>

              {formError && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                  {formError}
                </div>
              )}

              <form
                className="grid sm:grid-cols-2 gap-4"
                onSubmit={handleSubmit}
              >
                <label className="text-copy text-xs font-medium">
                  Name
                  <input
                    required
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    className="mt-2 w-full px-4 py-3 rounded-xl text-content text-sm outline-none focus:ring-2 focus:ring-cyan-500/30"
                    style={{
                      background: "var(--theme-input)",
                      border: "1px solid var(--theme-border)",
                    }}
                    placeholder="Your name"
                  />
                </label>
                <label className="text-copy text-xs font-medium">
                  Work email
                  <input
                    required
                    type="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    className="mt-2 w-full px-4 py-3 rounded-xl text-content text-sm outline-none focus:ring-2 focus:ring-cyan-500/30"
                    style={{
                      background: "var(--theme-input)",
                      border: "1px solid var(--theme-border)",
                    }}
                    placeholder="you@company.com"
                  />
                </label>

                <div className="sm:col-span-2">
                  <span className="text-copy text-xs font-medium block mb-2">
                    Preferred Strategy Tier
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {["BASIC", "STANDARD", "ADVANCED"].map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setPackageTier(tier)}
                        className={`py-2 px-3 rounded-xl text-xs font-mono-data font-semibold border transition-all ${
                          packageTier === tier
                            ? "bg-cyan-500/20 text-cyan-400 border-cyan-500"
                            : "bg-slate-900/50 text-muted-copy border-slate-700 hover:border-slate-500"
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="sm:col-span-2 text-copy text-xs font-medium">
                  Website and growth goal
                  <textarea
                    required
                    name="message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    className="mt-2 w-full px-4 py-3 rounded-xl text-content text-sm outline-none resize-none focus:ring-2 focus:ring-cyan-500/30"
                    style={{
                      background: "var(--theme-input)",
                      border: "1px solid var(--theme-border)",
                    }}
                    placeholder="Share your website and the SEO outcome you are targeting."
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="sm:col-span-2 group px-7 py-3.5 rounded-xl font-semibold text-on-accent text-sm flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ background: "var(--theme-action-gradient)" }}
                >
                  {submitting ? "Logging Enquiry…" : "Request a Strategy Call"}
                  <span className="transition-transform group-hover:translate-x-1">
                    <I.Arrow />
                  </span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOTER
// ─────────────────────────────────────────────────────────────────────────────
function Footer({
  onLegal,
  onOpenPortal,
}: {
  onLegal: (type: "privacy" | "terms") => void
  onOpenPortal?: () => void
}) {
  const [newsletterEmail, setNewsletterEmail] = useState("")
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null)
  const [newsletterLoading, setNewsletterLoading] = useState(false)

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newsletterEmail) return
    setNewsletterLoading(true)
    setNewsletterStatus(null)
    try {
      const res = await subscribeNewsletter(newsletterEmail, "footer")
      setNewsletterStatus(res.message)
      setNewsletterEmail("")
    } catch (err: unknown) {
      setNewsletterStatus(err instanceof Error ? err.message : "Failed to subscribe")
    } finally {
      setNewsletterLoading(false)
    }
  }

  const cols = [
    {
      title: "SEO SERVICES",
      links: [
        { label: "Technical SEO", href: "#blueprint" },
        { label: "Content Strategy", href: "#services" },
        { label: "Local SEO", href: "#services" },
        { label: "Analytics", href: "#audit" },
      ],
    },
    {
      title: "EXPLORE",
      links: [
        { label: "Our Process", href: "#process" },
        { label: "Packages", href: "#pricing" },
        { label: "Case Studies", href: "#results" },
        { label: "FAQs", href: "#faq" },
      ],
    },
    {
      title: "CONNECT",
      links: [
        { label: "Free SEO Audit", href: "#audit" },
        { label: "Strategy Call", href: "#contact" },
        { label: "Email Us", href: "mailto:hello@tdltechsphere.com" },
      ],
    },
  ]

  return (
    <footer
      className="relative overflow-hidden"
      style={{
        background: "var(--theme-bg)",
        borderTop: "1px solid var(--theme-border-subtle)",
      }}
    >
      {/* Large background word */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
        style={{ overflow: "hidden" }}
      >
        <span
          className="font-display font-black text-[20vw] text-content"
          style={{
            opacity: 0.02,
            userSelect: "none",
            letterSpacing: "-0.05em",
          }}
        >
          TDL
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-5 lg:px-10 py-16 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & Newsletter */}
          <div className="col-span-2 lg:col-span-1">
            <a
              href="#home"
              className="flex items-center gap-2.5 mb-5"
              aria-label="TDL TechSphere home"
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-on-accent font-bold text-base font-display"
                style={{ background: "var(--theme-action-gradient)" }}
              >
                T
              </div>
              <span className="font-display font-semibold tracking-tight">
                TDL <span className="text-accent">TechSphere</span>
              </span>
            </a>
            <p className="text-muted-copy text-sm leading-relaxed mb-4">
              Building tomorrow&rsquo;s technology today. We transform visionary
              ideas into powerful digital solutions.
            </p>

            {/* Newsletter Subscription */}
            <form onSubmit={handleSubscribe} className="mt-4 mb-4">
              <p className="font-mono-data text-xs text-muted-copy uppercase tracking-wider mb-2">
                SEO Briefing Subscription
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Your work email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="px-3 py-2 rounded-lg text-xs outline-none bg-slate-900 border border-slate-700 text-white w-full"
                />
                <button
                  type="submit"
                  disabled={newsletterLoading}
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{ background: "var(--theme-action-gradient)" }}
                >
                  {newsletterLoading ? "…" : "Subscribe"}
                </button>
              </div>
              {newsletterStatus && (
                <p className="text-[11px] text-accent font-mono-data mt-2 animate-fade-in">
                  {newsletterStatus}
                </p>
              )}
            </form>

            <a
              href="mailto:hello@tdltechsphere.com"
              className="inline-flex items-center gap-2 text-muted-copy hover:text-accent text-sm transition-colors mt-1"
            >
              <I.Mail /> hello@tdltechsphere.com
            </a>
          </div>

          {cols.map((col) => (
            <div key={col.title}>
              <h4 className="font-mono-data text-xs text-muted-copy tracking-[0.18em] mb-5">
                {col.title}
              </h4>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-muted-copy hover:text-copy text-sm transition-colors duration-200"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom */}
        <div
          className="mt-14 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderTop: "1px solid var(--theme-border-subtle)" }}
        >
          <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-start">
            <span className="text-muted-copy text-xs font-mono-data">
              © 2026 TDL TechSphere
            </span>
            <span
              className="text-muted-copy text-xs font-mono-data px-2 py-0.5 rounded"
              style={{
                background: "var(--theme-surface-soft)",
                border: "1px solid var(--theme-border-subtle)",
              }}
            >
              India MSME Registered
            </span>
            <span
              className="text-muted-copy text-xs font-mono-data px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
            >
              Backend API Live
            </span>
          </div>
          <div className="flex items-center gap-5 flex-wrap justify-center">
            {onOpenPortal && (
              <button
                type="button"
                onClick={onOpenPortal}
                className="text-cyan-400 hover:text-cyan-300 text-xs font-mono-data transition-colors flex items-center gap-1.5"
              >
                <span>🔒</span> Agency Command Center
              </button>
            )}
            <button
              type="button"
              onClick={() => onLegal("privacy")}
              className="text-muted-copy hover:text-muted-copy text-xs font-mono-data transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onLegal("terms")}
              className="text-muted-copy hover:text-muted-copy text-xs font-mono-data transition-colors"
            >
              Terms & Conditions
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}

function LegalDialog({
  type,
  onClose,
}: {
  type: "privacy" | "terms" | null
  onClose: () => void
}) {
  useEffect(() => {
    if (!type) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [type, onClose])

  if (!type) return null

  const isPrivacy = type === "privacy"
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-5"
      style={{
        background: "var(--theme-overlay)",
        backdropFilter: "blur(16px)",
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-title"
        className="w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-2xl p-6 lg:p-8"
        style={{
          background: "var(--theme-surface-elevated)",
          border: "1px solid rgba(14,165,233,0.3)",
          boxShadow: "var(--theme-shadow-lg)",
        }}
      >
        <div className="flex items-start justify-between gap-6 mb-7">
          <div>
            <p className="font-mono-data text-xs tracking-[0.18em] text-accent mb-2">
              TDL TECHSPHERE
            </p>
            <h2
              id="legal-title"
              className="font-display font-bold text-3xl text-content"
            >
              {isPrivacy ? "Privacy Policy" : "Terms & Conditions"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-copy hover:text-content transition-colors"
            style={{
              background: "var(--theme-surface-soft)",
              border: "1px solid var(--theme-border)",
            }}
          >
            <I.X />
          </button>
        </div>
        <div className="space-y-5 text-copy text-sm leading-relaxed">
          {isPrivacy ? (
            <>
              <p>
                We collect only the details you voluntarily submit through
                enquiry and audit forms, such as your name, email address,
                website URL and project information.
              </p>
              <p>
                These details are used to respond to your request, prepare
                relevant recommendations and improve our services. We do not
                sell personal information. Production forms should be connected
                to an approved, secure CRM or email provider with an appropriate
                retention policy.
              </p>
              <p>
                You may request access, correction or deletion of your submitted
                information by emailing hello@tdltechsphere.com.
              </p>
            </>
          ) : (
            <>
              <p>
                The metrics, audit scores and case studies shown in this demo
                are illustrative. Actual SEO outcomes vary by market,
                competition, website condition and implementation consistency.
              </p>
              <p>
                A service engagement begins only after both parties agree to a
                written scope, timeline, fees and deliverables. Search rankings
                cannot be guaranteed because search engines and their algorithms
                are controlled by third parties.
              </p>
              <p>
                All website content and visual materials remain the property of
                their respective owners unless otherwise stated in a signed
                agreement.
              </p>
            </>
          )}
          <p className="font-mono-data text-xs text-muted-copy">
            Last updated: March 2026
          </p>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// APP ROOT
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [legalType, setLegalType] = useState<"privacy" | "terms" | null>(null)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [isPortalOpen, setIsPortalOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<string>("STANDARD")
  const [analyzedUrl, setAnalyzedUrl] = useState<string>("")

  const closeLegal = useCallback(() => setLegalType(null), [])

  const handleAuditComplete = useCallback((audit: AuditRecord) => {
    setAnalyzedUrl(audit.url)
  }, [])

  const handleSelectPackage = useCallback((tier: string) => {
    setSelectedPackage(tier)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    try {
      localStorage.setItem("tdl-theme", theme)
    } catch {
      // Theme switching still works when persistence is unavailable.
    }
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"))
  }, [])

  return (
    <div className="app-shell min-h-full">
      <ScrollProgress />
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenPortal={() => setIsPortalOpen(true)}
      />
      <main>
        <HeroSection />
        <MarqueeStrip />
        <GrowthSystem />
        <BentoServices />
        <AuditSection onAuditComplete={handleAuditComplete} />
        <PackagesSection onSelectPackage={handleSelectPackage} />
        <BeforeAfterSection />
        <CaseStudiesSection />
        <BlueprintSection />
        <FAQSection />
        <FinalCTA
          selectedPackage={selectedPackage}
          analyzedUrl={analyzedUrl}
        />
      </main>
      <Footer
        onLegal={setLegalType}
        onOpenPortal={() => setIsPortalOpen(true)}
      />
      <LegalDialog type={legalType} onClose={closeLegal} />
      <AdminPortal
        isOpen={isPortalOpen}
        onClose={() => setIsPortalOpen(false)}
      />
    </div>
  )
}
