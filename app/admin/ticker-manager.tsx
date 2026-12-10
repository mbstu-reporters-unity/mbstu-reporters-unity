"use client"

import { useEffect, useState } from "react"
import {
  SPEEDS,
  DEFAULT_SPEED,
  bn,
  getAllTicker,
  createTickerItem,
  updateTickerItem,
  deleteTickerItem,
  getTickerBadgeConfig,
  saveTickerBadgeConfig,
  isTickerExpired,
  parseItemBadge,
  encodeItemBadge,
  tickerAnimClass,
  tickerBgAnimClass,
  TICKER_BADGE_ICONS,
  TICKER_ANIMATIONS,
  TICKER_BG_ANIMATIONS,
  DEFAULT_TICKER_BADGE_CONFIG,
  type TickerItem,
  type TickerInput,
  type TickerLevel,
  type TickerBadgeConfig,
} from "../../lib/ticker"
import { renderTickerBadgeIcon } from "../../components/portal/news-ticker"
import { login, getVisiblePosts, SB_URL, SB_KEY, type Post } from "../../lib/sb"
import { getNotices, type Notice } from "../../lib/notices"
import {
  Palette,
  Sparkles,
  Eye,
  EyeOff,
  Settings2,
  Clock,
  Radio,
  Lock,
  PlusCircle,
  Download,
  RotateCcw,
  Tag,
} from "lucide-react"

const inp = "w-full border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm bg-slate-50 text-slate-800 focus:bg-white focus:outline-none focus:border-cyan-500 transition"
const selectInp = "w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-slate-50 text-slate-800 focus:bg-white focus:outline-none focus:border-cyan-500 transition"
const btnPrimary = "w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-xl py-3 font-bold text-sm shadow cursor-pointer transition disabled:opacity-50 active:scale-98"

const DEF_TEXT = "#1e293b"
const DEF_BG = "#ffffff"

const EMAIL_TYPO_MAP: Record<string, string> = {
  "gail.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "yaho.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "icloud.con": "icloud.com",
}

function validateReLoginEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase()
  if (!email) return "আপনার ইমেইল ঠিকানা লিখুন"
  if (/\s/.test(email)) return "ইমেইল ঠিকানায় কোনো ফাঁকা স্থান (Space) থাকতে পারবে না"
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.includes("..")) {
    return "সঠিক ইমেইল ঠিকানা লিখুন (যেমন: name@gmail.com)"
  }
  const [local, domain] = email.split("@")
  if (!local || !domain) return "সঠিক ইমেইল ঠিকানা লিখুন"
  const suggestion = EMAIL_TYPO_MAP[domain]
  if (suggestion) {
    return `ইমেইলের ডোমেইনে ভুল রয়েছে ("${domain}")। আপনি কি "${local}@${suggestion}" লিখতে চেয়েছিলেন?`
  }
  return null
}

// দ্রুত ১-ক্লিকে ব্যাজ নির্বাচনের প্রিসেট
const ITEM_BADGE_PRESETS = [
  { text: "ব্রেকিং", icon: "siren", bg: "#dc2626" },
  { text: "শিক্ষা", icon: "star", bg: "#2563eb" },
  { text: "চাকরি", icon: "award", bg: "#059669" },
  { text: "ক্যাম্পাস", icon: "compass", bg: "#0284c7" },
  { text: "খেলাধুলা", icon: "flame", bg: "#d97706" },
  { text: "বিজ্ঞপ্তি", icon: "bell", bg: "#7c3aed" },
  { text: "এইমাত্র পাওয়া", icon: "zap", bg: "#e11d48" },
  { text: "বিশেষ সংবাদ", icon: "sparkles", bg: "#4338ca" },
]

function isJwtExpired(tokenStr: string): boolean {
  try {
    const parts = tokenStr.split(".")
    if (parts.length !== 3) return true
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")))
    if (!payload.exp) return false
    return Date.now() >= payload.exp * 1000 - 60000
  } catch {
    return false
  }
}

async function refreshAuthToken(): Promise<string | null> {
  try {
    const rt = typeof window !== "undefined" ? localStorage.getItem("mbstu_admin_refresh_token") : null
    if (!rt) return null
    const res = await fetch(`${SB_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: rt }),
    })
    if (!res.ok) return null
    const j = await res.json()
    if (j.access_token) {
      if (typeof window !== "undefined") {
        localStorage.setItem("mbstu_admin_token", j.access_token)
        if (j.refresh_token) {
          localStorage.setItem("mbstu_admin_refresh_token", j.refresh_token)
        }
      }
      return j.access_token as string
    }
  } catch {}
  return null
}

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function TickerManager({ token: initialToken, author }: { token: string; author: string }) {
  const [token, setToken] = useState(initialToken)
  const [activeTab, setActiveTab] = useState<"items" | "badge">("items")

  const [list, setList] = useState<TickerItem[]>([])
  const [badgeCfg, setBadgeCfg] = useState<TickerBadgeConfig>(DEFAULT_TICKER_BADGE_CONFIG)
  const [recentPosts, setRecentPosts] = useState<Post[]>([])
  const [recentNotices, setRecentNotices] = useState<Notice[]>([])
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState(false)

  const [showReLogin, setShowReLogin] = useState(false)
  const [reLoginEmail, setReLoginEmail] = useState("")
  const [reLoginPassword, setReLoginPassword] = useState("")
  const [showReLoginPassword, setShowReLoginPassword] = useState(false)
  const [reLoginBusy, setReLoginBusy] = useState(false)

  const [editId, setEditId] = useState<string | null>(null)
  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")
  const [level, setLevel] = useState<TickerLevel>("normal")
  const [textColor, setTextColor] = useState<string | null>(null)
  const [bgColor, setBgColor] = useState<string | null>(null)
  const [speed, setSpeed] = useState(DEFAULT_SPEED)
  const [sound, setSound] = useState(false)

  // প্রতিটি সংবাদের নিজস্ব ব্যাজ স্টেট
  const [itemBadgeText, setItemBadgeText] = useState("")
  const [itemBadgeIcon, setItemBadgeIcon] = useState("")
  const [itemBadgeBg, setItemBadgeBg] = useState("")

  const [expiryMode, setExpiryMode] = useState<"none" | "preset" | "custom" | "datetime">("none")
  const [presetDuration, setPresetDuration] = useState("1440")
  const [customUnit, setCustomUnit] = useState<"min" | "hour" | "day">("day")
  const [customValue, setCustomValue] = useState("7")
  const [customDateTime, setCustomDateTime] = useState("")

  useEffect(() => {
    setToken(initialToken)
    try {
      const savedEmail = localStorage.getItem("mbstu_admin_email")
      if (savedEmail) setReLoginEmail(savedEmail)
    } catch {}
  }, [initialToken])

  async function getActiveToken(): Promise<string> {
    if (!token || isJwtExpired(token)) {
      const fresh = await refreshAuthToken()
      if (fresh) {
        setToken(fresh)
        return fresh
      }
    }
    return token
  }

  async function load() {
    try {
      const currentTok = await getActiveToken()
      const [data, cfg, posts, notices] = await Promise.all([
        getAllTicker(currentTok),
        getTickerBadgeConfig(),
        getVisiblePosts(20).catch(() => []),
        getNotices(currentTok, false).catch(() => []),
      ])
      setList(data)
      if (cfg) setBadgeCfg(cfg)
      setRecentPosts(posts)
      setRecentNotices(notices.slice(0, 15))
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : ""
      if (/jwt|expired|token/i.test(m)) {
        setShowReLogin(true)
      }
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  function resetForm() {
    setEditId(null)
    setTitle("")
    setUrl("")
    setLevel("normal")
    setTextColor(null)
    setBgColor(null)
    setSpeed(DEFAULT_SPEED)
    setItemBadgeText("")
    setItemBadgeIcon("")
    setItemBadgeBg("")
    setExpiryMode("none")
    setPresetDuration("1440")
    setCustomValue("7")
    setCustomDateTime("")
    setSound(false)
  }

  function presetLevel(kind: TickerLevel) {
    setLevel(kind)
    if (kind === "urgent") {
      setTextColor("#ffffff")
      setBgColor("#dc2626")
      if (!itemBadgeText) {
        setItemBadgeText("ব্রেকিং")
        setItemBadgeIcon("siren")
        setItemBadgeBg("#dc2626")
      }
    } else {
      setTextColor(null)
      setBgColor(null)
    }
  }

  function startEdit(s: TickerItem) {
    setEditId(s.id)
    const { cleanTitle, badge } = parseItemBadge(s.title)
    setTitle(cleanTitle)
    setItemBadgeText(badge?.text || "")
    setItemBadgeIcon(badge?.icon || "")
    setItemBadgeBg(badge?.bgColor || "")
    setUrl(s.url || "")
    setLevel(s.level)
    setTextColor(s.text_color)
    setBgColor(s.bg_color)
    setSpeed(s.speed || DEFAULT_SPEED)
    setSound(s.sound_alert)
    setExpiryMode(s.expires_at ? "datetime" : "none")
    setCustomDateTime(toLocalDateTimeInput(s.expires_at))
    setMsg("")
    setActiveTab("items")
    window.scrollTo({ top: 100, behavior: "smooth" })
  }

  function calculateExpiry(): string | null {
    if (expiryMode === "none") return null
    if (expiryMode === "datetime") {
      return customDateTime ? new Date(customDateTime).toISOString() : null
    }
    if (expiryMode === "custom") {
      const val = Math.max(1, Number(customValue) || 1)
      let multiplier = 60 * 1000
      if (customUnit === "hour") multiplier = 60 * 60 * 1000
      if (customUnit === "day") multiplier = 24 * 60 * 60 * 1000
      return new Date(Date.now() + val * multiplier).toISOString()
    }
    if (expiryMode === "preset") {
      const minutes = Number(presetDuration) || 1440
      return new Date(Date.now() + minutes * 60000).toISOString()
    }
    return null
  }

  async function handleSaveItem() {
    const t = title.trim()
    if (!t) {
      setMsg("❌ শিরোনাম লিখুন")
      return
    }
    const u = url.trim()
    if (u && !/^(https?:\/\/|\/)/i.test(u)) {
      setMsg("❌ লিংক https:// বা / দিয়ে শুরু হতে হবে")
      return
    }

    setBusy(true)
    setMsg("")
    try {
      const expires = calculateExpiry()
      const badgeInfo = itemBadgeText.trim()
        ? {
            text: itemBadgeText.trim(),
            icon: itemBadgeIcon || undefined,
            bgColor: itemBadgeBg || undefined,
          }
        : null

      const finalTitle = encodeItemBadge(t, badgeInfo)

      const base = {
        title: finalTitle,
        url: u || null,
        level,
        text_color: textColor,
        bg_color: bgColor,
        speed,
        sound_alert: sound,
        expires_at: expires,
      }

      const activeTok = await getActiveToken()

      const saveOperation = async (currentAuthToken: string) => {
        if (editId) {
          await updateTickerItem(currentAuthToken, editId, base)
        } else {
          const nextOrder = list.length ? Math.max(...list.map((s) => s.sort_order)) + 10 : 0
          await createTickerItem(currentAuthToken, {
            ...base,
            is_active: true,
            sort_order: nextOrder,
            author_name: author || null,
          })
        }
      }

      try {
        await saveOperation(activeTok)
      } catch (err: unknown) {
        const m = err instanceof Error ? err.message : ""
        if (/jwt|expired|token/i.test(m)) {
          const fresh = await refreshAuthToken()
          if (fresh) {
            setToken(fresh)
            await saveOperation(fresh)
          } else {
            setShowReLogin(true)
            setBusy(false)
            return
          }
        } else {
          throw err
        }
      }

      setMsg("🚀 ব্রেকিং সফলভাবে প্রকাশিত ও লাইভ হয়েছে!")
      resetForm()
      await load()
    } catch (e: unknown) {
      setMsg("❌ " + (e instanceof Error ? e.message : "পোস্ট করতে সমস্যা হয়েছে"))
    }
    setBusy(false)
  }

  async function handleSaveBadgeConfig(nextCfg?: TickerBadgeConfig) {
    setBusy(true)
    setMsg("")
    try {
      const activeTok = await getActiveToken()
      const target = nextCfg || badgeCfg
      await saveTickerBadgeConfig(activeTok, target)
      setBadgeCfg(target)
      setMsg("✅ ব্রেকিং বেজ ও [সংক্ষেপ] ডিজাইন সফলভাবে সেভ হয়েছে")
    } catch (e: unknown) {
      setMsg("❌ " + (e instanceof Error ? e.message : "সেভ করা যায়নি"))
    }
    setBusy(false)
  }

  async function patchItem(id: string, data: Partial<TickerInput>) {
    const prev = list
    setList((l) => l.map((s) => (s.id === id ? { ...s, ...data } : s)))
    try {
      const activeTok = await getActiveToken()
      await updateTickerItem(activeTok, id, data)
    } catch (e: unknown) {
      setList(prev)
      const m = e instanceof Error ? e.message : ""
      if (/jwt|expired|token/i.test(m)) setShowReLogin(true)
    }
  }

  function toggleActive(s: TickerItem) {
    patchItem(s.id, { is_active: !s.is_active, expires_at: null })
  }

  async function moveItem(i: number, d: -1 | 1) {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const arr = [...list]
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    const next = arr.map((s, k) => ({ ...s, sort_order: k * 10 }))
    const prev = list
    setList(next)
    try {
      const activeTok = await getActiveToken()
      await Promise.all(
        next
          .filter((s) => prev.find((p) => p.id === s.id)?.sort_order !== s.sort_order)
          .map((s) => updateTickerItem(activeTok, s.id, { sort_order: s.sort_order }))
      )
    } catch {
      setList(prev)
    }
  }

  async function removeItem(id: string) {
    if (!confirm("এই শিরোনামটি মুছে ফেলতে চান?")) return
    const prev = list
    setList((l) => l.filter((s) => s.id !== id))
    if (editId === id) resetForm()
    try {
      const activeTok = await getActiveToken()
      await deleteTickerItem(activeTok, id)
    } catch {
      setList(prev)
    }
  }

  async function handleQuickReLogin() {
    const emailErr = validateReLoginEmail(reLoginEmail)
    if (emailErr) {
      alert(emailErr)
      return
    }
    if (!reLoginPassword) {
      alert("পাসওয়ার্ড লিখুন")
      return
    }
    setReLoginBusy(true)
    try {
      const newTok = await login(reLoginEmail.trim().toLowerCase(), reLoginPassword)
      setToken(newTok)
      setShowReLogin(false)
      setReLoginPassword("")
      setShowReLoginPassword(false)
      setMsg("✅ সেশন সফলভাবে রিনিউ হয়েছে!")
      await load()
    } catch (err: unknown) {
      alert("লগইন ব্যর্থ: " + (err instanceof Error ? err.message : "ইমেইল বা পাসওয়ার্ড ভুল"))
    }
    setReLoginBusy(false)
  }

  function handleImportSource(val: string) {
    if (!val) return
    if (val.startsWith("post:")) {
      const id = val.slice(5)
      const p = recentPosts.find((x) => x.id === id)
      if (p) {
        setTitle(p.title)
        setUrl(`/post/${p.id}`)
        // ক্যাটাগরি অনুযায়ী অটোমেটিক ব্যাজ নির্বাচন
        if (p.category) {
          setItemBadgeText(p.category)
          if (/চাকরি|স্কলারশিপ/i.test(p.category)) {
            setItemBadgeIcon("award")
            setItemBadgeBg("#059669")
          } else if (/শিক্ষা|একাডেমিক|গবেষণা/i.test(p.category)) {
            setItemBadgeIcon("star")
            setItemBadgeBg("#2563eb")
          } else if (/খেলা/i.test(p.category)) {
            setItemBadgeIcon("flame")
            setItemBadgeBg("#d97706")
          } else {
            setItemBadgeIcon("radio")
            setItemBadgeBg("#0284c7")
          }
        }
      }
    } else if (val.startsWith("notice:")) {
      const id = val.slice(7)
      const n = recentNotices.find((x) => x.id === id)
      if (n) {
        setTitle(n.title)
        setUrl(`/notices?n=${n.id}`)
        setItemBadgeText("বিজ্ঞপ্তি")
        setItemBadgeIcon("bell")
        setItemBadgeBg("#7c3aed")
      }
    }
  }

  const liveCount = list.filter((t) => t.is_active !== false && !isTickerExpired(t)).length
  const hasGradient2 = Boolean(badgeCfg.bg_color2?.trim())

  // লাইভ প্রিভিউতে এই সংবাদের ব্যাজ যদি থাকে সেটা দেখাবে, না থাকলে গ্লোবাল ব্যাজ দেখাবে
  const previewBadgeBg = itemBadgeBg
    ? itemBadgeBg
    : hasGradient2
      ? `linear-gradient(135deg, ${badgeCfg.bg_color || "#c8102e"}, ${badgeCfg.bg_color2})`
      : badgeCfg.bg_color || "#c8102e"

  const previewBadgeText = itemBadgeText.trim() || badgeCfg.badge_text || "সর্বশেষ"
  const previewBadgeIcon = itemBadgeIcon || badgeCfg.icon

  return (
    <div className="space-y-4 text-slate-800">
      {showReLogin && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-2.5 text-xs text-rose-950 shadow-sm animate-in fade-in">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5 text-sm text-rose-800">
              <Lock className="size-4" /> সেশনের মেয়াদ শেষ — ঝটপট রি-লগইন করুন
            </span>
            <button
              type="button"
              onClick={() => {
                setShowReLogin(false)
                setShowReLoginPassword(false)
              }}
              className="text-slate-500 underline font-bold"
            >
              বন্ধ
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              className={inp}
              placeholder="আপনার জিমেইল"
              type="email"
              value={reLoginEmail}
              onChange={(e) => setReLoginEmail(e.target.value)}
            />
            <div className="relative">
              <input
                className={`${inp} pr-10`}
                placeholder="পাসওয়ার্ড"
                type={showReLoginPassword ? "text" : "password"}
                value={reLoginPassword}
                onChange={(e) => setReLoginPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowReLoginPassword((v) => !v)}
                aria-label={showReLoginPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                title={showReLoginPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer p-1"
              >
                {showReLoginPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleQuickReLogin}
            disabled={reLoginBusy}
            className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 rounded-xl transition cursor-pointer"
          >
            {reLoginBusy ? "লগইন হচ্ছে..." : "✓ রি-লগইন করুন"}
          </button>
        </div>
      )}

      {/* গ্লোবাল অন/অফ টগল */}
      <div className="flex items-center justify-between bg-white rounded-2xl px-4 py-3 shadow-xs border border-slate-200 text-xs">
        <div>
          <p className="font-bold text-slate-900">হোমপেজে ব্রেকিং টিকার চালু/বন্ধ</p>
          <p className="text-[11px] text-slate-500">বন্ধ করলে সব শিরোনাম ডিলিট না করেই হোমপেজ থেকে টিকার লুকানো যাবে</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            handleSaveBadgeConfig({
              ...badgeCfg,
              ticker_enabled: badgeCfg.ticker_enabled === false ? true : false,
            })
          }
          className={`h-6 w-11 rounded-full transition-colors cursor-pointer relative shrink-0 ${
            badgeCfg.ticker_enabled !== false ? "bg-emerald-600" : "bg-slate-300"
          }`}
          aria-label="টিকার চালু বা বন্ধ"
        >
          <span
            className={`absolute top-0.5 size-5 rounded-full bg-white transition-all shadow ${
              badgeCfg.ticker_enabled !== false ? "left-5.5" : "left-0.5"
            }`}
          />
        </button>
      </div>

      {/* সাব-ট্যাব ন্যাভিগেশন */}
      <div className="flex bg-white rounded-2xl p-1.5 shadow-xs border border-slate-200 gap-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("items")}
          className={`flex-1 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "items"
              ? "bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Radio className="size-4" />
          <span>১. ব্রেকিং প্রকাশ ({list.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("badge")}
          className={`flex-1 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "badge"
              ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Palette className="size-4" />
          <span>২. ডিফল্ট বেজ ও [সংক্ষেপ] স্টুডিও</span>
        </button>
      </div>

      {msg && (
        <div className="text-xs sm:text-sm font-bold text-center p-3 rounded-2xl border bg-cyan-50 border-cyan-200 text-cyan-900 shadow-xs">
          {msg}
        </div>
      )}

      {/* লাইভ প্রিভিউ বক্স */}
      <div className="bg-slate-900 text-white p-3.5 rounded-2xl border border-slate-800 space-y-2 shadow-md">
        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 text-xs">
          <span className="text-cyan-400 font-bold flex items-center gap-1.5">
            <Eye className="size-3.5" /> 👁️ লাইভ প্রিভিউ (হোমপেজের মতো):
          </span>
          <span className="text-[10px] text-amber-300 font-semibold">
            {bn(liveCount)}টি সক্রিয় ব্রেকিং
          </span>
        </div>

        <div className="rounded-full overflow-hidden border border-slate-700 flex items-center bg-white text-slate-900 text-xs sm:text-sm p-1">
          <div
            className={`flex items-center gap-1.5 px-3 py-1 font-bold shrink-0 select-none rounded-full overflow-hidden relative ${tickerBgAnimClass(
              badgeCfg.bg_animation
            )}`}
            style={{
              background: previewBadgeBg,
              color: itemBadgeText ? "#ffffff" : badgeCfg.text_color || "#ffffff",
            }}
          >
            <span className={`inline-flex shrink-0 ${tickerAnimClass(badgeCfg.icon_animation)}`}>
              {renderTickerBadgeIcon(previewBadgeIcon, "size-3.5")}
            </span>
            <div className="flex flex-col leading-none">
              <span className={tickerAnimClass(badgeCfg.text_animation)}>
                {previewBadgeText}
              </span>
              {!itemBadgeText && badgeCfg.show_subtext && badgeCfg.badge_subtext?.trim() && (
                <span className="text-[8px] font-bold tracking-wider opacity-90 mt-0.5">
                  {badgeCfg.badge_subtext}
                </span>
              )}
            </div>
          </div>

          <div
            className="px-3 py-1.5 truncate flex-1 flex items-center gap-2 rounded-r-full"
            style={{
              backgroundColor: bgColor || (level === "urgent" ? "rgba(220,38,38,0.1)" : DEF_BG),
              color: textColor || (level === "urgent" ? "#dc2626" : DEF_TEXT),
            }}
          >
            {level === "urgent" && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 bg-amber-400 text-slate-950">
                জরুরি
              </span>
            )}
            {badgeCfg.show_brief && badgeCfg.brief_text && !url.trim() && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 shadow-xs ${tickerAnimClass(
                  badgeCfg.brief_animation
                )}`}
                style={{
                  color: badgeCfg.brief_color || "#c8102e",
                  backgroundColor: badgeCfg.brief_bg_color || "#fee2e2",
                }}
              >
                {badgeCfg.brief_text}
              </span>
            )}
            <span className="truncate font-bold">
              {title.trim() || "এখানে ব্রেকিং সংবাদের শিরোনাম চলবে..."}
            </span>
          </div>
        </div>
      </div>

      {/* ট্যাব ১: ব্রেকিং প্রকাশ */}
      {activeTab === "items" && (
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="font-bold text-sm sm:text-base text-slate-800">
              {editId ? "✏️ ব্রেকিং শিরোনাম এডিট করুন" : "⚡ নতুন ব্রেকিং যুক্ত করুন"}
            </h2>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
              >
                <PlusCircle className="size-3.5" /> নতুন আরেকটি লিখুন
              </button>
            )}
          </div>

          {/* ১-ক্লিকে সংবাদ/নোটিশ থেকে আমদানি */}
          {(recentPosts.length > 0 || recentNotices.length > 0) && (
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1.5">
              <label className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <Download className="size-3.5" />
                <span>⚡ প্রকাশিত সংবাদ বা নোটিশ থেকে ১-ক্লিকে আনুন (ঐচ্ছিক):</span>
              </label>
              <select
                className={selectInp}
                value=""
                onChange={(e) => handleImportSource(e.target.value)}
              >
                <option value="">— যেকোনো সংবাদ বা নোটিশ বেছে নিন —</option>
                {recentPosts.length > 0 && (
                  <optgroup label="📰 সাম্প্রতিক সংবাদ">
                    {recentPosts.map((p) => (
                      <option key={p.id} value={`post:${p.id}`}>
                        {p.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                {recentNotices.length > 0 && (
                  <optgroup label="🔔 সাম্প্রতিক নোটিশ">
                    {recentNotices.map((n) => (
                      <option key={n.id} value={`notice:${n.id}`}>
                        {n.title}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          )}

          {/* ⭐ এই সংবাদের নিজস্ব ব্যাজ (Custom Badge for this News) ⭐ */}
          <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <Tag className="size-3.5 text-blue-700" />
                <span>এই সংবাদের নিজস্ব ব্যাজ (Badge):</span>
              </span>
              {itemBadgeText && (
                <button
                  type="button"
                  onClick={() => {
                    setItemBadgeText("")
                    setItemBadgeIcon("")
                    setItemBadgeBg("")
                  }}
                  className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  ✕ ডিফল্ট ব্যাজ রাখুন
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ITEM_BADGE_PRESETS.map((bp) => (
                <button
                  key={bp.text}
                  type="button"
                  onClick={() => {
                    setItemBadgeText(bp.text)
                    setItemBadgeIcon(bp.icon)
                    setItemBadgeBg(bp.bg)
                  }}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                    itemBadgeText === bp.text
                      ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span>{bp.text}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
              <input
                className={inp}
                placeholder="কাস্টম ব্যাজের নাম (যেমন: শিক্ষা / চাকরি / ব্রেকিং)"
                value={itemBadgeText}
                onChange={(e) => setItemBadgeText(e.target.value)}
              />

              <select
                className={selectInp}
                value={itemBadgeIcon || "radio"}
                onChange={(e) => setItemBadgeIcon(e.target.value)}
              >
                <option value="">— আইকন বাছুন —</option>
                {TICKER_BADGE_ICONS.map((ic) => (
                  <option key={ic.key} value={ic.key}>
                    {ic.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
                <input
                  type="color"
                  value={itemBadgeBg || "#0284c7"}
                  onChange={(e) => setItemBadgeBg(e.target.value)}
                  className="size-6 rounded border bg-white cursor-pointer"
                />
                <span className="text-[11px] font-semibold text-slate-700">ব্যাজের রঙ</span>
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              💡 ফাঁকা রাখলে ২নং ট্যাবের ডিফল্ট ব্যাজ দেখাবে। কোনো নাম (যেমন: <b>শিক্ষা</b> বা <b>চাকরি</b>) দিলে শুধু এই সংবাদের জন্যই সেই ব্যাজটি দেখাবে।
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-bold text-slate-700">ব্রেকিং শিরোনাম * (সীমাহীন অক্ষর):</label>
              <span className="text-[11px] font-semibold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200">
                মোট {bn(title.length)} টি অক্ষর
              </span>
            </div>
            <textarea
              className={inp}
              rows={3}
              placeholder="ব্রেকিং সংবাদ এখানে লিখুন..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">মূল সংবাদের লিংক (ঐচ্ছিক):</label>
            <input
              className={inp}
              placeholder="https://... অথবা /post/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => presetLevel("normal")}
              className={`rounded-xl py-2 text-xs font-bold border cursor-pointer transition ${
                level === "normal"
                  ? "bg-slate-800 text-white border-slate-800"
                  : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              সাধারণ
            </button>
            <button
              type="button"
              onClick={() => presetLevel("urgent")}
              className={`rounded-xl py-2 text-xs font-bold border cursor-pointer transition ${
                level === "urgent"
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white text-rose-600 border-rose-200"
              }`}
            >
              🚨 রেড অ্যালার্ট
            </button>
          </div>

          {/* কাস্টম লেখা ও ব্যাকগ্রাউন্ড রঙ */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">🎨 শিরোনামের রঙ ও ব্যাকগ্রাউন্ড (ঐচ্ছিক):</span>
              {(textColor || bgColor) && (
                <button
                  type="button"
                  onClick={() => {
                    setTextColor(null)
                    setBgColor(null)
                  }}
                  className="text-[11px] font-bold text-cyan-700 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="size-3" /> ডিফল্ট রঙ
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
                <input
                  type="color"
                  value={textColor || DEF_TEXT}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="size-6 rounded border bg-transparent cursor-pointer"
                />
                <span className="font-semibold text-slate-700">লেখার রঙ</span>
              </label>
              <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
                <input
                  type="color"
                  value={bgColor || DEF_BG}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="size-6 rounded border bg-transparent cursor-pointer"
                />
                <span className="font-semibold text-slate-700">টিকার ব্যাকগ্রাউন্ড</span>
              </label>
            </div>
          </div>

          {/* গতি ও মেয়াদকাল */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">স্ক্রলের গতি:</label>
              <select className={selectInp} value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                {SPEEDS.map((p) => (
                  <option key={p.v} value={p.v}>
                    {p.t}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="font-bold text-slate-700 flex items-center gap-1">
                <Clock className="size-3.5 text-cyan-700" />
                <span>মেয়াদকাল (অটো বন্ধ হওয়া):</span>
              </label>
              <select
                className={selectInp}
                value={expiryMode}
                onChange={(e) => setExpiryMode(e.target.value as "none" | "preset" | "custom" | "datetime")}
              >
                <option value="none">♾️ সবসময় চলবে (স্থায়ী)</option>
                <option value="preset">⏱️ প্রিসেট নির্দিষ্ট সময়</option>
                <option value="custom">⚙️ কাস্টম সময় (মিনিট/ঘণ্টা/দিন)</option>
                <option value="datetime">📅 নির্দিষ্ট তারিখ ও সময়</option>
              </select>

              {expiryMode === "preset" && (
                <select
                  className={selectInp}
                  value={presetDuration}
                  onChange={(e) => setPresetDuration(e.target.value)}
                >
                  <option value="60">১ ঘণ্টা পর বন্ধ হবে</option>
                  <option value="180">৩ ঘণ্টা পর বন্ধ হবে</option>
                  <option value="360">৬ ঘণ্টা পর বন্ধ হবে</option>
                  <option value="720">১২ ঘণ্টা পর বন্ধ হবে</option>
                  <option value="1440">২৪ ঘণ্টা (১ দিন) পর বন্ধ হবে</option>
                  <option value="4320">৩ দিন পর বন্ধ হবে</option>
                  <option value="10080">৭ দিন পর বন্ধ হবে</option>
                </select>
              )}

              {expiryMode === "custom" && (
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    className={inp}
                    value={customValue}
                    onChange={(e) => setCustomValue(e.target.value)}
                  />
                  <select
                    className={selectInp}
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as "min" | "hour" | "day")}
                  >
                    <option value="min">মিনিট</option>
                    <option value="hour">ঘণ্টা</option>
                    <option value="day">দিন</option>
                  </select>
                </div>
              )}

              {expiryMode === "datetime" && (
                <input
                  type="datetime-local"
                  className={inp}
                  value={customDateTime}
                  onChange={(e) => setCustomDateTime(e.target.value)}
                />
              )}
            </div>
          </div>

          <button className={btnPrimary} onClick={handleSaveItem} disabled={busy}>
            {busy ? "সংরক্ষণ হচ্ছে..." : editId ? "ব্রেকিং আপডেট করুন" : "🚀 GO LIVE (ব্রেকিং প্রকাশ করুন)"}
          </button>
        </div>
      )}

      {/* ট্যাব ২: ডিফল্ট বেজ ও [সংক্ষেপ] ডিজাইন স্টুডিও */}
      {activeTab === "badge" && (
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <div>
              <h2 className="font-bold text-sm sm:text-base text-slate-800 flex items-center gap-2">
                <Settings2 className="size-4 text-cyan-600" />
                <span>ডিফল্ট বেজ ও [সংক্ষেপ] ডিজাইন স্টুডিও</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                যেসব সংবাদের নিজস্ব ব্যাজ দেওয়া থাকবে না, সেগুলোতে নিচের এই ডিফল্ট ব্যাজটি দেখাবে।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBadgeCfg(DEFAULT_TICKER_BADGE_CONFIG)}
              className="text-xs font-bold text-slate-500 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="size-3.5" /> ডিফল্ট
            </button>
          </div>

          {/* ১. আইকন ও আইকন অ্যানিমেশন */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">১. ডিফল্ট বেজ আইকন:</label>
              <select
                className={selectInp}
                value={badgeCfg.icon}
                onChange={(e) => setBadgeCfg({ ...badgeCfg, icon: e.target.value })}
              >
                {TICKER_BADGE_ICONS.map((ic) => (
                  <option key={ic.key} value={ic.key}>
                    {ic.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">২. আইকন অ্যানিমেশন:</label>
              <select
                className={selectInp}
                value={badgeCfg.icon_animation}
                onChange={(e) => setBadgeCfg({ ...badgeCfg, icon_animation: e.target.value })}
              >
                {TICKER_ANIMATIONS.map((an) => (
                  <option key={an.key} value={an.key}>
                    {an.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ২. প্রধান লেখা, সাব-টেক্সট ও লেখার অ্যানিমেশন */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs">
            <label className="font-bold text-slate-700 block">৩. ডিফল্ট বেজের লেখা ও অ্যানিমেশন:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className={inp}
                value={badgeCfg.badge_text}
                onChange={(e) => setBadgeCfg({ ...badgeCfg, badge_text: e.target.value })}
                placeholder="যেমন: সর্বশেষ"
              />
              <select
                className={selectInp}
                value={badgeCfg.text_animation}
                onChange={(e) => setBadgeCfg({ ...badgeCfg, text_animation: e.target.value })}
              >
                {TICKER_ANIMATIONS.map((an) => (
                  <option key={an.key} value={an.key}>
                    লেখা: {an.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(badgeCfg.show_subtext)}
                  onChange={(e) => setBadgeCfg({ ...badgeCfg, show_subtext: e.target.checked })}
                  className="size-4 accent-cyan-600"
                />
                <span>উপ-লেখা (Subtext) দেখান</span>
              </label>

              {badgeCfg.show_subtext && (
                <input
                  className={`${inp} flex-1 min-w-[150px]`}
                  value={badgeCfg.badge_subtext}
                  onChange={(e) => setBadgeCfg({ ...badgeCfg, badge_subtext: e.target.value })}
                  placeholder="LIVE UPDATES"
                />
              )}
            </div>
          </div>

          {/* ৩. ব্যাকগ্রাউন্ড রঙ, গ্রেডিয়েন্ট ও অ্যানিমেশন */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs">
            <label className="font-bold text-slate-700 block">৪. ডিফল্ট বেজের ব্যাকগ্রাউন্ড রঙ ও গ্রেডিয়েন্ট:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
                <input
                  type="color"
                  value={badgeCfg.bg_color || "#c8102e"}
                  onChange={(e) => setBadgeCfg({ ...badgeCfg, bg_color: e.target.value })}
                  className="size-7 rounded border bg-white cursor-pointer"
                />
                <input
                  className="flex-1 text-xs font-mono bg-transparent focus:outline-none"
                  value={badgeCfg.bg_color}
                  onChange={(e) => setBadgeCfg({ ...badgeCfg, bg_color: e.target.value })}
                />
                <span className="text-[10px] text-slate-500">মূল রঙ</span>
              </div>

              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5">
                <input
                  type="color"
                  value={badgeCfg.text_color || "#ffffff"}
                  onChange={(e) => setBadgeCfg({ ...badgeCfg, text_color: e.target.value })}
                  className="size-7 rounded border bg-white cursor-pointer"
                />
                <input
                  className="flex-1 text-xs font-mono bg-transparent focus:outline-none"
                  value={badgeCfg.text_color}
                  onChange={(e) => setBadgeCfg({ ...badgeCfg, text_color: e.target.value })}
                />
                <span className="text-[10px] text-slate-500">লেখার রঙ</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasGradient2}
                  onChange={(e) =>
                    setBadgeCfg({
                      ...badgeCfg,
                      bg_color2: e.target.checked ? "#991b1b" : "",
                    })
                  }
                  className="size-4 accent-cyan-600"
                />
                <span>২য় গ্রেডিয়েন্ট রঙ ব্যবহার করুন</span>
              </label>

              {hasGradient2 && (
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1">
                  <input
                    type="color"
                    value={badgeCfg.bg_color2 || "#991b1b"}
                    onChange={(e) => setBadgeCfg({ ...badgeCfg, bg_color2: e.target.value })}
                    className="size-6 rounded border bg-white cursor-pointer"
                  />
                  <input
                    className="w-20 text-xs font-mono bg-transparent focus:outline-none"
                    value={badgeCfg.bg_color2 || ""}
                    onChange={(e) => setBadgeCfg({ ...badgeCfg, bg_color2: e.target.value })}
                  />
                </div>
              )}
            </div>

            <select
              className={selectInp}
              value={badgeCfg.bg_animation}
              onChange={(e) => setBadgeCfg({ ...badgeCfg, bg_animation: e.target.value })}
            >
              {TICKER_BG_ANIMATIONS.map((an) => (
                <option key={an.key} value={an.key}>
                  ব্যাকগ্রাউন্ড: {an.label}
                </option>
              ))}
            </select>
          </div>

          {/* ৪. [সংক্ষেপ] স্টুডিও */}
          <div className="p-3 bg-rose-50/50 border border-rose-200 rounded-xl space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <label className="font-bold text-rose-950 flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={badgeCfg.show_brief}
                  onChange={(e) => setBadgeCfg({ ...badgeCfg, show_brief: e.target.checked })}
                  className="size-4 accent-rose-600"
                />
                <span>৫. [সংক্ষেপ] ব্যাজ দেখান (লিংক না থাকলে)</span>
              </label>
            </div>

            {badgeCfg.show_brief && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    className={inp}
                    value={badgeCfg.brief_text}
                    onChange={(e) => setBadgeCfg({ ...badgeCfg, brief_text: e.target.value })}
                    placeholder="[সংক্ষেপ]"
                  />
                  <select
                    className={selectInp}
                    value={badgeCfg.brief_animation}
                    onChange={(e) => setBadgeCfg({ ...badgeCfg, brief_animation: e.target.value })}
                  >
                    {TICKER_ANIMATIONS.map((an) => (
                      <option key={an.key} value={an.key}>
                        {an.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
                    <input
                      type="color"
                      value={badgeCfg.brief_color || "#c8102e"}
                      onChange={(e) => setBadgeCfg({ ...badgeCfg, brief_color: e.target.value })}
                      className="size-6 rounded border bg-white cursor-pointer"
                    />
                    <span className="font-semibold">লেখার রঙ</span>
                  </label>
                  <label className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
                    <input
                      type="color"
                      value={badgeCfg.brief_bg_color || "#fee2e2"}
                      onChange={(e) => setBadgeCfg({ ...badgeCfg, brief_bg_color: e.target.value })}
                      className="size-6 rounded border bg-white cursor-pointer"
                    />
                    <span className="font-semibold">ব্যাকগ্রাউন্ড</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl py-3 font-bold text-sm shadow cursor-pointer transition flex items-center justify-center gap-1.5 active:scale-98"
            onClick={() => handleSaveBadgeConfig()}
            disabled={busy}
          >
            <Sparkles className="size-4" />
            <span>{busy ? "সংরক্ষণ হচ্ছে..." : "ডিফল্ট বেজ ও [সংক্ষেপ] ডিজাইন সেভ করুন"}</span>
          </button>
        </div>
      )}

      {/* তালিকা সেকশন */}
      <div className="space-y-2.5">
        <h3 className="font-bold text-sm text-slate-800">সব শিরোনাম ({bn(list.length)})</h3>
        {list.map((s, i) => {
          const expired = isTickerExpired(s)
          const { cleanTitle, badge: itemBadge } = parseItemBadge(s.title)

          return (
            <div key={s.id} className="bg-white rounded-2xl shadow-xs p-3.5 text-sm space-y-2 border border-slate-200">
              <div className="flex items-start gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-cyan-100 font-bold text-xs text-cyan-800">
                  #{bn(i + 1)}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    {itemBadge ? (
                      <span
                        className="text-[10px] font-black px-2.5 py-0.5 rounded-full text-white shadow-2xs flex items-center gap-1"
                        style={{ backgroundColor: itemBadge.bgColor || "#0284c7" }}
                      >
                        {renderTickerBadgeIcon(itemBadge.icon, "size-2.5")}
                        <span>{itemBadge.text}</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                        ডিফল্ট ব্যাজ ({badgeCfg.badge_text || "সর্বশেষ"})
                      </span>
                    )}

                    {s.level === "urgent" && (
                      <span className="text-[10px] font-black bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200">
                        🚨 রেড অ্যালার্ট
                      </span>
                    )}
                    {expired && (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                        ⏱️ মেয়াদ শেষ
                      </span>
                    )}
                  </div>

                  <p className="font-bold text-slate-800 text-xs sm:text-sm break-words">{cleanTitle}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
                    {s.is_active && !expired ? (
                      <span className="text-emerald-700 font-bold">● সক্রিয়</span>
                    ) : (
                      <span className="text-slate-400">বন্ধ</span>
                    )}
                    <span>· {bn(cleanTitle.length)} অক্ষর</span>
                    {s.expires_at && (
                      <span>
                        · মেয়াদ:{" "}
                        {new Date(s.expires_at).toLocaleString("bn-BD", {
                          timeZone: "Asia/Dhaka",
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleActive(s)}
                  className={`h-5 w-9 rounded-full transition-colors cursor-pointer relative shrink-0 ${
                    s.is_active ? "bg-emerald-600" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${
                      s.is_active ? "left-4.5" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center gap-3 border-t border-slate-100 pt-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => moveItem(i, -1)}
                  disabled={i === 0}
                  className="text-slate-600 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                >
                  ⬆ উপরে
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(i, 1)}
                  disabled={i === list.length - 1}
                  className="text-slate-600 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                >
                  ⬇ নিচে
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(s)}
                  className="text-cyan-700 hover:underline ml-auto cursor-pointer"
                >
                  এডিট
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(s.id)}
                  className="text-rose-600 hover:underline cursor-pointer"
                >
                  মুছুন
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
