"use client"

import { useEffect, useMemo, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  FileText,
  Globe,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Menu,
  Palette,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { uploadImage } from "../../lib/sb"
import { uploadNoticeFile } from "../../lib/notices"
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettings,
  MENU_ICON_CATALOG,
  saveSiteSettings,
  type DefaultThemeId,
  type SiteSettings,
  type StatIconKey,
} from "../../lib/site-settings"
import EmergencyManager from "./emergency-manager"

const inp =
  "w-full border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 transition"
const smallInp =
  "w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-900 focus:outline-none focus:border-cyan-600"
const saveBtn =
  "w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl py-3 font-bold text-sm transition disabled:opacity-50 shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-98"

type SubTab =
  | "branding"
  | "signatures"
  | "menu"
  | "sections"
  | "stats"
  | "footer"
  | "pages"
  | "emergency"

const SUB_TABS: Array<{ key: SubTab; label: string; icon: typeof Palette }> = [
  { key: "branding", label: "ব্র্যান্ডিং ও টপ-বার", icon: Palette },
  { key: "signatures", label: "স্বাক্ষর ও সিল", icon: ShieldCheck },
  { key: "menu", label: "মেনুবার", icon: Menu },
  { key: "sections", label: "হোম সেকশন", icon: LayoutGrid },
  { key: "stats", label: "পরিসংখ্যান", icon: BarChart3 },
  { key: "footer", label: "ফুটার ও যোগাযোগ", icon: Phone },
  { key: "pages", label: "সাব-পেজ ও অন্যান্য", icon: FileText },
  { key: "emergency", label: "জরুরি সেবা", icon: ShieldAlert },
]

export default function SiteSettingsManager({
  token,
  shrink,
}: {
  token: string
  shrink: (f: File) => Promise<Blob>
}) {
  const [subTab, setSubTab] = useState<SubTab>("branding")
  const [cfg, setCfg] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  const [orgLogoFile, setOrgLogoFile] = useState<File | null>(null)
  const [univLogoFile, setUnivLogoFile] = useState<File | null>(null)
  const [constitutionFile, setConstitutionFile] = useState<File | null>(null)

  const [presSigFile, setPresSigFile] = useState<File | null>(null)
  const [gsSigFile, setGsSigFile] = useState<File | null>(null)
  const [sealFile, setSealFile] = useState<File | null>(null)

  // মেনু আইকন ছবি আপলোড ও ফিল্টার স্টেট
  const [iconGroupFilter, setIconGroupFilter] = useState<string>("প্রধান মেনু")
  const [iconSearch, setIconSearch] = useState<string>("")
  const [uploadingMenuIconId, setUploadingMenuIconId] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sub = new URLSearchParams(window.location.search).get("sub")
      if (sub && SUB_TABS.some((t) => t.key === sub)) {
        setSubTab(sub as SubTab)
      }
    }
  }, [])

  useEffect(() => {
    getSiteSettings()
      .then((data) => {
        setCfg(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const allIconEntries = useMemo(() => {
    const customEntries = (cfg.menu.customLinks || [])
      .filter((cl) => cl.labelBn.trim() || cl.labelEn.trim())
      .map((cl) => ({
        id: cl.id,
        label: cl.labelBn || cl.labelEn,
        group: "কাস্টম লিংক",
      }))
    return [...MENU_ICON_CATALOG, ...customEntries]
  }, [cfg.menu.customLinks])

  const iconGroups = useMemo(() => {
    const set = new Set<string>(["সবগুলো"])
    allIconEntries.forEach((e) => set.add(e.group))
    return Array.from(set)
  }, [allIconEntries])

  const filteredIconEntries = useMemo(() => {
    const q = iconSearch.trim().toLowerCase()
    return allIconEntries.filter((entry) => {
      if (iconGroupFilter !== "সবগুলো" && entry.group !== iconGroupFilter) {
        return false
      }
      if (!q) return true
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q) ||
        entry.group.toLowerCase().includes(q)
      )
    })
  }, [allIconEntries, iconGroupFilter, iconSearch])

  async function handleMenuIconUpload(itemId: string, label: string, file: File | null) {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setMsg("❌ অনুগ্রহ করে PNG, JPG বা WebP ছবি নির্বাচন করুন")
      return
    }
    setUploadingMenuIconId(itemId)
    setMsg(`⏳ "${label}"-এর ছবি আপলোড হচ্ছে...`)
    try {
      const processed = await shrink(file)
      const url = await uploadImage(token, processed)
      const prevHideBg = cfg.menu.iconImages?.[itemId]?.hideBg
      const nextCfg: SiteSettings = {
        ...cfg,
        menu: {
          ...cfg.menu,
          iconImages: {
            ...(cfg.menu.iconImages || {}),
            [itemId]: {
              url,
              hideBg: prevHideBg !== undefined ? prevHideBg : true,
            },
          },
        },
      }
      await saveSiteSettings(token, nextCfg)
      setCfg(nextCfg)
      setMsg(`✅ "${label}"-এর ছবি সফলভাবে আপলোড ও সেভ হয়েছে!`)
    } catch (e: any) {
      setMsg("❌ ছবি আপলোড ব্যর্থ: " + (e?.message || "Unknown error"))
    }
    setUploadingMenuIconId(null)
  }

  async function handleRemoveMenuIcon(itemId: string, label: string) {
    const nextIcons = { ...(cfg.menu.iconImages || {}) }
    delete nextIcons[itemId]
    const nextCfg: SiteSettings = {
      ...cfg,
      menu: {
        ...cfg.menu,
        iconImages: nextIcons,
      },
    }
    setCfg(nextCfg)
    try {
      await saveSiteSettings(token, nextCfg)
      setMsg(`✅ "${label}"-এর আইকন ডিফল্ট অবস্থায় ফিরিয়ে আনা হয়েছে।`)
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "সংরক্ষণ করা যায়নি"))
    }
  }

  async function handleSaveAll() {
    setBusy(true)
    setMsg("")
    try {
      const nextCfg: SiteSettings = structuredClone(cfg)

      if (orgLogoFile) {
        setMsg("সংগঠনের লোগো আপলোড হচ্ছে...")
        const url = await uploadImage(token, await shrink(orgLogoFile))
        nextCfg.branding.orgLogoUrl = url
        setOrgLogoFile(null)
      }

      if (univLogoFile) {
        setMsg("বিশ্ববিদ্যালয়ের লোগো আপলোড হচ্ছে...")
        const url = await uploadImage(token, await shrink(univLogoFile))
        nextCfg.branding.univLogoUrl = url
        setUnivLogoFile(null)
      }

      if (constitutionFile) {
        setMsg("গঠনতন্ত্রের PDF আপলোড হচ্ছে...")
        const uploadRes = await uploadNoticeFile(token, constitutionFile)
        nextCfg.behaviorAndPages.constitutionPdfUrl = uploadRes.url
        setConstitutionFile(null)
      }

      if (presSigFile) {
        setMsg("সভাপতির স্বাক্ষর আপলোড হচ্ছে...")
        const url = await uploadImage(token, await shrink(presSigFile))
        nextCfg.signatures.presidentSignatureUrl = url
        setPresSigFile(null)
      }

      if (gsSigFile) {
        setMsg("সাধারণ সম্পাদকের স্বাক্ষর আপলোড হচ্ছে...")
        const url = await uploadImage(token, await shrink(gsSigFile))
        nextCfg.signatures.gsSignatureUrl = url
        setGsSigFile(null)
      }

      if (sealFile) {
        setMsg("অফিশিয়াল সিল আপলোড হচ্ছে...")
        const url = await uploadImage(token, await shrink(sealFile))
        nextCfg.signatures.sealUrl = url
        setSealFile(null)
      }

      setMsg("সেটিংস সংরক্ষণ হচ্ছে...")
      await saveSiteSettings(token, nextCfg)
      setCfg(nextCfg)
      setMsg("✅ সাইট সেটিংস ও ডিজিটাল স্বাক্ষর সফলভাবে সংরক্ষিত হয়েছে!")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "সেভ করতে সমস্যা হয়েছে"))
    }
    setBusy(false)
  }

  function handleResetDefaults() {
    if (!confirm("সব সাইট সেটিংস ডিফল্ট অবস্থায় ফিরিয়ে আনতে চান? (সেভ বাটনে চাপার পর কার্যকর হবে)")) return
    setCfg(structuredClone(DEFAULT_SITE_SETTINGS))
    setOrgLogoFile(null)
    setUnivLogoFile(null)
    setConstitutionFile(null)
    setPresSigFile(null)
    setGsSigFile(null)
    setSealFile(null)
    setMsg("⚠️ ডিফল্ট সেটিংস লোড হয়েছে — স্থায়ী করতে নিচে 'সেভ করুন' চাপুন।")
  }

  function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir
    const arr = [...cfg.homeSections.sections]
    const fixedKeys = new Set(["hero", "leadership"])
    if (
      target < 0 ||
      target >= arr.length ||
      fixedKeys.has(arr[index]?.key) ||
      fixedKeys.has(arr[target]?.key)
    ) return
    ;[arr[index], arr[target]] = [arr[target], arr[index]]
    setCfg({ ...cfg, homeSections: { ...cfg.homeSections, sections: arr } })
  }

  function moveStat(index: number, dir: -1 | 1) {
    const target = index + dir
    const arr = [...cfg.stats.items]
    if (target < 0 || target >= arr.length) return
    ;[arr[index], arr[target]] = [arr[target], arr[index]]
    setCfg({ ...cfg, stats: { ...cfg.stats, items: arr } })
  }

  function moveQuickLink(index: number, dir: -1 | 1) {
    const target = index + dir
    const arr = [...cfg.footer.quickLinks]
    if (target < 0 || target >= arr.length) return
    ;[arr[index], arr[target]] = [arr[target], arr[index]]
    setCfg({ ...cfg, footer: { ...cfg.footer, quickLinks: arr } })
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">
        সাইট সেটিংস লোড হচ্ছে...
      </div>
    )
  }

  const orgLogoPreview = orgLogoFile ? URL.createObjectURL(orgLogoFile) : cfg.branding.orgLogoUrl
  const univLogoPreview = univLogoFile ? URL.createObjectURL(univLogoFile) : cfg.branding.univLogoUrl
  const presSigPreview = presSigFile ? URL.createObjectURL(presSigFile) : cfg.signatures?.presidentSignatureUrl || ""
  const gsSigPreview = gsSigFile ? URL.createObjectURL(gsSigFile) : cfg.signatures?.gsSignatureUrl || ""
  const sealPreview = sealFile ? URL.createObjectURL(sealFile) : cfg.signatures?.sealUrl || ""

  const customIconsCount = Object.keys(cfg.menu.iconImages || {}).filter(
    (k) => Boolean(cfg.menu.iconImages?.[k]?.url)
  ).length

  return (
    <div className="space-y-4 text-slate-800">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Globe className="size-5 text-cyan-700" />
              <span>সাইট সেটিংস (Site Settings)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ওয়েবসাইটের লোগো, নাম, ডিজিটাল স্বাক্ষর, টপ-বার, মেনুবার আইকন/ছবি, হোমপেজ সেকশন, জরুরি সেবা ও ফুটার—সবকিছু এখান থেকে নিয়ন্ত্রণ করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            <span>ডিফল্ট</span>
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-bold">
          {SUB_TABS.map((t) => {
            const Icon = t.icon
            const active = subTab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 cursor-pointer transition ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 shadow"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className={`size-3.5 ${active ? "text-cyan-400" : t.key === "emergency" ? "text-rose-600" : "text-slate-500"}`} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-2xl bg-cyan-50 border border-cyan-200 text-cyan-900 text-xs font-bold text-center shadow-xs">
          {msg}
        </div>
      )}

      {/* ==================== ১. ব্র্যান্ডিং ও টপ-বার ==================== */}
      {subTab === "branding" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              ১. সংগঠনের লোগো ও নাম (হেডার বামপাশ)
            </h3>

            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 border">
              {orgLogoPreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={orgLogoPreview}
                  alt="Org Logo"
                  className="size-12 rounded-full object-cover border bg-white shrink-0"
                />
              )}
              <div className="flex-1 min-w-0 space-y-1.5">
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer">
                  <Upload className="size-3.5" />
                  <span>সংগঠনের লোগো বদলান</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setOrgLogoFile(e.target.files?.[0] || null)}
                  />
                </label>
                {orgLogoFile && (
                  <p className="text-[11px] text-emerald-700 font-bold truncate">
                    ✓ নির্বাচিত: {orgLogoFile.name}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  সংগঠনের নাম (English):
                </label>
                <input
                  className={inp}
                  value={cfg.branding.orgNameEn}
                  onChange={(e) =>
                    setCfg({ ...cfg, branding: { ...cfg.branding, orgNameEn: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  সংগঠনের নাম (বাংলা):
                </label>
                <input
                  className={inp}
                  value={cfg.branding.orgNameBn}
                  onChange={(e) =>
                    setCfg({ ...cfg, branding: { ...cfg.branding, orgNameBn: e.target.value } })
                  }
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                সংক্ষিপ্ত ইংরেজি নাম (EN মোডের জন্য):
              </label>
              <input
                className={inp}
                value={cfg.branding.orgShortEn}
                onChange={(e) =>
                  setCfg({ ...cfg, branding: { ...cfg.branding, orgShortEn: e.target.value } })
                }
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              ২. বিশ্ববিদ্যালয়ের লোগো ও লিংক (হেডার ডানপাশ)
            </h3>

            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 border">
              {univLogoPreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={univLogoPreview}
                  alt="University Logo"
                  className="size-12 rounded-full object-cover border bg-white shrink-0"
                />
              )}
              <div className="flex-1 min-w-0 space-y-1.5">
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer">
                  <Upload className="size-3.5" />
                  <span>বিশ্ববিদ্যালয়ের লোগো বদলান</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setUnivLogoFile(e.target.files?.[0] || null)}
                  />
                </label>
                {univLogoFile && (
                  <p className="text-[11px] text-emerald-700 font-bold truncate">
                    ✓ নির্বাচিত: {univLogoFile.name}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  বিশ্ববিদ্যালয় ওয়েবসাইট লিংক:
                </label>
                <input
                  className={inp}
                  value={cfg.branding.univLinkUrl}
                  onChange={(e) =>
                    setCfg({ ...cfg, branding: { ...cfg.branding, univLinkUrl: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  পাশের টেক্সট (ঐচ্ছিক, শুধু ডেস্কটপ):
                </label>
                <input
                  className={inp}
                  placeholder="ফাঁকা রাখলে শুধু লোগো দেখাবে"
                  value={cfg.branding.univText}
                  onChange={(e) =>
                    setCfg({ ...cfg, branding: { ...cfg.branding, univText: e.target.value } })
                  }
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              ৩. টপ-বার (তারিখ, ঘড়ি, ভাষা, লোকেশন ও থিম)
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-semibold">
              {[
                { k: "showTopBar", l: "পুরো টপ-বার দেখান" },
                { k: "showClock", l: "তারিখ ও লাইভ ঘড়ি" },
                { k: "showLangSwitcher", l: "বাংলা / EN সুইচার" },
                { k: "showLocation", l: "লোকেশন ব্যাজ" },
                { k: "showThemeSwitcher", l: "৪টি থিম বাটন" },
                { k: "showSocialLinks", l: "টপ-বার সোশ্যাল আইকন" },
              ].map((sw) => (
                <label
                  key={sw.k}
                  className="flex items-center gap-2 p-2.5 rounded-xl border bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean((cfg.topBar as any)[sw.k])}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        topBar: { ...cfg.topBar, [sw.k]: e.target.checked },
                      })
                    }
                    className="size-4 accent-cyan-700"
                  />
                  <span>{sw.l}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  লোকেশন টেক্সট (বাংলা):
                </label>
                <input
                  className={inp}
                  value={cfg.topBar.locationBn}
                  onChange={(e) =>
                    setCfg({ ...cfg, topBar: { ...cfg.topBar, locationBn: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  লোকেশন টেক্সট (English):
                </label>
                <input
                  className={inp}
                  value={cfg.topBar.locationEn}
                  onChange={(e) =>
                    setCfg({ ...cfg, topBar: { ...cfg.topBar, locationEn: e.target.value } })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  ডিফল্ট ভাষা:
                </label>
                <select
                  className={inp}
                  value={cfg.topBar.defaultLang}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      topBar: { ...cfg.topBar, defaultLang: e.target.value as "bn" | "en" },
                    })
                  }
                >
                  <option value="bn">বাংলা</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  ডিফল্ট থিম:
                </label>
                <select
                  className={inp}
                  value={cfg.topBar.defaultTheme}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      topBar: { ...cfg.topBar, defaultTheme: e.target.value as DefaultThemeId },
                    })
                  }
                >
                  <option value="ocean-glass">১. ব্লু লিকুইড গ্লাস</option>
                  <option value="sunset-peach">২. সানসেট পিচ গ্লাস</option>
                  <option value="pure-frost">৩. স্নো হোয়াইট ফ্রস্টেড</option>
                  <option value="midnight-neon">৪. মিডনাইট নিয়ন গ্লাস</option>
                  <option value="daylight-light">৫. কালবেলা স্টাইল লাইট সংবাদপত্র</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ২. ডিজিটাল স্বাক্ষর ও সিল ==================== */}
      {subTab === "signatures" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <div className="border-b pb-2 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="size-4 text-cyan-700" />
                  <span>ডিজিটাল প্রেস কার্ড ও সনদপত্রের স্বাক্ষর নিয়ন্ত্রণ</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  এখানে সভাপতি ও সাধারণ সম্পাদকের স্বচ্ছ ব্যাকগ্রাউন্ডের (Transparent PNG) স্বাক্ষর যুক্ত করুন। কার্ড ও সনদে স্বয়ংক্রিয়ভাবে এই স্বাক্ষর বসে যাবে।
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span>১. সভাপতির স্বাক্ষর (President&apos;s Signature):</span>
              </span>

              <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
                {presSigPreview ? (
                  <div className="h-14 w-36 rounded-lg bg-slate-900 border border-slate-700 p-1 flex items-center justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={presSigPreview}
                      alt="President Signature"
                      className="max-h-full max-w-full object-contain filter invert contrast-200"
                    />
                  </div>
                ) : (
                  <div className="h-14 w-36 rounded-lg bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 font-bold shrink-0">
                    স্বাক্ষর যুক্ত নেই
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer transition">
                    <Upload className="size-3.5" />
                    <span>{presSigPreview ? "স্বাক্ষর পরিবর্তন করুন" : "স্বাক্ষর আপলোড (PNG)"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setPresSigFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {presSigFile && (
                    <p className="text-[11px] text-emerald-700 font-bold truncate">
                      ✓ নির্বাচিত: {presSigFile.name}
                    </p>
                  )}
                  {presSigPreview && !presSigFile && (
                    <button
                      type="button"
                      onClick={() =>
                        setCfg({
                          ...cfg,
                          signatures: { ...cfg.signatures, presidentSignatureUrl: "" },
                        })
                      }
                      className="block text-[11px] text-rose-600 hover:underline font-semibold"
                    >
                      স্বাক্ষর সরান
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    সভাপতির পূর্ণ নাম (বাংলা):
                  </label>
                  <input
                    className={inp}
                    placeholder="যেমন: মো. আলিফ হোসেন"
                    value={cfg.signatures?.presidentNameBn || ""}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        signatures: { ...cfg.signatures, presidentNameBn: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    President&apos;s Name (English):
                  </label>
                  <input
                    className={inp}
                    placeholder="e.g. Md. Alif Hossain"
                    value={cfg.signatures?.presidentNameEn || ""}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        signatures: { ...cfg.signatures, presidentNameEn: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span>২. সাধারণ সম্পাদকের স্বাক্ষর (General Secretary&apos;s Signature):</span>
              </span>

              <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
                {gsSigPreview ? (
                  <div className="h-14 w-36 rounded-lg bg-slate-900 border border-slate-700 p-1 flex items-center justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={gsSigPreview}
                      alt="General Secretary Signature"
                      className="max-h-full max-w-full object-contain filter invert contrast-200"
                    />
                  </div>
                ) : (
                  <div className="h-14 w-36 rounded-lg bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 font-bold shrink-0">
                    স্বাক্ষর যুক্ত নেই
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer transition">
                    <Upload className="size-3.5" />
                    <span>{gsSigPreview ? "স্বাক্ষর পরিবর্তন করুন" : "স্বাক্ষর আপলোড (PNG)"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setGsSigFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {gsSigFile && (
                    <p className="text-[11px] text-emerald-700 font-bold truncate">
                      ✓ নির্বাচিত: {gsSigFile.name}
                    </p>
                  )}
                  {gsSigPreview && !gsSigFile && (
                    <button
                      type="button"
                      onClick={() =>
                        setCfg({
                          ...cfg,
                          signatures: { ...cfg.signatures, gsSignatureUrl: "" },
                        })
                      }
                      className="block text-[11px] text-rose-600 hover:underline font-semibold"
                    >
                      স্বাক্ষর সরান
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    সাধারণ সম্পাদকের নাম (বাংলা):
                  </label>
                  <input
                    className={inp}
                    placeholder="সাধারণ সম্পাদকের নাম"
                    value={cfg.signatures?.gsNameBn || ""}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        signatures: { ...cfg.signatures, gsNameBn: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    General Secretary&apos;s Name (English):
                  </label>
                  <input
                    className={inp}
                    placeholder="General Secretary's Name"
                    value={cfg.signatures?.gsNameEn || ""}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        signatures: { ...cfg.signatures, gsNameEn: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span>৩. অফিশিয়াল সিলমোহর (Official Seal / Rubber Stamp — ঐচ্ছিক):</span>
              </span>

              <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
                {sealPreview ? (
                  <div className="size-16 rounded-full bg-slate-900 border border-slate-700 p-1 flex items-center justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sealPreview}
                      alt="Official Seal"
                      className="size-full object-contain filter drop-shadow"
                    />
                  </div>
                ) : (
                  <div className="size-16 rounded-full bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 font-bold shrink-0 text-center px-1">
                    সিল নেই
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer transition">
                    <Upload className="size-3.5" />
                    <span>{sealPreview ? "সিল পরিবর্তন করুন" : "সিল আপলোড (PNG)"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setSealFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {sealFile && (
                    <p className="text-[11px] text-emerald-700 font-bold truncate">
                      ✓ নির্বাচিত: {sealFile.name}
                    </p>
                  )}
                  {sealPreview && !sealFile && (
                    <button
                      type="button"
                      onClick={() =>
                        setCfg({
                          ...cfg,
                          signatures: { ...cfg.signatures, sealUrl: "" },
                        })
                      }
                      className="block text-[11px] text-rose-600 hover:underline font-semibold"
                    >
                      সিল সরান
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed bg-blue-50/70 border border-blue-200 rounded-xl p-3">
              💡 <b>টিপস:</b> সাদা কাগজে কলম দিয়ে স্পষ্ট করে সই করে মোবাইলে ছবি তুলুন। এরপর <b>remove.bg</b> বা অনুরূপ কোনো ফ্রি সাইট দিয়ে ব্যাকগ্রাউন্ড স্বচ্ছ (Transparent PNG) করে এখানে আপলোড করলে কার্ডের গাঢ় রঙের সাথে সই নিখুঁতভাবে ফুটে উঠবে।
            </p>
          </div>
        </div>
      )}

      {/* ==================== ৩. মেনুবার কন্ট্রোল ও ছবি/আইকন ==================== */}
      {subTab === "menu" && (
        <div className="space-y-4">
          {/* নতুন: মেনুবারের আইকন পরিবর্তন করে PNG/JPG ছবি যোগ */}
          <div className="bg-white rounded-2xl shadow-xs border border-cyan-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <ImageIcon className="size-4 text-cyan-700" />
                  <span>মেনুবারের আইকন ও ছবি পরিবর্তন (PNG / JPG)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  প্রধান মেনু ও সব সাব-মেনুর যেকোনো আইকনের বদলে আপনার পছন্দের PNG বা JPG ছবি আপলোড করুন ({customIconsCount}টিতে ছবি যুক্ত আছে)।
                </p>
              </div>
            </div>

            {/* সার্চ ও গ্রুপ ফিল্টার */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2 size-3.5 text-slate-400" />
                <input
                  className={`${smallInp} pl-8 pr-8`}
                  placeholder="মেনু খুঁজুন (যেমন: ই-পেপার, হোম, বিশ্ববিদ্যালয়, ক্যালেন্ডার)..."
                  value={iconSearch}
                  onChange={(e) => setIconSearch(e.target.value)}
                />
                {iconSearch && (
                  <button
                    type="button"
                    onClick={() => setIconSearch("")}
                    className="absolute right-2 top-1.5 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px] font-bold">
                {iconGroups.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setIconGroupFilter(grp)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg border cursor-pointer transition ${
                      iconGroupFilter === grp
                        ? "bg-cyan-700 border-cyan-700 text-white"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
            </div>

            {/* আইটেম তালিকা */}
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredIconEntries.map((entry) => {
                const iconData = cfg.menu.iconImages?.[entry.id]
                const hasImg = Boolean(iconData?.url)
                const hideBg = iconData ? iconData.hideBg !== false : true
                const isUploading = uploadingMenuIconId === entry.id

                return (
                  <div
                    key={entry.id}
                    className={`p-2.5 rounded-xl border text-xs space-y-2 ${
                      hasImg ? "border-cyan-300 bg-cyan-50/40" : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* প্রিভিউ বক্স */}
                      <div
                        className={`size-10 rounded-xl shrink-0 flex items-center justify-center overflow-hidden ${
                          hasImg && hideBg
                            ? "bg-transparent border border-dashed border-slate-300"
                            : "bg-white border border-slate-300"
                        }`}
                      >
                        {hasImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={iconData!.url}
                            alt=""
                            className={`size-full rounded-xl ${
                              hideBg ? "object-contain" : "object-cover"
                            }`}
                          />
                        ) : (
                          <ImageIcon className="size-4 text-slate-400" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 truncate">{entry.label}</p>
                        <p className="text-[10px] text-slate-500">
                          {entry.group} • ID: {entry.id}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="inline-flex items-center gap-1 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shadow-xs">
                          <Upload className="size-3" />
                          <span>
                            {isUploading
                              ? "আপলোড..."
                              : hasImg
                                ? "বদলান"
                                : "PNG/JPG"}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/*"
                            disabled={isUploading}
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0] || null
                              e.target.value = ""
                              void handleMenuIconUpload(entry.id, entry.label, f)
                            }}
                          />
                        </label>

                        {hasImg && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveMenuIcon(entry.id, entry.label)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2 py-1.5 text-[11px] font-bold cursor-pointer"
                            title="ডিফল্ট আইকনে ফিরুন"
                          >
                            <Trash2 className="size-3" />
                            <span>রিসেট</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* ছবির ডিরেক্ট লিংক ও স্বচ্ছ ব্যাকগ্রাউন্ড টগল */}
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className={`${smallInp} flex-1 min-w-[180px]`}
                        placeholder="অথবা ছবির সরাসরি লিংক দিন (https://.../icon.png)"
                        value={iconData?.url || ""}
                        onChange={(e) => {
                          const val = e.target.value
                          const nextIcons = { ...(cfg.menu.iconImages || {}) }
                          if (!val.trim()) {
                            delete nextIcons[entry.id]
                          } else {
                            nextIcons[entry.id] = {
                              url: val,
                              hideBg: iconData?.hideBg !== undefined ? iconData.hideBg : true,
                            }
                          }
                          setCfg({ ...cfg, menu: { ...cfg.menu, iconImages: nextIcons } })
                        }}
                      />

                      {hasImg && (
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer shrink-0 bg-white border border-slate-200 rounded-lg px-2 py-1">
                          <input
                            type="checkbox"
                            checked={hideBg}
                            onChange={(e) => {
                              const nextCfg: SiteSettings = {
                                ...cfg,
                                menu: {
                                  ...cfg.menu,
                                  iconImages: {
                                    ...(cfg.menu.iconImages || {}),
                                    [entry.id]: {
                                      url: iconData!.url,
                                      hideBg: e.target.checked,
                                    },
                                  },
                                },
                              }
                              setCfg(nextCfg)
                            }}
                            className="size-3.5 accent-cyan-700"
                          />
                          <span>স্বচ্ছ ব্যাকগ্রাউন্ড (বক্স ছাড়া)</span>
                        </label>
                      )}
                    </div>
                  </div>
                )
              })}

              {filteredIconEntries.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">
                  খোঁজার সাথে মিলছে এমন কোনো মেনু আইটেম পাওয়া যায়নি।
                </p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              মেনুবারের স্থায়ী আইটেমসমূহ (সংবাদের ক্যাটাগরি বাদে)
            </h3>
            <div className="space-y-2">
              {cfg.menu.items.map((it, idx) => (
                <div
                  key={it.id}
                  className="p-2.5 rounded-xl border bg-slate-50 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">{it.defaultLabel}</span>
                    <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={it.visible}
                        onChange={(e) => {
                          const next = [...cfg.menu.items]
                          next[idx] = { ...next[idx], visible: e.target.checked }
                          setCfg({ ...cfg, menu: { ...cfg.menu, items: next } })
                        }}
                        className="size-4 accent-cyan-700"
                      />
                      <span>{it.visible ? "দৃশ্যমান" : "লুকানো"}</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className={smallInp}
                      placeholder="বাংলা নাম"
                      value={it.labelBn}
                      onChange={(e) => {
                        const next = [...cfg.menu.items]
                        next[idx] = { ...next[idx], labelBn: e.target.value }
                        setCfg({ ...cfg, menu: { ...cfg.menu, items: next } })
                      }}
                    />
                    <input
                      className={smallInp}
                      placeholder="English Name"
                      value={it.labelEn}
                      onChange={(e) => {
                        const next = [...cfg.menu.items]
                        next[idx] = { ...next[idx], labelEn: e.target.value }
                        setCfg({ ...cfg, menu: { ...cfg.menu, items: next } })
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-sm text-slate-900">
                নতুন কাস্টম মেনু লিংক ({cfg.menu.customLinks.length}টি)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCfg({
                    ...cfg,
                    menu: {
                      ...cfg.menu,
                      customLinks: [
                        ...cfg.menu.customLinks,
                        {
                          id: `cm-${Date.now()}`,
                          labelBn: "",
                          labelEn: "",
                          href: "",
                          external: false,
                          placement: "root",
                          visible: true,
                        },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-cyan-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <Plus className="size-3.5" /> লিংক যোগ
              </button>
            </div>

            {cfg.menu.customLinks.map((cl, idx) => (
              <div key={cl.id} className="p-3 rounded-xl border bg-slate-50 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cl.visible}
                      onChange={(e) => {
                        const next = [...cfg.menu.customLinks]
                        next[idx] = { ...next[idx], visible: e.target.checked }
                        setCfg({ ...cfg, menu: { ...cfg.menu, customLinks: next } })
                      }}
                      className="size-4 accent-cyan-700"
                    />
                    <span>চালু রাখুন</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCfg({
                        ...cfg,
                        menu: {
                          ...cfg.menu,
                          customLinks: cfg.menu.customLinks.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="text-rose-600 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" /> মুছুন
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    className={smallInp}
                    placeholder="মেনু নাম (বাংলা) *"
                    value={cl.labelBn}
                    onChange={(e) => {
                      const next = [...cfg.menu.customLinks]
                      next[idx] = { ...next[idx], labelBn: e.target.value }
                      setCfg({ ...cfg, menu: { ...cfg.menu, customLinks: next } })
                    }}
                  />
                  <input
                    className={smallInp}
                    placeholder="Menu Name (English)"
                    value={cl.labelEn}
                    onChange={(e) => {
                      const next = [...cfg.menu.customLinks]
                      next[idx] = { ...next[idx], labelEn: e.target.value }
                      setCfg({ ...cfg, menu: { ...cfg.menu, customLinks: next } })
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    className={smallInp}
                    placeholder="লিংক (/notices বা https://...)"
                    value={cl.href}
                    onChange={(e) => {
                      const next = [...cfg.menu.customLinks]
                      next[idx] = {
                        ...next[idx],
                        href: e.target.value,
                        external: /^https?:\/\//i.test(e.target.value.trim()),
                      }
                      setCfg({ ...cfg, menu: { ...cfg.menu, customLinks: next } })
                    }}
                  />
                  <select
                    className={smallInp}
                    value={cl.placement}
                    onChange={(e) => {
                      const next = [...cfg.menu.customLinks]
                      next[idx] = { ...next[idx], placement: e.target.value as any }
                      setCfg({ ...cfg, menu: { ...cfg.menu, customLinks: next } })
                    }}
                  >
                    <option value="root">মূল মেনুতে দেখাবে</option>
                    <option value="university">বিশ্ববিদ্যালয়-এর ভেতরে</option>
                    <option value="news-media">সংবাদ ও মিডিয়া-র ভেতরে</option>
                    <option value="community-clubs">কমিউনিটি ও ক্লাব-এর ভেতরে</option>
                    <option value="council-about">পরিষদ ও পরিচিতি-র ভেতরে</option>
                  </select>
                </div>
              </div>
            ))}

            {cfg.menu.customLinks.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-3">
                কোনো কাস্টম মেনু লিংক যোগ করা হয়নি।
              </p>
            )}
          </div>
        </div>
      )}

      {/* ==================== ৪. হোমপেজ সেকশন ==================== */}
      {subTab === "sections" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-2">
            <label className="text-xs font-bold text-slate-700 block">
              হোমপেজের ডিজিটাল নোটিশ বোর্ডে সর্বোচ্চ কয়টি নোটিশ দেখাবে:
            </label>
            <input
              type="number"
              min={1}
              max={30}
              className={inp}
              value={cfg.homeSections.homeNoticesLimit}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  homeSections: {
                    ...cfg.homeSections,
                    homeNoticesLimit: Math.max(1, Math.min(30, Number(e.target.value) || 5)),
                  },
                })
              }
            />
          </div>

          <div className="space-y-3">
            {cfg.homeSections.sections.map((sec, idx) => (
              <div
                key={sec.key}
                className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 border-b pb-2">
                  <span className="font-bold text-sm text-slate-900">{sec.name}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0 || sec.key === "hero" || cfg.homeSections.sections[idx - 1]?.key === "hero" || sec.key === "leadership"}
                      onClick={() => moveSection(idx, -1)}
                      className="p-1.5 rounded-lg border bg-slate-50 disabled:opacity-30 cursor-pointer"
                      title="উপরে নিন"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cfg.homeSections.sections.length - 1 || sec.key === "leadership" || cfg.homeSections.sections[idx + 1]?.key === "leadership" || sec.key === "hero"}
                      onClick={() => moveSection(idx, 1)}
                      className="p-1.5 rounded-lg border bg-slate-50 disabled:opacity-30 cursor-pointer"
                      title="নিচে নিন"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>
                    <label className="ml-1 flex items-center gap-1 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sec.visible}
                        onChange={(e) => {
                          const next = [...cfg.homeSections.sections]
                          next[idx] = { ...next[idx], visible: e.target.checked }
                          setCfg({ ...cfg, homeSections: { ...cfg.homeSections, sections: next } })
                        }}
                        className="size-4 accent-cyan-700"
                      />
                      <span>{sec.visible ? "চালু" : "বন্ধ"}</span>
                    </label>
                  </div>
                </div>

                {sec.key !== "hero" && (
                  <div className="space-y-2">
                    <input
                      className={smallInp}
                      placeholder="উপরের ছোট ট্যাগ / Eyebrow (ঐচ্ছিক)"
                      value={sec.eyebrow}
                      onChange={(e) => {
                        const next = [...cfg.homeSections.sections]
                        next[idx] = { ...next[idx], eyebrow: e.target.value }
                        setCfg({ ...cfg, homeSections: { ...cfg.homeSections, sections: next } })
                      }}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        className={smallInp}
                        placeholder="শিরোনাম (বাংলা)"
                        value={sec.titleBn}
                        onChange={(e) => {
                          const next = [...cfg.homeSections.sections]
                          next[idx] = { ...next[idx], titleBn: e.target.value }
                          setCfg({ ...cfg, homeSections: { ...cfg.homeSections, sections: next } })
                        }}
                      />
                      <input
                        className={smallInp}
                        placeholder="Title (English)"
                        value={sec.titleEn}
                        onChange={(e) => {
                          const next = [...cfg.homeSections.sections]
                          next[idx] = { ...next[idx], titleEn: e.target.value }
                          setCfg({ ...cfg, homeSections: { ...cfg.homeSections, sections: next } })
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        className={smallInp}
                        placeholder="উপশিরোনাম (বাংলা)"
                        value={sec.subtitleBn}
                        onChange={(e) => {
                          const next = [...cfg.homeSections.sections]
                          next[idx] = { ...next[idx], subtitleBn: e.target.value }
                          setCfg({ ...cfg, homeSections: { ...cfg.homeSections, sections: next } })
                        }}
                      />
                      <input
                        className={smallInp}
                        placeholder="Subtitle (English)"
                        value={sec.subtitleEn}
                        onChange={(e) => {
                          const next = [...cfg.homeSections.sections]
                          next[idx] = { ...next[idx], subtitleEn: e.target.value }
                          setCfg({ ...cfg, homeSections: { ...cfg.homeSections, sections: next } })
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== ৫. পরিসংখ্যান (Stats) ==================== */}
      {subTab === "stats" && (
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.stats.showStats}
                onChange={(e) =>
                  setCfg({ ...cfg, stats: { ...cfg.stats, showStats: e.target.checked } })
                }
                className="size-4 accent-cyan-700"
              />
              <span>হোমপেজে পরিসংখ্যান কার্ডগুলো দেখান</span>
            </label>

            <button
              type="button"
              onClick={() =>
                setCfg({
                  ...cfg,
                  stats: {
                    ...cfg.stats,
                    items: [
                      ...cfg.stats.items,
                      { id: `stat-${Date.now()}`, value: "10+", labelEn: "New Stat", labelBn: "নতুন তথ্য", icon: "star" },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 rounded-xl bg-cyan-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Plus className="size-3.5" /> কার্ড যোগ
            </button>
          </div>

          <div className="space-y-2.5">
            {cfg.stats.items.map((st, idx) => (
              <div key={st.id} className="p-3 rounded-xl border bg-slate-50 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">কার্ড #{idx + 1}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStat(idx, -1)}
                      className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="size-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cfg.stats.items.length - 1}
                      onClick={() => moveStat(idx, 1)}
                      className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCfg({
                          ...cfg,
                          stats: {
                            ...cfg.stats,
                            items: cfg.stats.items.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="text-rose-600 font-bold ml-1 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={smallInp}
                    placeholder="মান (যেমন: 2026 বা 25+)"
                    value={st.value}
                    onChange={(e) => {
                      const next = [...cfg.stats.items]
                      next[idx] = { ...next[idx], value: e.target.value }
                      setCfg({ ...cfg, stats: { ...cfg.stats, items: next } })
                    }}
                  />
                  <select
                    className={smallInp}
                    value={st.icon}
                    onChange={(e) => {
                      const next = [...cfg.stats.items]
                      next[idx] = { ...next[idx], icon: e.target.value as StatIconKey }
                      setCfg({ ...cfg, stats: { ...cfg.stats, items: next } })
                    }}
                  >
                    <option value="calendar">📅 ক্যালেন্ডার</option>
                    <option value="users">👥 সদস্য</option>
                    <option value="globe">🌐 বিশ্ব/কভারেজ</option>
                    <option value="newspaper">📰 সংবাদ</option>
                    <option value="award">🏆 পুরস্কার</option>
                    <option value="star">⭐ তারা</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={smallInp}
                    placeholder="বাংলা লেবেল"
                    value={st.labelBn}
                    onChange={(e) => {
                      const next = [...cfg.stats.items]
                      next[idx] = { ...next[idx], labelBn: e.target.value }
                      setCfg({ ...cfg, stats: { ...cfg.stats, items: next } })
                    }}
                  />
                  <input
                    className={smallInp}
                    placeholder="English Label"
                    value={st.labelEn}
                    onChange={(e) => {
                      const next = [...cfg.stats.items]
                      next[idx] = { ...next[idx], labelEn: e.target.value }
                      setCfg({ ...cfg, stats: { ...cfg.stats, items: next } })
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== ৬. ফুটার ও যোগাযোগ ==================== */}
      {subTab === "footer" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              ১. পরিচিতি, ঠিকানা, যোগাযোগ ও কপিরাইট
            </h3>
            <textarea
              className={inp}
              rows={2}
              placeholder="ফুটার পরিচিতি (বাংলা)"
              value={cfg.footer.descriptionBn}
              onChange={(e) =>
                setCfg({ ...cfg, footer: { ...cfg.footer, descriptionBn: e.target.value } })
              }
            />
            <textarea
              className={inp}
              rows={2}
              placeholder="Footer Description (English)"
              value={cfg.footer.descriptionEn}
              onChange={(e) =>
                setCfg({ ...cfg, footer: { ...cfg.footer, descriptionEn: e.target.value } })
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className={inp}
                placeholder="অফিসের ঠিকানা (বাংলা)"
                value={cfg.footer.addressBn}
                onChange={(e) =>
                  setCfg({ ...cfg, footer: { ...cfg.footer, addressBn: e.target.value } })
                }
              />
              <input
                className={inp}
                placeholder="Office Address (English)"
                value={cfg.footer.addressEn}
                onChange={(e) =>
                  setCfg({ ...cfg, footer: { ...cfg.footer, addressEn: e.target.value } })
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className={inp}
                placeholder="ফোন নম্বর"
                value={cfg.footer.phone}
                onChange={(e) =>
                  setCfg({ ...cfg, footer: { ...cfg.footer, phone: e.target.value } })
                }
              />
              <input
                className={inp}
                placeholder="ইমেইল"
                value={cfg.footer.email}
                onChange={(e) =>
                  setCfg({ ...cfg, footer: { ...cfg.footer, email: e.target.value } })
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className={inp}
                placeholder="কপিরাইট লেখা (বাংলা)"
                value={cfg.footer.copyrightBn}
                onChange={(e) =>
                  setCfg({ ...cfg, footer: { ...cfg.footer, copyrightBn: e.target.value } })
                }
              />
              <input
                className={inp}
                placeholder="Copyright Text (English)"
                value={cfg.footer.copyrightEn}
                onChange={(e) =>
                  setCfg({ ...cfg, footer: { ...cfg.footer, copyrightEn: e.target.value } })
                }
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              ২. সোশ্যাল মিডিয়া লিংকসমূহ (টপ-বার ও ফুটার)
            </h3>
            {cfg.footer.socialLinks.map((sl, idx) => (
              <div key={sl.slug} className="p-2.5 rounded-xl border bg-slate-50 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{sl.name}</span>
                  <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sl.visible}
                      onChange={(e) => {
                        const next = [...cfg.footer.socialLinks]
                        next[idx] = { ...next[idx], visible: e.target.checked }
                        setCfg({ ...cfg, footer: { ...cfg.footer, socialLinks: next } })
                      }}
                      className="size-4 accent-cyan-700"
                    />
                    <span>{sl.visible ? "দেখান" : "লুকান"}</span>
                  </label>
                </div>
                <input
                  className={smallInp}
                  placeholder="https://..."
                  value={sl.href}
                  onChange={(e) => {
                    const next = [...cfg.footer.socialLinks]
                    next[idx] = { ...next[idx], href: e.target.value }
                    setCfg({ ...cfg, footer: { ...cfg.footer, socialLinks: next } })
                  }}
                />
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-sm text-slate-900">
                ৩. ফুটার দ্রুত লিংক ({cfg.footer.quickLinks.length}টি)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCfg({
                    ...cfg,
                    footer: {
                      ...cfg.footer,
                      quickLinks: [
                        ...cfg.footer.quickLinks,
                        { id: `ql-${Date.now()}`, labelBn: "", labelEn: "", href: "/", visible: true },
                      ],
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-cyan-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <Plus className="size-3.5" /> লিংক যোগ
              </button>
            </div>

            {cfg.footer.quickLinks.map((ql, idx) => (
              <div key={ql.id} className="p-2.5 rounded-xl border bg-slate-50 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ql.visible}
                      onChange={(e) => {
                        const next = [...cfg.footer.quickLinks]
                        next[idx] = { ...next[idx], visible: e.target.checked }
                        setCfg({ ...cfg, footer: { ...cfg.footer, quickLinks: next } })
                      }}
                      className="size-4 accent-cyan-700"
                    />
                    <span>দৃশ্যমান</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveQuickLink(idx, -1)}
                      className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="size-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cfg.footer.quickLinks.length - 1}
                      onClick={() => moveQuickLink(idx, 1)}
                      className="p-1 rounded border bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCfg({
                          ...cfg,
                          footer: {
                            ...cfg.footer,
                            quickLinks: cfg.footer.quickLinks.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="text-rose-600 ml-1 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    className={smallInp}
                    placeholder="বাংলা নাম"
                    value={ql.labelBn}
                    onChange={(e) => {
                      const next = [...cfg.footer.quickLinks]
                      next[idx] = { ...next[idx], labelBn: e.target.value }
                      setCfg({ ...cfg, footer: { ...cfg.footer, quickLinks: next } })
                    }}
                  />
                  <input
                    className={smallInp}
                    placeholder="English Label"
                    value={ql.labelEn}
                    onChange={(e) => {
                      const next = [...cfg.footer.quickLinks]
                      next[idx] = { ...next[idx], labelEn: e.target.value }
                      setCfg({ ...cfg, footer: { ...cfg.footer, quickLinks: next } })
                    }}
                  />
                  <input
                    className={smallInp}
                    placeholder="লিংক (#about বা /notices)"
                    value={ql.href}
                    onChange={(e) => {
                      const next = [...cfg.footer.quickLinks]
                      next[idx] = { ...next[idx], href: e.target.value }
                      setCfg({ ...cfg, footer: { ...cfg.footer, quickLinks: next } })
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== ৭. সাব-পেজ ও অন্যান্য ==================== */}
      {subTab === "pages" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              ১. ছবি, পোস্ট ও গ্লোবাল ফিচার সেটিংস
            </h3>

            <div className="p-4 rounded-2xl border border-cyan-200 bg-cyan-50/50 space-y-3">
              <div className="flex items-center justify-between border-b border-cyan-200/60 pb-2">
                <span className="text-xs font-bold text-cyan-950 flex items-center gap-1.5">
                  <FileText className="size-4 text-cyan-700" />
                  <span>অফিসিয়াল গঠনতন্ত্রের PDF ফাইল বা ডাউনলোড লিংক:</span>
                </span>
                {cfg.behaviorAndPages.constitutionPdfUrl && (
                  <a
                    href={cfg.behaviorAndPages.constitutionPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-cyan-700 hover:underline inline-flex items-center gap-0.5"
                  >
                    বর্তমান PDF দেখুন →
                  </a>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-[11px] text-slate-600 block">
                  মোবাইল বা ডিভাইস থেকে সরাসরি PDF আপলোড করুন (সর্বোচ্চ ২০ MB):
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer transition shadow-xs">
                    <Upload className="size-3.5" />
                    <span>PDF ফাইল বাছাই করুন</span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) => setConstitutionFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {constitutionFile && (
                    <span className="text-xs font-bold text-emerald-700 bg-white px-2.5 py-1 rounded-lg border border-emerald-300">
                      ✓ নির্বাচিত: {constitutionFile.name}
                    </span>
                  )}
                  {cfg.behaviorAndPages.constitutionPdfUrl && !constitutionFile && (
                    <span className="text-xs font-semibold text-slate-600 truncate max-w-xs">
                      লিংক সংযুক্ত আছে
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-[11px] text-slate-600 block mb-1">
                    অথবা গুগল ড্রাইভ / অন্য কোনো সরাসরি PDF লিংক পেস্ট করুন:
                  </label>
                  <input
                    className={inp}
                    placeholder="https://drive.google.com/... বা https://...pdf"
                    value={cfg.behaviorAndPages.constitutionPdfUrl || ""}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          constitutionPdfUrl: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                ছবিতে ক্লিক করলে ভিউ মোড (সবার জন্য ডিফল্ট):
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: { ...cfg.behaviorAndPages, photoClickMode: "lightbox" },
                    })
                  }
                  className={`p-2.5 rounded-xl border font-bold cursor-pointer ${
                    cfg.behaviorAndPages.photoClickMode === "lightbox"
                      ? "bg-cyan-700 text-white border-cyan-700"
                      : "bg-slate-50 text-slate-700"
                  }`}
                >
                  স্লাইড লাইটবক্স
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: { ...cfg.behaviorAndPages, photoClickMode: "album" },
                    })
                  }
                  className={`p-2.5 rounded-xl border font-bold cursor-pointer ${
                    cfg.behaviorAndPages.photoClickMode === "album"
                      ? "bg-cyan-700 text-white border-cyan-700"
                      : "bg-slate-50 text-slate-700"
                  }`}
                >
                  ভার্টিকাল অ্যালবাম
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                পোস্টে লেখকের নাম ফাঁকা থাকলে ডিফল্ট নাম:
              </label>
              <input
                className={inp}
                value={cfg.behaviorAndPages.defaultAuthorName}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    behaviorAndPages: {
                      ...cfg.behaviorAndPages,
                      defaultAuthorName: e.target.value,
                    },
                  })
                }
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
              {[
                { k: "showReactions", l: "রিয়েক্ট বাটন" },
                { k: "showComments", l: "মন্তব্য বাটন" },
                { k: "showShare", l: "শেয়ার বাটন" },
              ].map((sw) => (
                <label
                  key={sw.k}
                  className="flex items-center gap-1.5 p-2 rounded-xl border bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean((cfg.behaviorAndPages as any)[sw.k])}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          [sw.k]: e.target.checked,
                        },
                      })
                    }
                    className="size-4 accent-cyan-700"
                  />
                  <span>{sw.l}</span>
                </label>
              ))}
            </div>

            <div className="p-3 rounded-xl border bg-amber-50/70 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.behaviorAndPages.announcementEnabled}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        announcementEnabled: e.target.checked,
                      },
                    })
                  }
                  className="size-4 accent-amber-700"
                />
                <span>📢 সাইট-ব্যাপী জরুরি ঘোষণা ব্যানার চালু করুন</span>
              </label>
              {cfg.behaviorAndPages.announcementEnabled && (
                <div className="space-y-2">
                  <input
                    className={smallInp}
                    placeholder="ঘোষণার লেখা..."
                    value={cfg.behaviorAndPages.announcementText}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          announcementText: e.target.value,
                        },
                      })
                    }
                  />
                  <input
                    className={smallInp}
                    placeholder="বিস্তারিত লিংক (ঐচ্ছিক)"
                    value={cfg.behaviorAndPages.announcementLink}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          announcementLink: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 border-b pb-2">
              ২. অন্যান্য পেজগুলোর হেডার ব্যানার ও শিরোনাম
            </h3>

            {(
              [
                { k: "editorial", l: "সম্পাদকীয় ও মতামত (/editorial)" },
                { k: "administration", l: "প্রশাসন ও দপ্তর (/administration)" },
                { k: "notices", l: "ডিজিটাল নোটিশ (/notices)" },
                { k: "studentCorner", l: "স্টুডেন্ট কর্নার (/student-corner)" },
                { k: "associations", l: "অন্যান্য সাংবাদিক সমিতি (/associations)" },
                { k: "socialSites", l: "সোশ্যাল সাইট ও গ্রুপ (/social-sites)" },
                { k: "council", l: "ডিরেক্টর প্যানেল (/council)" },
              ] as const
            ).map((pg) => {
              const cur = cfg.behaviorAndPages.subPages[pg.k]
              return (
                <div key={pg.k} className="p-3 rounded-xl border bg-slate-50 space-y-2 text-xs">
                  <p className="font-bold text-slate-800">{pg.l}</p>
                  <input
                    className={smallInp}
                    placeholder="ছোট ট্যাগ / Eyebrow"
                    value={cur.eyebrow}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          subPages: {
                            ...cfg.behaviorAndPages.subPages,
                            [pg.k]: { ...cur, eyebrow: e.target.value },
                          },
                        },
                      })
                    }
                  />
                  <input
                    className={smallInp}
                    placeholder="মূল শিরোনাম"
                    value={cur.title}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          subPages: {
                            ...cfg.behaviorAndPages.subPages,
                            [pg.k]: { ...cur, title: e.target.value },
                          },
                        },
                      })
                    }
                  />
                  <textarea
                    rows={2}
                    className={smallInp}
                    placeholder="বর্ণনা / সাবটাইটেল"
                    value={cur.subtitle}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          subPages: {
                            ...cfg.behaviorAndPages.subPages,
                            [pg.k]: { ...cur, subtitle: e.target.value },
                          },
                        },
                      })
                    }
                  />
                </div>
              )
            })}
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2 border-b pb-2">
              <Info className="size-4 text-amber-600" />
              <h3 className="font-bold text-sm text-slate-900">
                ৩. আমাদের সম্পর্কে (/about) পৃষ্ঠা কন্টেন্ট সম্পাদনা
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              ফাঁকা রাখলে ওয়েবসাইটের ডিফল্ট কন্টেন্ট প্রদর্শিত হবে। কোনো কিছু পরিবর্তন করতে চাইলে এখানে লিখুন।
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  প্রতিষ্ঠার পটভূমি ও ইতিহাস (বাংলা):
                </label>
                <textarea
                  rows={4}
                  className={inp}
                  placeholder="মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের মুক্তচিন্তা..."
                  value={cfg.behaviorAndPages.aboutPage?.historyBn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        aboutPage: {
                          ...cfg.behaviorAndPages.aboutPage,
                          historyBn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  History & Background (English - ঐচ্ছিক):
                </label>
                <textarea
                  rows={3}
                  className={inp}
                  placeholder="History of MBSTU Reporters' Unity..."
                  value={cfg.behaviorAndPages.aboutPage?.historyEn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        aboutPage: {
                          ...cfg.behaviorAndPages.aboutPage,
                          historyEn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    আমাদের ভিশন (Vision - বাংলা):
                  </label>
                  <textarea
                    rows={3}
                    className={inp}
                    placeholder="একটি নির্ভীক, নৈতিক ও দায়িত্বশীল সাংবাদিক সমাজ গড়ে তোলা..."
                    value={cfg.behaviorAndPages.aboutPage?.visionBn || ""}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          aboutPage: {
                            ...cfg.behaviorAndPages.aboutPage,
                            visionBn: e.target.value,
                          },
                        },
                      })
                    }
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    আমাদের মিশন (Mission - বাংলা):
                  </label>
                  <textarea
                    rows={3}
                    className={inp}
                    placeholder="ক্যাম্পাস সংবাদ সংগ্রহ ও প্রকাশের ক্ষেত্রে শতভাগ নিরপেক্ষতা ও সত্যতা বজায় রাখা..."
                    value={cfg.behaviorAndPages.aboutPage?.missionBn || ""}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        behaviorAndPages: {
                          ...cfg.behaviorAndPages,
                          aboutPage: {
                            ...cfg.behaviorAndPages.aboutPage,
                            missionBn: e.target.value,
                          },
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2 border-b pb-2">
              <Scale className="size-4 text-blue-600" />
              <h3 className="font-bold text-sm text-slate-900">
                ৪. গঠনতন্ত্র ও আচরণবিধি (/constitution) পৃষ্ঠা বার্তা ও নিয়মাবলী
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              মূল ধারাগুলোর পাশাপাশি বিশেষ সাংগঠনিক ঘোষণা বা সংশোধিত ধারা যোগ করতে পারবেন। (PDF ডাউনলোডের লিংক উপরের ১নং বক্সে রয়েছে)।
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  প্রস্তাবনা ও মূল ভূমিকা বক্তব্য (বাংলা):
                </label>
                <textarea
                  rows={2}
                  className={inp}
                  placeholder="মাভাবিপ্রবি রিপোর্টার্স ইউনিটি পরিচালনাকারী সংবিধিবদ্ধ নীতিমালা..."
                  value={cfg.behaviorAndPages.constitutionPage?.preambleBn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        constitutionPage: {
                          ...cfg.behaviorAndPages.constitutionPage,
                          preambleBn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  অতিরিক্ত ধারা বা বিশেষ আচরণবিধি নির্দেশনা (বাংলা):
                </label>
                <textarea
                  rows={3}
                  className={inp}
                  placeholder="যদি নতুন কোনো সংশোধিত নিয়ম বা বিশেষ বিজ্ঞপ্তি যুক্ত করতে চান..."
                  value={cfg.behaviorAndPages.constitutionPage?.extraRulesBn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        constitutionPage: {
                          ...cfg.behaviorAndPages.constitutionPage,
                          extraRulesBn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-2 border-b pb-2">
              <ShieldCheck className="size-4 text-emerald-600" />
              <h3 className="font-bold text-sm text-slate-900">
                ৫. নীতি, স্বচ্ছতা ও নিরাপত্তা (/policies) পৃষ্ঠা সম্পাদনা
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              ফাঁকা রাখলে ওয়েবসাইটের স্ট্যান্ডার্ড নীতি প্রদর্শিত হবে। কাস্টম নীতি যুক্ত করতে নিচে লিখুন।
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  ১. সংশোধনী ও ভুল স্বীকার নীতি (বাংলা):
                </label>
                <textarea
                  rows={2}
                  className={inp}
                  placeholder="প্রকাশিত প্রতিবেদনে ভুলের নির্ভরযোগ্য তথ্য পেলে আমরা তা যাচাই করে..."
                  value={cfg.behaviorAndPages.policiesPage?.correctionsBn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        policiesPage: {
                          ...cfg.behaviorAndPages.policiesPage,
                          correctionsBn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  ২. কপিরাইট ও মিডিয়া ব্যবহার নীতি (বাংলা):
                </label>
                <textarea
                  rows={2}
                  className={inp}
                  placeholder="ওয়েবসাইটের প্রতিটি লেখা, ছবি বা ভিডিওর স্বত্ব..."
                  value={cfg.behaviorAndPages.policiesPage?.copyrightBn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        policiesPage: {
                          ...cfg.behaviorAndPages.policiesPage,
                          copyrightBn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  ৩. বিশ্ববিদ্যালয় কর্তৃপক্ষের স্বীকৃতি ও অনুমোদন বার্তা (বাংলা):
                </label>
                <textarea
                  rows={2}
                  className={inp}
                  placeholder="বিশ্ববিদ্যালয় কর্তৃপক্ষের স্বীকৃতি সংক্রান্ত বর্তমান স্ট্যাটাস..."
                  value={cfg.behaviorAndPages.policiesPage?.recognitionBn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        policiesPage: {
                          ...cfg.behaviorAndPages.policiesPage,
                          recognitionBn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  ৪. সাংবাদিকদের নিরাপত্তা ও আইনি সুরক্ষা নীতি (বাংলা):
                </label>
                <textarea
                  rows={2}
                  className={inp}
                  placeholder="ক্যাম্পাস সাংবাদিকদের পেশাগত নিরাপত্তা ও সুরক্ষা নীতি..."
                  value={cfg.behaviorAndPages.policiesPage?.safetyBn || ""}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      behaviorAndPages: {
                        ...cfg.behaviorAndPages,
                        policiesPage: {
                          ...cfg.behaviorAndPages.policiesPage,
                          safetyBn: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ৮. জরুরি সেবা (Emergency Services) ==================== */}
      {subTab === "emergency" && <EmergencyManager token={token} />}

      {subTab !== "emergency" && (
        <div className="sticky bottom-3 z-20 bg-white/95 backdrop-blur p-3 rounded-2xl border border-slate-200 shadow-xl">
          <button type="button" onClick={handleSaveAll} disabled={busy} className={saveBtn}>
            <Save className="size-4" />
            <span>{busy ? "সংরক্ষণ হচ্ছে..." : "সব সাইট সেটিংস সেভ করুন"}</span>
          </button>
        </div>
      )}
    </div>
  )
}
