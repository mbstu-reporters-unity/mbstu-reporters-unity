"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  FileCheck2,
  Pin,
  Pencil,
  Trash2,
  Download,
  Upload,
  Link2,
  Sparkles,
  ExternalLink,
  X,
  Eye,
  Lock,
  Palette,
  LayoutGrid,
  Type,
  Plus,
  RotateCcw,
  Save,
  PenTool,
} from "lucide-react"
import { SB_URL, SB_KEY, uploadImage } from "@/lib/sb"
import { getSiteSettings, DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/site-settings"
import {
  OFFICIAL_POST_PRESETS,
  OFFICIAL_DESIGNS,
  OFFICIAL_LAYOUTS,
  OFFICIAL_FONTS,
  getOfficialPresets,
  saveOfficialPresets,
  getOfficialPreset,
  todayBanglaDate,
  generateDefaultRefNumber,
  getOfficialPosts,
  createOfficialPost,
  updateOfficialPost,
  toggleOfficialPostPin,
  deleteOfficialPost,
  type OfficialPostItem,
  type OfficialPostType,
  type OfficialDesignId,
  type OfficialLayoutId,
  type OfficialPreset,
  type SignatoryMode,
} from "@/lib/official-posts"
import {
  OfficialPostCard,
  generateOfficialPostA4Jpeg,
  type OfficialCardDraft,
} from "@/components/portal/official-post-card"

const inp =
  "w-full border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 transition"

const SAVED_SIGNATURES_KEY = "official_saved_signatures_v1"

interface SavedOfficialSignature {
  id: string
  role: "president" | "gs" | "custom"
  name: string
  title: string
  signatureUrl: string
  created_at: string
}

async function getSavedOfficialSignatures(): Promise<SavedOfficialSignature[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${SAVED_SIGNATURES_KEY}`,
      { headers: { apikey: SB_KEY }, cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: Array<{ value?: string }> = await res.json()
    if (!rows?.[0]?.value) return []
    const parsed = JSON.parse(rows[0].value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function saveOfficialSignaturesList(
  token: string,
  list: SavedOfficialSignature[]
): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/app_config`, {
    method: "POST",
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      key: SAVED_SIGNATURES_KEY,
      value: JSON.stringify(list),
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || "স্বাক্ষরের তালিকা সংরক্ষণ করা যায়নি")
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",")
  const mimeMatch = header.match(/data:(.*?);/)
  const mime = mimeMatch ? mimeMatch[1] : "image/png"
  const bin = atob(base64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i)
  }
  return new Blob([arr], { type: mime })
}

function HandSignaturePad({
  label,
  value,
  onChange,
}: {
  label: string
  value?: string | null
  onChange: (dataUrl: string | null) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const lastEmittedRef = useRef<string | null | undefined>(undefined)
  const [drawing, setDrawing] = useState(false)
  const [penColor, setPenColor] = useState<string>("#0b1e4d")
  const [penWidth, setPenWidth] = useState<number>(3)
  const [history, setHistory] = useState<ImageData[]>([])
  const [hasStroke, setHasStroke] = useState(false)

  const hasVisiblePixels = (imgData: ImageData): boolean => {
    const data = imgData.data
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0) return true
    }
    return false
  }

  useEffect(() => {
    const normalizedVal = value || null
    if (lastEmittedRef.current === normalizedVal) {
      return
    }
    lastEmittedRef.current = normalizedVal

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHistory([])
    setHasStroke(false)

    if (normalizedVal) {
      const img = new Image()
      if (/^https?:\/\//i.test(normalizedVal)) {
        img.crossOrigin = "anonymous"
      }
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        setHasStroke(true)
      }
      img.src = normalizedVal
    }
  }, [value])

  const saveCanvasState = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const current = ctx.getImageData(0, 0, canvas.width, canvas.height)
    setHistory((prev) => [...prev.slice(-19), current])
  }

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const clientX =
      "touches" in e
        ? (e.touches[0]?.clientX ?? e.changedTouches[0]?.clientX ?? 0)
        : e.clientX
    const clientY =
      "touches" in e
        ? (e.touches[0]?.clientY ?? e.changedTouches[0]?.clientY ?? 0)
        : e.clientY
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    }
  }

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (e.cancelable) e.preventDefault()

    saveCanvasState()
    const { x, y } = getCoordinates(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.01, y + 0.01)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = penColor
    ctx.lineWidth = penWidth
    ctx.stroke()
    setHasStroke(true)
    setDrawing(true)
  }

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (e.cancelable) e.preventDefault()

    const { x, y } = getCoordinates(e)
    ctx.lineTo(x, y)
    ctx.stroke()
    setHasStroke(true)
  }

  const endDraw = () => {
    if (!drawing) return
    setDrawing(false)
    const canvas = canvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL("image/png")
    lastEmittedRef.current = dataUrl
    onChange(dataUrl)
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (hasStroke) {
      saveCanvasState()
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasStroke(false)
    lastEmittedRef.current = null
    onChange(null)
  }

  const handleUndo = () => {
    const canvas = canvasRef.current
    if (!canvas || history.length === 0) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const newHistory = [...history]
    const prevState = newHistory.pop()
    setHistory(newHistory)

    if (prevState) {
      ctx.putImageData(prevState, 0, 0)
      if (hasVisiblePixels(prevState)) {
        setHasStroke(true)
        const dataUrl = canvas.toDataURL("image/png")
        lastEmittedRef.current = dataUrl
        onChange(dataUrl)
      } else {
        setHasStroke(false)
        lastEmittedRef.current = null
        onChange(null)
      }
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      setHasStroke(false)
      lastEmittedRef.current = null
      onChange(null)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-300 bg-white p-3 space-y-2 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <PenTool className="size-3.5 text-cyan-700" />
          <span>{label}</span>
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
          >
            <RotateCcw className="size-3" />
            <span>আগের রূপ (Undo)</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            <Trash2 className="size-3" />
            <span>মুছুন (Clear)</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
        <div className="flex items-center gap-2">
          <span>কালির রঙ:</span>
          {[
            { c: "#0b1e4d", title: "গাঢ় নীল (Royal Blue)" },
            { c: "#000000", title: "কালো (Black)" },
            { c: "#0b6e7d", title: "টিল গ্রিন (Teal)" },
            { c: "#9f1239", title: "লাল (Crimson)" },
          ].map(({ c, title }) => (
            <button
              key={c}
              type="button"
              title={title}
              onClick={() => setPenColor(c)}
              className={`size-5 rounded-full border border-slate-300 transition-transform ${
                penColor === c ? "scale-125 ring-2 ring-cyan-500 ring-offset-1" : ""
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span>পুরুত্ব:</span>
          {[2, 3, 5].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setPenWidth(w)}
              className={`px-2 py-0.5 rounded border text-[10px] ${
                penWidth === w ? "bg-cyan-700 text-white border-cyan-700" : "bg-slate-50 text-slate-700"
              }`}
            >
              {w === 2 ? "চিকন" : w === 3 ? "মাঝারি" : "মোটা"}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full aspect-[4/1] min-h-[96px] rounded-xl border border-dashed border-cyan-400 bg-slate-50/70 overflow-hidden flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={560}
          height={140}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
          className="size-full touch-none cursor-crosshair"
        />
        {!hasStroke && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-slate-400 text-xs">
            <PenTool className="size-5 mb-1 opacity-60" />
            <span>এখানে আঙুল বা মাউস দিয়ে স্বাক্ষর করুন</span>
          </div>
        )}
      </div>
    </div>
  )
}

export default function OfficialPostManager({
  token,
  isAdmin,
  authorName,
  shrink,
  onChanged,
}: {
  token: string
  isAdmin: boolean
  authorName: string
  shrink: (f: File) => Promise<Blob>
  onChanged?: () => Promise<void> | void
}) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS)
  const [presets, setPresets] = useState<OfficialPreset[]>(OFFICIAL_POST_PRESETS)
  const [savedSignatures, setSavedSignatures] = useState<SavedOfficialSignature[]>([])
  const [selectedPresSigId, setSelectedPresSigId] = useState("__default_president__")
  const [selectedGsSigId, setSelectedGsSigId] = useState("__default_gs__")
  const [selectedCustomSigId, setSelectedCustomSigId] = useState("")

  const [list, setList] = useState<OfficialPostItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  const [editItem, setEditItem] = useState<OfficialPostItem | null>(null)
  const [showLivePreview, setShowLivePreview] = useState(true)

  const initPreset = OFFICIAL_POST_PRESETS[0]
  const [postType, setPostType] = useState<OfficialPostType>(initPreset.type)
  const [layoutId, setLayoutId] = useState<OfficialLayoutId>(
    initPreset.defaultLayout || "band_pad"
  )
  const [designId, setDesignId] = useState<OfficialDesignId>(initPreset.defaultDesign)
  const [fontFamily, setFontFamily] = useState<string>(
    initPreset.defaultFont || OFFICIAL_FONTS[0].cssFont
  )
  const [title, setTitle] = useState(initPreset.defaultTitle)
  const [subtitle, setSubtitle] = useState(initPreset.defaultSubtitle)
  const [refNumber, setRefNumber] = useState(generateDefaultRefNumber())
  const [issueDate, setIssueDate] = useState(todayBanglaDate())
  const [body, setBody] = useState(initPreset.defaultBody)
  const [recipientName, setRecipientName] = useState("")
  const [recipientDesignation, setRecipientDesignation] = useState("")

  const [photoMode, setPhotoMode] = useState<"file" | "url">("file")
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoUrl, setPhotoUrl] = useState("")
  const [photoCaption, setPhotoCaption] = useState("")

  // স্বাক্ষর ও ব্র্যান্ডিং
  const [signatoryMode, setSignatoryMode] = useState<SignatoryMode>("both")
  const [customSigName, setCustomSigName] = useState("")
  const [customSigTitle, setCustomSigTitle] = useState("")
  const [customSigData, setCustomSigData] = useState<string | null>(null)

  const [presNameOverride, setPresNameOverride] = useState<string>("")
  const [presTitleOverride, setPresTitleOverride] = useState<string>("")
  const [presSigData, setPresSigData] = useState<string | null>(null)

  const [gsNameOverride, setGsNameOverride] = useState<string>("")
  const [gsTitleOverride, setGsTitleOverride] = useState<string>("")
  const [gsSigData, setGsSigData] = useState<string | null>(null)

  const [showOrgLogo, setShowOrgLogo] = useState(true)
  const [showUnivLogo, setShowUnivLogo] = useState(true)
  const [showSeal, setShowSeal] = useState(true)
  const [showAddress, setShowAddress] = useState(true)
  const [isPinned, setIsPinned] = useState(false)

  // ধরণ ব্যবস্থাপনা
  const [presetModalMode, setPresetModalMode] = useState<null | "add" | "edit">(null)
  const [pTypeKey, setPTypeKey] = useState("")
  const [pLabelBn, setPLabelBn] = useState("")
  const [pLabelEn, setPLabelEn] = useState("")
  const [pBadgeText, setPBadgeText] = useState("")
  const [pDefaultDesign, setPDefaultDesign] = useState<OfficialDesignId>("classic_pad")
  const [pDefaultLayout, setPDefaultLayout] = useState<OfficialLayoutId>("band_pad")
  const [pDefaultFont, setPDefaultFont] = useState<string>(OFFICIAL_FONTS[0].cssFont)
  const [pDefaultTitle, setPDefaultTitle] = useState("")
  const [pDefaultSubtitle, setPDefaultSubtitle] = useState("")
  const [pDefaultBody, setPDefaultBody] = useState("")
  const [pShowRecipient, setPShowRecipient] = useState(false)
  const [pRecipientPlaceholder, setPRecipientPlaceholder] = useState("")

  const photoFilePreview = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : null),
    [photoFile]
  )

  useEffect(() => {
    return () => {
      if (photoFilePreview) URL.revokeObjectURL(photoFilePreview)
    }
  }, [photoFilePreview])

  async function loadAll() {
    setLoading(true)
    const [cfg, items, presetRows, savedSigs] = await Promise.all([
      getSiteSettings(),
      getOfficialPosts(true, token),
      getOfficialPresets(),
      getSavedOfficialSignatures(),
    ])
    setSettings(cfg)
    setList(items)
    setPresets(presetRows)
    setSavedSignatures(savedSigs)

    const orgName = cfg.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
    const defPresName = cfg.signatures?.presidentNameBn || "মো. আলিফ হোসেন"
    const defGsName = cfg.signatures?.gsNameBn || "সাধারণ সম্পাদক"

    setPresNameOverride((prev) => prev || defPresName)
    setPresTitleOverride((prev) => prev || `সভাপতি, ${orgName}`)
    setGsNameOverride((prev) => prev || defGsName)
    setGsTitleOverride((prev) => prev || `সাধারণ সম্পাদক, ${orgName}`)

    setLoading(false)
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const defaultPresOption = useMemo<SavedOfficialSignature>(
    () => ({
      id: "__default_president__",
      role: "president",
      name: settings.signatures?.presidentNameBn || "মো. আলিফ হোসেন",
      title: `সভাপতি, ${settings.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}`,
      signatureUrl: settings.signatures?.presidentSignatureUrl || "",
      created_at: "",
    }),
    [settings]
  )

  const defaultGsOption = useMemo<SavedOfficialSignature>(
    () => ({
      id: "__default_gs__",
      role: "gs",
      name: settings.signatures?.gsNameBn || "সাধারণ সম্পাদক",
      title: `সাধারণ সম্পাদক, ${settings.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}`,
      signatureUrl: settings.signatures?.gsSignatureUrl || "",
      created_at: "",
    }),
    [settings]
  )

  const presidentDropdownOptions = useMemo(
    () => [defaultPresOption, ...savedSignatures.filter((s) => s.role === "president")],
    [defaultPresOption, savedSignatures]
  )

  const gsDropdownOptions = useMemo(
    () => [defaultGsOption, ...savedSignatures.filter((s) => s.role === "gs")],
    [defaultGsOption, savedSignatures]
  )

  const customDropdownOptions = useMemo(
    () => savedSignatures.filter((s) => s.role === "custom"),
    [savedSignatures]
  )

  function handleSelectPresidentOption(id: string) {
    setSelectedPresSigId(id)
    const found = presidentDropdownOptions.find((o) => o.id === id) || defaultPresOption
    setPresNameOverride(found.name)
    setPresTitleOverride(found.title)
    setPresSigData(found.id === "__default_president__" ? null : found.signatureUrl || null)
  }

  function handleSelectGsOption(id: string) {
    setSelectedGsSigId(id)
    const found = gsDropdownOptions.find((o) => o.id === id) || defaultGsOption
    setGsNameOverride(found.name)
    setGsTitleOverride(found.title)
    setGsSigData(found.id === "__default_gs__" ? null : found.signatureUrl || null)
  }

  function handleSelectCustomOption(id: string) {
    setSelectedCustomSigId(id)
    const found = customDropdownOptions.find((o) => o.id === id)
    if (found) {
      setCustomSigName(found.name)
      setCustomSigTitle(found.title)
      setCustomSigData(found.signatureUrl || null)
    } else {
      setCustomSigName("")
      setCustomSigTitle("")
      setCustomSigData(null)
    }
  }

  async function handleSaveSignaturePreset(role: "president" | "gs" | "custom") {
    if (!isAdmin) return
    const name = (
      role === "president"
        ? presNameOverride
        : role === "gs"
          ? gsNameOverride
          : customSigName
    ).trim()
    const roleTitle = (
      role === "president"
        ? presTitleOverride
        : role === "gs"
          ? gsTitleOverride
          : customSigTitle
    ).trim()
    const rawSig =
      role === "president"
        ? presSigData
        : role === "gs"
          ? gsSigData
          : customSigData

    if (!name || !roleTitle) {
      setMsg("❌ ড্রপডাউনে সংরক্ষণের আগে স্বাক্ষরকারীর নাম ও পদবি লিখুন")
      return
    }
    if (!rawSig) {
      setMsg("❌ ড্রপডাউনে সংরক্ষণের আগে স্বাক্ষর আঁকুন অথবা PNG ছবি আপলোড করুন")
      return
    }

    setBusy(true)
    setMsg("স্বাক্ষর ড্রপডাউন তালিকায় সংরক্ষণ হচ্ছে...")
    try {
      let finalSigUrl = rawSig
      if (rawSig.startsWith("data:image")) {
        finalSigUrl = await uploadImage(token, dataUrlToBlob(rawSig))
      }

      const newEntry: SavedOfficialSignature = {
        id: `sig_${Date.now()}`,
        role,
        name,
        title: roleTitle,
        signatureUrl: finalSigUrl,
        created_at: new Date().toISOString(),
      }
      const nextList = [newEntry, ...savedSignatures]
      await saveOfficialSignaturesList(token, nextList)
      setSavedSignatures(nextList)

      if (role === "president") {
        setPresSigData(finalSigUrl)
        setSelectedPresSigId(newEntry.id)
        setMsg("✅ সভাপতির স্বাক্ষর ড্রপডাউন তালিকায় সেভ হয়েছে!")
      } else if (role === "gs") {
        setGsSigData(finalSigUrl)
        setSelectedGsSigId(newEntry.id)
        setMsg("✅ সাধারণ সম্পাদকের স্বাক্ষর ড্রপডাউন তালিকায় সেভ হয়েছে!")
      } else {
        setCustomSigData(finalSigUrl)
        setSelectedCustomSigId(newEntry.id)
        setMsg("✅ কাস্টম স্বাক্ষর ড্রপডাউন তালিকায় সেভ হয়েছে এবং মডারেটররাও এটি ব্যবহার করতে পারবেন!")
      }
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "স্বাক্ষর সংরক্ষণ করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleUploadAdminSigFile(role: "president" | "gs" | "custom", file: File) {
    if (!isAdmin) return
    setBusy(true)
    setMsg("স্বাক্ষরের ছবি আপলোড হচ্ছে...")
    try {
      const url = await uploadImage(token, file)
      if (role === "president") setPresSigData(url)
      else if (role === "gs") setGsSigData(url)
      else setCustomSigData(url)
      setMsg("✅ স্বাক্ষরের ছবি যুক্ত হয়েছে। তালিকায় রাখতে 'ড্রপডাউনে সংরক্ষণ করুন' চাপুন।")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "ছবি আপলোড করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleDeleteSignaturePreset(sigItem: SavedOfficialSignature) {
    if (!isAdmin) return
    if (!confirm(`"${sigItem.name}"-এর সংরক্ষিত স্বাক্ষরটি ড্রপডাউন থেকে মুছে ফেলতে চান?`)) return
    setBusy(true)
    try {
      const nextList = savedSignatures.filter((x) => x.id !== sigItem.id)
      await saveOfficialSignaturesList(token, nextList)
      setSavedSignatures(nextList)
      if (selectedPresSigId === sigItem.id) setSelectedPresSigId("__default_president__")
      if (selectedGsSigId === sigItem.id) setSelectedGsSigId("__default_gs__")
      if (selectedCustomSigId === sigItem.id) {
        setSelectedCustomSigId("")
        setCustomSigName("")
        setCustomSigTitle("")
        setCustomSigData(null)
      }
      setMsg("✅ সংরক্ষিত স্বাক্ষর মুছে ফেলা হয়েছে")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "মুছা যায়নি"))
    }
    setBusy(false)
  }

  function applyPreset(nextType: OfficialPostType, customList?: OfficialPreset[]) {
    const p = getOfficialPreset(nextType, customList || presets)
    setPostType(p.type)
    setDesignId(p.defaultDesign)
    setLayoutId(p.defaultLayout || "band_pad")
    setFontFamily(p.defaultFont || OFFICIAL_FONTS[0].cssFont)
    setTitle(p.defaultTitle)
    setSubtitle(p.defaultSubtitle)
    setBody(p.defaultBody)
    if (!refNumber) setRefNumber(generateDefaultRefNumber())
    if (!issueDate) setIssueDate(todayBanglaDate())
  }

  function resetToNew() {
    setEditItem(null)
    applyPreset(presets[0]?.type || "press_release", presets)
    setRefNumber(generateDefaultRefNumber())
    setIssueDate(todayBanglaDate())
    setRecipientName("")
    setRecipientDesignation("")
    setPhotoFile(null)
    setPhotoUrl("")
    setPhotoCaption("")
    setSignatoryMode("both")

    const orgName = settings.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
    setSelectedPresSigId("__default_president__")
    setPresNameOverride(settings.signatures?.presidentNameBn || "মো. আলিফ হোসেন")
    setPresTitleOverride(`সভাপতি, ${orgName}`)
    setPresSigData(null)

    setSelectedGsSigId("__default_gs__")
    setGsNameOverride(settings.signatures?.gsNameBn || "সাধারণ সম্পাদক")
    setGsTitleOverride(`সাধারণ সম্পাদক, ${orgName}`)
    setGsSigData(null)

    setSelectedCustomSigId("")
    setCustomSigName("")
    setCustomSigTitle("")
    setCustomSigData(null)

    setShowOrgLogo(true)
    setShowUnivLogo(true)
    setShowSeal(true)
    setShowAddress(true)
    setIsPinned(false)
  }

  function startEdit(item: OfficialPostItem) {
    if (!isAdmin) return
    setEditItem(item)
    setPostType(item.post_type)
    setLayoutId(item.layout_id || "band_pad")
    setDesignId(item.design_id)
    setFontFamily(item.font_family || OFFICIAL_FONTS[0].cssFont)
    setTitle(item.title)
    setSubtitle(item.subtitle || "")
    setRefNumber(item.ref_number || "")
    setIssueDate(item.issue_date)
    setBody(item.body)
    setRecipientName(item.recipient_name || "")
    setRecipientDesignation(item.recipient_designation || "")
    setPhotoFile(null)
    setPhotoUrl(item.photo_url || "")
    setPhotoCaption(item.photo_caption || "")
    setPhotoMode(item.photo_url ? "url" : "file")
    setSignatoryMode(item.signatory_mode || "both")

    const orgName = settings.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
    setPresNameOverride(
      item.president_name_override ?? (settings.signatures?.presidentNameBn || "মো. আলিফ হোসেন")
    )
    setPresTitleOverride(item.president_title_override ?? `সভাপতি, ${orgName}`)
    setPresSigData(item.president_signature_override ?? null)

    setGsNameOverride(
      item.gs_name_override ?? (settings.signatures?.gsNameBn || "সাধারণ সম্পাদক")
    )
    setGsTitleOverride(item.gs_title_override ?? `সাধারণ সম্পাদক, ${orgName}`)
    setGsSigData(item.gs_signature_override ?? null)

    setCustomSigName(item.custom_signatory_name || "")
    setCustomSigTitle(item.custom_signatory_title || "")
    setCustomSigData(item.custom_signatory_signature ?? null)

    setShowOrgLogo(item.show_org_logo !== false)
    setShowUnivLogo(item.show_univ_logo !== false)
    setShowSeal(item.show_seal !== false)
    setShowAddress(item.show_address !== false)
    setIsPinned(Boolean(item.is_pinned))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function openAddPreset() {
    setPresetModalMode("add")
    setPTypeKey(`custom_${Date.now()}`)
    setPLabelBn("")
    setPLabelEn("")
    setPBadgeText("")
    setPDefaultDesign(designId)
    setPDefaultLayout(layoutId)
    setPDefaultFont(fontFamily)
    setPDefaultTitle("")
    setPDefaultSubtitle("")
    setPDefaultBody("")
    setPShowRecipient(false)
    setPRecipientPlaceholder("")
  }

  function openEditPreset() {
    const cur = getOfficialPreset(postType, presets)
    setPresetModalMode("edit")
    setPTypeKey(cur.type)
    setPLabelBn(cur.labelBn)
    setPLabelEn(cur.labelEn)
    setPBadgeText(cur.badgeText)
    setPDefaultDesign(cur.defaultDesign)
    setPDefaultLayout(cur.defaultLayout || "band_pad")
    setPDefaultFont(cur.defaultFont || OFFICIAL_FONTS[0].cssFont)
    setPDefaultTitle(cur.defaultTitle)
    setPDefaultSubtitle(cur.defaultSubtitle)
    setPDefaultBody(cur.defaultBody)
    setPShowRecipient(cur.showRecipientFields)
    setPRecipientPlaceholder(cur.recipientPlaceholder)
  }

  async function handleSavePreset() {
    if (!pLabelBn.trim() || !pBadgeText.trim()) {
      setMsg("❌ ধরনের বাংলা নাম এবং কার্ডের ব্যাজ টেক্সট লিখুন")
      return
    }
    setBusy(true)
    setMsg("")
    try {
      const nextPreset: OfficialPreset = {
        type: pTypeKey || `custom_${Date.now()}`,
        labelBn: pLabelBn.trim(),
        labelEn: pLabelEn.trim() || pLabelBn.trim(),
        badgeText: pBadgeText.trim(),
        defaultDesign: pDefaultDesign,
        defaultLayout: pDefaultLayout,
        defaultFont: pDefaultFont,
        defaultTitle: pDefaultTitle.trim() || pLabelBn.trim(),
        defaultSubtitle: pDefaultSubtitle.trim(),
        defaultBody: pDefaultBody.trim(),
        showRecipientFields: pShowRecipient,
        recipientPlaceholder: pRecipientPlaceholder.trim() || "প্রাপক / সম্মানিত ব্যক্তির নাম",
        isCustom:
          presetModalMode === "add"
            ? true
            : Boolean(presets.find((x) => x.type === pTypeKey)?.isCustom),
      }

      const nextList =
        presetModalMode === "add"
          ? [...presets, nextPreset]
          : presets.map((x) => (x.type === pTypeKey ? nextPreset : x))

      await saveOfficialPresets(token, nextList)
      setPresets(nextList)
      applyPreset(nextPreset.type, nextList)
      setPresetModalMode(null)
      setMsg(
        presetModalMode === "add"
          ? `✅ নতুন ধরণ "${nextPreset.labelBn}" যুক্ত হয়েছে!`
          : `✅ "${nextPreset.labelBn}" ধরণ ও রেডিমেড টেমপ্লেট আপডেট হয়েছে!`
      )
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "ধরণ সংরক্ষণ করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleDeletePreset(targetType: string) {
    const target = presets.find((p) => p.type === targetType)
    if (!target) return
    if (presets.length <= 1) {
      setMsg("❌ অন্তত একটি ধরণ রাখতে হবে")
      return
    }
    if (!confirm(`"${target.labelBn}" ধরণটি তালিকা থেকে মুছে ফেলতে চান?`)) return
    setBusy(true)
    try {
      const nextList = presets.filter((p) => p.type !== targetType)
      await saveOfficialPresets(token, nextList)
      setPresets(nextList)
      applyPreset(nextList[0].type, nextList)
      setPresetModalMode(null)
      setMsg("✅ ধরণটি মুছে ফেলা হয়েছে")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "মুছা যায়নি"))
    }
    setBusy(false)
  }

  async function handleResetAllPresets() {
    if (!confirm("সকল ধরণ ও রেডিমেড টেমপ্লেটকে মূল ডিফল্ট অবস্থায় ফিরিয়ে আনতে চান?")) return
    setBusy(true)
    try {
      await saveOfficialPresets(token, OFFICIAL_POST_PRESETS)
      setPresets(OFFICIAL_POST_PRESETS)
      applyPreset(OFFICIAL_POST_PRESETS[0].type, OFFICIAL_POST_PRESETS)
      setPresetModalMode(null)
      setMsg("✅ সকল ধরণ ডিফল্ট অবস্থায় ফিরে এসেছে")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "রিসেট করা যায়নি"))
    }
    setBusy(false)
  }

  const activePreset = getOfficialPreset(postType, presets)

  const liveDraft: OfficialCardDraft = {
    post_type: postType,
    design_id: designId,
    layout_id: layoutId,
    font_family: fontFamily,
    custom_type_label: activePreset.labelBn,
    custom_badge_text: activePreset.badgeText,
    title: title || "শিরোনাম লিখুন",
    subtitle: subtitle || null,
    ref_number: refNumber || null,
    issue_date: issueDate || todayBanglaDate(),
    body: body || "",
    recipient_name: recipientName || null,
    recipient_designation: recipientDesignation || null,
    photo_url: photoFilePreview || photoUrl.trim() || null,
    photo_caption: photoCaption.trim() || null,
    card_image_url: null,
    signatory_mode: signatoryMode,

    president_name_override: presNameOverride.trim() || null,
    president_title_override: presTitleOverride.trim() || null,
    president_signature_override: presSigData || null,

    gs_name_override: gsNameOverride.trim() || null,
    gs_title_override: gsTitleOverride.trim() || null,
    gs_signature_override: gsSigData || null,

    custom_signatory_name: customSigName.trim() || null,
    custom_signatory_title: customSigTitle.trim() || null,
    custom_signatory_signature: customSigData || null,

    show_org_logo: showOrgLogo,
    show_univ_logo: showUnivLogo,
    show_seal: showSeal,
    show_address: showAddress,
    is_pinned: isAdmin ? isPinned : false,
    is_active: true,
    author_id: null,
    author_name: authorName,
  }

  async function handlePublishOrUpdate() {
    if (!title.trim() || !body.trim()) {
      setMsg("❌ শিরোনাম এবং মূল বক্তব্য অবশ্যই লিখুন")
      return
    }
    if (photoUrl.trim() && !/^https?:\/\//i.test(photoUrl.trim())) {
      setMsg("❌ ছবির লিংক অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে")
      return
    }

    if (!isAdmin && signatoryMode === "custom" && (!customSigName.trim() || !customSigData)) {
      setMsg("❌ মডারেটরদের জন্য উন্মুক্ত অনুমোদিত কাস্টম স্বাক্ষর তালিকা থেকে একজনকে বেছে নিন")
      return
    }

    setBusy(true)
    setMsg("")
    try {
      let finalPhotoUrl: string | null = photoUrl.trim() || null
      if (photoFile) {
        setMsg("ছবি আপলোড হচ্ছে...")
        finalPhotoUrl = await uploadImage(token, await shrink(photoFile))
      }

      const draftForCanvas: OfficialCardDraft = {
        ...liveDraft,
        photo_url: finalPhotoUrl,
      }

      setMsg("A4 (300 DPI) দাপ্তরিক কার্ড তৈরি ও আপলোড হচ্ছে...")
      const a4Blob = await generateOfficialPostA4Jpeg(draftForCanvas, settings, {
        quality: 0.92,
        localPhotoSrc: photoFilePreview,
        presets,
      })
      const cardImageUrl = await uploadImage(token, a4Blob)

      const payload: Omit<OfficialPostItem, "id" | "post_id" | "created_at" | "updated_at"> = {
        post_type: postType,
        design_id: designId,
        layout_id: layoutId,
        font_family: fontFamily,
        custom_type_label: activePreset.labelBn,
        custom_badge_text: activePreset.badgeText,
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        ref_number: refNumber.trim() || null,
        issue_date: issueDate.trim() || todayBanglaDate(),
        body: body.trim(),
        recipient_name: recipientName.trim() || null,
        recipient_designation: recipientDesignation.trim() || null,
        photo_url: finalPhotoUrl,
        photo_caption: photoCaption.trim() || null,
        card_image_url: cardImageUrl,
        signatory_mode: signatoryMode,

        president_name_override: presNameOverride.trim() || null,
        president_title_override: presTitleOverride.trim() || null,
        president_signature_override: presSigData || null,

        gs_name_override: gsNameOverride.trim() || null,
        gs_title_override: gsTitleOverride.trim() || null,
        gs_signature_override: gsSigData || null,

        custom_signatory_name: customSigName.trim() || null,
        custom_signatory_title: customSigTitle.trim() || null,
        custom_signatory_signature: customSigData || null,

        show_org_logo: showOrgLogo,
        show_univ_logo: showUnivLogo,
        show_seal: showSeal,
        show_address: showAddress,
        is_pinned: isAdmin ? isPinned : false,
        is_active: true,
        author_id: null,
        author_name: authorName,
      }

      if (editItem) {
        if (!isAdmin) throw new Error("শুধুমাত্র অ্যাডমিন পোস্ট এডিট করতে পারবেন")
        await updateOfficialPost(token, editItem, payload)
        setMsg("✅ দাপ্তরিক পোস্ট ও হোমপেজের সংবাদ আপডেট হয়েছে!")
      } else {
        await createOfficialPost(token, payload)
        setMsg("🚀 দাপ্তরিক পোস্ট সফলভাবে প্রকাশিত ও হোমপেজে যুক্ত হয়েছে!")
      }

      resetToNew()
      await loadAll()
      await onChanged?.()
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "প্রকাশ করতে সমস্যা হয়েছে"))
    }
    setBusy(false)
  }

  async function handleTogglePin(item: OfficialPostItem) {
    if (!isAdmin) return
    setBusy(true)
    setMsg("")
    try {
      const next = await toggleOfficialPostPin(token, item)
      await loadAll()
      await onChanged?.()
      setMsg(next ? "📌 পোস্টটি হোমপেজের শীর্ষে পিন করা হয়েছে!" : "✅ পিন সরানো হয়েছে")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "পিন পরিবর্তন করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleDelete(item: OfficialPostItem) {
    if (!isAdmin) return
    if (!confirm(`"${item.title}" দাপ্তরিক পোস্টটি মুছে ফেলতে চান?`)) return
    setBusy(true)
    setMsg("")
    try {
      await deleteOfficialPost(token, item)
      if (editItem?.id === item.id) resetToNew()
      await loadAll()
      await onChanged?.()
      setMsg("✅ দাপ্তরিক পোস্ট ও সংশ্লিষ্ট সংবাদ মুছে ফেলা হয়েছে")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "মুছতে সমস্যা হয়েছে"))
    }
    setBusy(false)
  }

  async function handleDownloadItem(item: OfficialPostItem) {
    setBusy(true)
    try {
      const blob = await generateOfficialPostA4Jpeg(item, settings, {
        quality: 0.96,
        presets,
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      const cleanRef = (item.ref_number || item.id).replace(/[^a-zA-Z0-9-_]/g, "-").toLowerCase()
      a.href = url
      a.download = `mbsturu-a4-300dpi-${cleanRef}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch {
      setMsg("❌ JPEG তৈরি করতে সমস্যা হয়েছে")
    }
    setBusy(false)
  }

  const defaultPresName = settings.signatures?.presidentNameBn || "মো. আলিফ হোসেন"
  const defaultOrgName = settings.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"
  const defaultGsName = settings.signatures?.gsNameBn || "সাধারণ সম্পাদক"

  const modPresPreviewUrl =
    selectedPresSigId === "__default_president__"
      ? settings.signatures?.presidentSignatureUrl || ""
      : presSigData || ""

  const modGsPreviewUrl =
    selectedGsSigId === "__default_gs__"
      ? settings.signatures?.gsSignatureUrl || ""
      : gsSigData || ""

  const modCustomPreviewUrl = customSigData || ""

  return (
    <div className="space-y-5 text-slate-800">
      {/* হেডার ও ভূমিকা নির্দেশিকা */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <FileCheck2 className="size-5 text-cyan-700" />
              <span>দাপ্তরিক পোস্ট / Official post</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ১-ক্লিকে রেডিমেড প্রেস বিজ্ঞপ্তি, ব্রিফিং, বিবৃতি, অভিনন্দন ও সংবর্ধনা A4 কার্ড তৈরি, ডিজিটাল ও হাতে করা স্বাক্ষর এবং হোমপেজে প্রকাশ করুন।
            </p>
          </div>

          <Link
            href="/official-posts"
            target="_blank"
            className="inline-flex items-center gap-1 rounded-xl bg-cyan-50 border border-cyan-200 px-3 py-1.5 text-xs font-bold text-cyan-800 hover:bg-cyan-100"
          >
            <span>লাইভ পাতা</span>
            <ExternalLink className="size-3.5" />
          </Link>
        </div>

        {!isAdmin && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2 font-semibold">
            <Lock className="size-4 text-amber-700 shrink-0" />
            <span>
              মডারেটর প্যানেল: আপনি নতুন দাপ্তরিক পোস্ট তৈরি ও প্রকাশ করতে পারবেন; তবে সভাপতি, সাধারণ সম্পাদক ও কাস্টম স্বাক্ষর শুধু অ্যাডমিনের সেট করা ড্রপডাউন থেকে নির্বাচন করতে হবে।
            </span>
          </div>
        )}
      </div>

      {msg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold text-center">
          {msg}
        </div>
      )}

      {/* নতুন তৈরি / এডিট ফর্ম */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="font-bold text-sm sm:text-base text-slate-900">
            {editItem ? "✏️ দাপ্তরিক পোস্ট এডিট করুন" : "➕ ১-ক্লিক রেডিমেড দাপ্তরিক পোস্ট"}
          </h3>
          {editItem && (
            <button
              type="button"
              onClick={resetToNew}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 cursor-pointer"
            >
              <X className="size-3.5" /> বাতিল
            </button>
          )}
        </div>

        {/* ১. রেডিমেড ধরন ও টেমপ্লেট */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-amber-600" />
              <span>১. ধরন ও রেডিমেড ডিফল্ট লেখা বাছাই করুন:</span>
            </label>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={openEditPreset}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 hover:bg-cyan-100 text-cyan-900 px-2.5 py-1 cursor-pointer"
              >
                <Pencil className="size-3" />
                <span>এই ধরণ এডিট</span>
              </button>
              <button
                type="button"
                onClick={openAddPreset}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1 cursor-pointer"
              >
                <Plus className="size-3" />
                <span>নতুন ধরণ যোগ</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => {
              const active = postType === p.type
              return (
                <button
                  key={p.type}
                  type="button"
                  onClick={() => applyPreset(p.type)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                    active
                      ? "bg-slate-900 text-white border-slate-900 shadow"
                      : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {p.labelBn}
                </button>
              )
            })}
          </div>

          {presetModalMode && (
            <div className="rounded-2xl border-2 border-cyan-300 bg-cyan-50/50 p-3.5 space-y-2.5 text-xs animate-in fade-in">
              <div className="flex items-center justify-between border-b border-cyan-200 pb-2">
                <span className="font-bold text-cyan-950">
                  {presetModalMode === "add"
                    ? "➕ নতুন দাপ্তরিক ধরন ও রেডিমেড টেমপ্লেট যোগ করুন"
                    : `✏️ "${pLabelBn || activePreset.labelBn}" ধরণ ও ডিফল্ট লেখা এডিট করুন`}
                </span>
                <button
                  type="button"
                  onClick={() => setPresetModalMode(null)}
                  className="text-rose-600 font-bold flex items-center gap-0.5 cursor-pointer"
                >
                  <X className="size-3.5" /> বন্ধ
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-0.5">
                    ধরনের নাম (বাংলা) *
                  </label>
                  <input
                    className={inp}
                    placeholder="যেমন: জরুরি নোটিশ / শোক প্রস্তাব"
                    value={pLabelBn}
                    onChange={(e) => setPLabelBn(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-0.5">
                    Name (English):
                  </label>
                  <input
                    className={inp}
                    placeholder="e.g. Urgent Notice"
                    value={pLabelEn}
                    onChange={(e) => setPLabelEn(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-0.5">
                  কার্ডের ব্যাজ লেখা * (কার্ডের উপরে দেখাবে):
                </label>
                <input
                  className={inp}
                  placeholder="যেমন: জরুরি বিজ্ঞপ্তি • URGENT NOTICE"
                  value={pBadgeText}
                  onChange={(e) => setPBadgeText(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  className={inp}
                  value={pDefaultLayout}
                  onChange={(e) => setPDefaultLayout(e.target.value as OfficialLayoutId)}
                >
                  {OFFICIAL_LAYOUTS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nameBn}
                    </option>
                  ))}
                </select>
                <select
                  className={inp}
                  value={pDefaultDesign}
                  onChange={(e) => setPDefaultDesign(e.target.value as OfficialDesignId)}
                >
                  {OFFICIAL_DESIGNS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameBn}
                    </option>
                  ))}
                </select>
                <select
                  className={inp}
                  value={pDefaultFont}
                  onChange={(e) => setPDefaultFont(e.target.value)}
                >
                  {OFFICIAL_FONTS.map((f) => (
                    <option key={f.id} value={f.cssFont}>
                      {f.labelBn}
                    </option>
                  ))}
                </select>
              </div>

              <input
                className={inp}
                placeholder="ডিফল্ট শিরোনাম"
                value={pDefaultTitle}
                onChange={(e) => setPDefaultTitle(e.target.value)}
              />
              <input
                className={inp}
                placeholder="ডিফল্ট উপশিরোনাম (ঐচ্ছিক)"
                value={pDefaultSubtitle}
                onChange={(e) => setPDefaultSubtitle(e.target.value)}
              />
              <textarea
                rows={3}
                className={inp}
                placeholder="ডিফল্ট মূল লেখা / টেমপ্লেট"
                value={pDefaultBody}
                onChange={(e) => setPDefaultBody(e.target.value)}
              />

              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pShowRecipient}
                  onChange={(e) => setPShowRecipient(e.target.checked)}
                  className="size-4 accent-cyan-700"
                />
                <span>এই ধরনে "প্রাপক / সম্মানিত ব্যক্তি" বক্স দেখাবে</span>
              </label>

              {pShowRecipient && (
                <input
                  className={inp}
                  placeholder="প্রাপক বক্সের প্লেসহোল্ডার"
                  value={pRecipientPlaceholder}
                  onChange={(e) => setPRecipientPlaceholder(e.target.value)}
                />
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSavePreset}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white px-4 py-2 font-bold cursor-pointer disabled:opacity-50"
                >
                  <Save className="size-3.5" />
                  <span>{busy ? "সেভ হচ্ছে..." : "ধরণ সংরক্ষণ করুন"}</span>
                </button>

                {presetModalMode === "edit" && presets.length > 1 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeletePreset(pTypeKey)}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 font-bold cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    <span>মুছুন</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResetAllPresets}
                  className="ml-auto inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white text-slate-600 px-3 py-2 font-bold cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  <span>সব ডিফল্ট রিসেট</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ২. ৮টি লেটারহেড ডিজাইন নির্বাচন */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <LayoutGrid className="size-3.5 text-indigo-700" />
            <span>২. লেটারহেড ডিজাইন বেছে নিন (৮টি আলাদা স্টাইল):</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {OFFICIAL_LAYOUTS.map((l) => {
              const active = layoutId === l.id
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLayoutId(l.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition space-y-0.5 ${
                    active
                      ? "border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <p className="text-xs font-bold">{l.nameBn}</p>
                  <p className="text-[10px] opacity-80">{l.descBn}</p>
                </button>
              )
            })}
          </div>
        </div>

        {/* ৩. কার্ডের রঙের প্যালেট নির্বাচন */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Palette className="size-3.5 text-cyan-700" />
            <span>৩. কার্ডের রঙের প্যালেট বেছে নিন:</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {OFFICIAL_DESIGNS.map((d) => {
              const active = designId === d.id
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDesignId(d.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer transition ${
                    active
                      ? "border-cyan-600 bg-cyan-50 text-cyan-950 ring-1 ring-cyan-500"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className="size-6 rounded-lg border shrink-0 shadow-xs"
                    style={{
                      background: `linear-gradient(135deg, ${d.headerBg} 50%, ${d.accent} 100%)`,
                    }}
                  />
                  <span className="truncate">{d.nameBn}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ৪. রেডিমেড ফন্ট নির্বাচন */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Type className="size-3.5 text-emerald-700" />
            <span>৪. রেডিমেড ফন্ট নির্বাচন করুন:</span>
          </label>
          <select
            className={inp}
            value={fontFamily}
            onChange={(e) => setFontFamily(e.target.value)}
          >
            {OFFICIAL_FONTS.map((f) => (
              <option key={f.id} value={f.cssFont}>
                {f.labelBn}
              </option>
            ))}
          </select>
        </div>

        {/* ৫. স্মারক ও তারিখ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              স্মারক / রেফারেন্স নম্বর:
            </label>
            <input
              className={inp}
              placeholder="MBSTURU/2026/..."
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value)}
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              প্রকাশের তারিখ:
            </label>
            <input
              className={inp}
              placeholder="তারিখ"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>
        </div>

        {/* ৬. শিরোনাম ও মূল বক্তব্য */}
        <div className="space-y-2.5">
          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              শিরোনাম *
            </label>
            <input
              className={inp}
              placeholder="দাপ্তরিক পোস্টের শিরোনাম *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              উপশিরোনাম (ঐচ্ছিক):
            </label>
            <input
              className={inp}
              placeholder="উপশিরোনাম বা সংক্ষিপ্ত প্রসঙ্গ"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>

          {(activePreset.showRecipientFields || recipientName) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <input
                className={inp}
                placeholder={activePreset.recipientPlaceholder || "প্রাপক / সম্মানিত ব্যক্তির নাম"}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
              <input
                className={inp}
                placeholder="পদবি / প্রতিষ্ঠান / পরিচয় (ঐচ্ছিক)"
                value={recipientDesignation}
                onChange={(e) => setRecipientDesignation(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">
              মূল বিবৃতি / বক্তব্য * (সহজেই এডিট করুন):
            </label>
            <textarea
              rows={6}
              className={inp}
              placeholder="বিস্তারিত লেখা..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
        </div>

        {/* ৭. ছবি ও ছবির ক্যাপশন যুক্ত করা */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              🖼️ কার্ডে ছবি ও ছবির ক্যাপশন যুক্ত করুন (ঐচ্ছিক):
            </span>
            <div className="flex gap-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPhotoMode("file")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 border cursor-pointer ${
                  photoMode === "file"
                    ? "bg-cyan-700 text-white border-cyan-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                <Upload className="size-3" /> ফাইল আপলোড
              </button>
              <button
                type="button"
                onClick={() => setPhotoMode("url")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 border cursor-pointer ${
                  photoMode === "url"
                    ? "bg-cyan-700 text-white border-cyan-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                <Link2 className="size-3" /> ছবির লিংক
              </button>
            </div>
          </div>

          {photoMode === "file" ? (
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer">
                <Upload className="size-3.5" />
                <span>মোবাইল থেকে ছবি বাছুন</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null
                    setPhotoFile(f)
                    if (f) setPhotoUrl("")
                    e.target.value = ""
                  }}
                />
              </label>
              {photoFile && (
                <span className="text-xs font-bold text-emerald-700">✓ {photoFile.name}</span>
              )}
            </div>
          ) : (
            <input
              className={inp}
              placeholder="ছবির সরাসরি লিংক বা Google Drive শেয়ার লিংক (https://...)"
              value={photoUrl}
              onChange={(e) => {
                setPhotoUrl(e.target.value)
                setPhotoFile(null)
              }}
            />
          )}

          {(photoFilePreview || photoUrl) && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoFilePreview || photoUrl}
                  alt="Preview"
                  className="h-16 w-20 rounded-xl object-cover border bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null)
                    setPhotoUrl("")
                    setPhotoCaption("")
                  }}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  ✕ ছবি সরান
                </button>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  ছবির ক্যাপশন (ঐচ্ছিক — কার্ডে ছবির নিচে দেখাবে):
                </label>
                <input
                  className={inp}
                  placeholder="যেমন: সংবর্ধনা অনুষ্ঠানে অতিথিদের সাথে সদস্যবৃন্দ"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* ৮. স্বাক্ষরকারী (অ্যাডমিন সেট করবেন ও মডারেটর ড্রপডাউন থেকে বেছে নেবেন) */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-3.5">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              স্বাক্ষরকারীর ধরন নির্ধারণ করুন:
            </label>
            <select
              className={inp}
              value={signatoryMode}
              onChange={(e) => setSignatoryMode(e.target.value as SignatoryMode)}
            >
              <option value="both">সভাপতি ও সাধারণ সম্পাদক (উভয়ের স্বাক্ষর ও নাম-পদবি)</option>
              <option value="president">শুধু সভাপতি (বা ১ম স্বাক্ষরকারী)</option>
              <option value="gs">শুধু সাধারণ সম্পাদক (বা ২য় স্বাক্ষরকারী)</option>
              <option value="custom">কাস্টম স্বাক্ষরকারী (অনুমোদিত কর্মকর্তা/প্রতিবেদক)</option>
              <option value="none">কোনো স্বাক্ষর নয়</option>
            </select>
          </div>

          {/* সভাপতি / ১ম স্বাক্ষরকারী */}
          {(signatoryMode === "both" || signatoryMode === "president") && (
            isAdmin ? (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/60 pb-1.5">
                  <span className="font-bold text-xs text-blue-950">
                    ১. ১ম স্বাক্ষরকারী (সভাপতি):
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPresNameOverride(defaultPresName)
                        setPresTitleOverride(`সভাপতি, ${defaultOrgName}`)
                        setPresSigData(null)
                        setSelectedPresSigId("__default_president__")
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-800 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="size-3" />
                      <span>ডিফল্ট নাম-পদবি</span>
                    </button>
                  </div>
                </div>

                {savedSignatures.some((s) => s.role === "president") && (
                  <div>
                    <label className="text-[11px] font-bold text-blue-900 block mb-1">
                      সংরক্ষিত সভাপতির স্বাক্ষর থেকে বেছে নিন:
                    </label>
                    <select
                      className={inp}
                      value={selectedPresSigId}
                      onChange={(e) => handleSelectPresidentOption(e.target.value)}
                    >
                      {presidentDropdownOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} — {opt.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      ১ম স্বাক্ষরকারীর নাম:
                    </label>
                    <input
                      className={inp}
                      value={presNameOverride}
                      onChange={(e) => setPresNameOverride(e.target.value)}
                      placeholder="যেমন: মো. আলিফ হোসেন"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      ১ম স্বাক্ষরকারীর পদবি:
                    </label>
                    <input
                      className={inp}
                      value={presTitleOverride}
                      onChange={(e) => setPresTitleOverride(e.target.value)}
                      placeholder={`যেমন: সভাপতি, ${defaultOrgName}`}
                    />
                  </div>
                </div>

                <HandSignaturePad
                  label="১ম স্বাক্ষরকারীর হাতের স্বাক্ষর (আঙুল/মাউস দিয়ে আঁকুন):"
                  value={presSigData}
                  onChange={setPresSigData}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300 bg-white hover:bg-blue-50 text-blue-900 px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                    <Upload className="size-3.5" />
                    <span>স্বাক্ষর PNG আপলোড</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) handleUploadAdminSigFile("president", f)
                        e.target.value = ""
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveSignaturePreset("president")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-3.5 py-1.5 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="size-3.5" />
                    <span>ড্রপডাউনে সংরক্ষণ করুন</span>
                  </button>
                </div>

                {savedSignatures.some((s) => s.role === "president") && (
                  <div className="space-y-1.5 pt-1 border-t border-blue-200/70">
                    <p className="text-[11px] font-bold text-blue-950">
                      মডারেটর ড্রপডাউনে সংরক্ষিত সভাপতির স্বাক্ষরসমূহ:
                    </p>
                    {savedSignatures
                      .filter((s) => s.role === "president")
                      .map((sigItem) => (
                        <div
                          key={sigItem.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sigItem.signatureUrl}
                              alt={sigItem.name}
                              className="h-7 w-16 object-contain rounded border bg-slate-50 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{sigItem.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">{sigItem.title}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteSignaturePreset(sigItem)}
                            className="text-rose-600 hover:underline font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            মুছুন
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                <p className="text-[10px] text-slate-500">
                  💡 হাতের স্বাক্ষর ফাঁকা রাখলে সাইট সেটিংসের ডিফল্ট পিএনজি স্বাক্ষরটি ব্যবহার হবে।
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-blue-200/60 pb-1.5">
                  <span className="font-bold text-xs text-blue-950 flex items-center gap-1.5">
                    <Lock className="size-3.5 text-blue-700" />
                    <span>১. ১ম স্বাক্ষরকারী (সভাপতি) — ড্রপডাউন থেকে বাছুন:</span>
                  </span>
                </div>

                <select
                  className={inp}
                  value={selectedPresSigId}
                  onChange={(e) => handleSelectPresidentOption(e.target.value)}
                >
                  {presidentDropdownOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} — {opt.title}
                    </option>
                  ))}
                </select>

                <div className="rounded-xl border border-blue-200 bg-white p-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{presNameOverride}</p>
                    <p className="text-[11px] text-slate-600 truncate">{presTitleOverride}</p>
                  </div>
                  {modPresPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={modPresPreviewUrl}
                      alt={presNameOverride}
                      className="h-10 max-w-[140px] object-contain shrink-0"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-400 shrink-0">
                      (ডিফল্ট স্বাক্ষর নির্ধারিত নেই)
                    </span>
                  )}
                </div>
              </div>
            )
          )}

          {/* সাধারণ সম্পাদক / ২য় স্বাক্ষরকারী */}
          {(signatoryMode === "both" || signatoryMode === "gs") && (
            isAdmin ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/60 pb-1.5">
                  <span className="font-bold text-xs text-emerald-950">
                    ২. ২য় স্বাক্ষরকারী (সাধারণ সম্পাদক):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGsNameOverride(defaultGsName)
                      setGsTitleOverride(`সাধারণ সম্পাদক, ${defaultOrgName}`)
                      setGsSigData(null)
                      setSelectedGsSigId("__default_gs__")
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="size-3" />
                    <span>ডিফল্ট নাম-পদবি</span>
                  </button>
                </div>

                {savedSignatures.some((s) => s.role === "gs") && (
                  <div>
                    <label className="text-[11px] font-bold text-emerald-900 block mb-1">
                      সংরক্ষিত সাধারণ সম্পাদকের স্বাক্ষর থেকে বেছে নিন:
                    </label>
                    <select
                      className={inp}
                      value={selectedGsSigId}
                      onChange={(e) => handleSelectGsOption(e.target.value)}
                    >
                      {gsDropdownOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} — {opt.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      ২য় স্বাক্ষরকারীর নাম:
                    </label>
                    <input
                      className={inp}
                      value={gsNameOverride}
                      onChange={(e) => setGsNameOverride(e.target.value)}
                      placeholder="যেমন: সাধারণ সম্পাদক / নাম"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      ২য় স্বাক্ষরকারীর পদবি:
                    </label>
                    <input
                      className={inp}
                      value={gsTitleOverride}
                      onChange={(e) => setGsTitleOverride(e.target.value)}
                      placeholder={`যেমন: সাধারণ সম্পাদক, ${defaultOrgName}`}
                    />
                  </div>
                </div>

                <HandSignaturePad
                  label="২য় স্বাক্ষরকারীর হাতের স্বাক্ষর (আঙুল/মাউস দিয়ে আঁকুন):"
                  value={gsSigData}
                  onChange={setGsSigData}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-900 px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                    <Upload className="size-3.5" />
                    <span>স্বাক্ষর PNG আপলোড</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) handleUploadAdminSigFile("gs", f)
                        e.target.value = ""
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveSignaturePreset("gs")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-1.5 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="size-3.5" />
                    <span>ড্রপডাউনে সংরক্ষণ করুন</span>
                  </button>
                </div>

                {savedSignatures.some((s) => s.role === "gs") && (
                  <div className="space-y-1.5 pt-1 border-t border-emerald-200/70">
                    <p className="text-[11px] font-bold text-emerald-950">
                      মডারেটর ড্রপডাউনে সংরক্ষিত সাধারণ সম্পাদকের স্বাক্ষরসমূহ:
                    </p>
                    {savedSignatures
                      .filter((s) => s.role === "gs")
                      .map((sigItem) => (
                        <div
                          key={sigItem.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sigItem.signatureUrl}
                              alt={sigItem.name}
                              className="h-7 w-16 object-contain rounded border bg-slate-50 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{sigItem.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">{sigItem.title}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteSignaturePreset(sigItem)}
                            className="text-rose-600 hover:underline font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            মুছুন
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                <p className="text-[10px] text-slate-500">
                  💡 হাতের স্বাক্ষর ফাঁকা রাখলে সাইট সেটিংসের ডিফল্ট পিএনজি স্বাক্ষরটি ব্যবহার হবে।
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-emerald-200/60 pb-1.5">
                  <span className="font-bold text-xs text-emerald-950 flex items-center gap-1.5">
                    <Lock className="size-3.5 text-emerald-700" />
                    <span>২. ২য় স্বাক্ষরকারী (সাধারণ সম্পাদক) — ড্রপডাউন থেকে বাছুন:</span>
                  </span>
                </div>

                <select
                  className={inp}
                  value={selectedGsSigId}
                  onChange={(e) => handleSelectGsOption(e.target.value)}
                >
                  {gsDropdownOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} — {opt.title}
                    </option>
                  ))}
                </select>

                <div className="rounded-xl border border-emerald-200 bg-white p-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{gsNameOverride}</p>
                    <p className="text-[11px] text-slate-600 truncate">{gsTitleOverride}</p>
                  </div>
                  {modGsPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={modGsPreviewUrl}
                      alt={gsNameOverride}
                      className="h-10 max-w-[140px] object-contain shrink-0"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-400 shrink-0">
                      (ডিফল্ট স্বাক্ষর নির্ধারিত নেই)
                    </span>
                  )}
                </div>
              </div>
            )
          )}

          {/* কাস্টম স্বাক্ষরকারী */}
          {signatoryMode === "custom" && (
            isAdmin ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/60 pb-1.5">
                  <span className="font-bold text-xs text-amber-950">
                    কাস্টম স্বাক্ষরকারীর বিবরণ ও স্বাক্ষর (অ্যাডমিন প্যানেল):
                  </span>
                </div>

                {savedSignatures.some((s) => s.role === "custom") && (
                  <div>
                    <label className="text-[11px] font-bold text-amber-950 block mb-1">
                      সংরক্ষিত কাস্টম স্বাক্ষর থেকে বেছে নিন:
                    </label>
                    <select
                      className={inp}
                      value={selectedCustomSigId}
                      onChange={(e) => handleSelectCustomOption(e.target.value)}
                    >
                      <option value="">— নতুন কাস্টম স্বাক্ষর লিখুন বা বাছুন —</option>
                      {customDropdownOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} — {opt.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      স্বাক্ষরকারীর নাম:
                    </label>
                    <input
                      className={inp}
                      placeholder="যেমন: তানভীর আহমেদ"
                      value={customSigName}
                      onChange={(e) => setCustomSigName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      স্বাক্ষরকারীর পদবি:
                    </label>
                    <input
                      className={inp}
                      placeholder={`যেমন: প্রচার ও প্রকাশনা সম্পাদক, ${defaultOrgName}`}
                      value={customSigTitle}
                      onChange={(e) => setCustomSigTitle(e.target.value)}
                    />
                  </div>
                </div>

                <HandSignaturePad
                  label="কাস্টম স্বাক্ষর (আঙুল বা মাউস দিয়ে আঁকুন):"
                  value={customSigData}
                  onChange={setCustomSigData}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-50 text-amber-900 px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                    <Upload className="size-3.5" />
                    <span>স্বাক্ষর PNG আপলোড</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) handleUploadAdminSigFile("custom", f)
                        e.target.value = ""
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveSignaturePreset("custom")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-3.5 py-1.5 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="size-3.5" />
                    <span>ড্রপডাউনে সংরক্ষণ করুন</span>
                  </button>
                </div>

                {savedSignatures.some((s) => s.role === "custom") && (
                  <div className="space-y-1.5 pt-1 border-t border-amber-200/70">
                    <p className="text-[11px] font-bold text-amber-950">
                      মডারেটর ড্রপডাউনে সংরক্ষিত কাস্টম স্বাক্ষরসমূহ:
                    </p>
                    {savedSignatures
                      .filter((s) => s.role === "custom")
                      .map((sigItem) => (
                        <div
                          key={sigItem.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sigItem.signatureUrl}
                              alt={sigItem.name}
                              className="h-7 w-16 object-contain rounded border bg-slate-50 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{sigItem.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">{sigItem.title}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteSignaturePreset(sigItem)}
                            className="text-rose-600 hover:underline font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            মুছুন
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-amber-200/60 pb-1.5">
                  <span className="font-bold text-xs text-amber-950 flex items-center gap-1.5">
                    <Lock className="size-3.5 text-amber-700" />
                    <span>কাস্টম স্বাক্ষরকারী — ড্রপডাউন থেকে বাছুন:</span>
                  </span>
                </div>

                {customDropdownOptions.length > 0 ? (
                  <>
                    <select
                      className={inp}
                      value={selectedCustomSigId}
                      onChange={(e) => handleSelectCustomOption(e.target.value)}
                    >
                      <option value="">— কাস্টম স্বাক্ষর নির্বাচন করুন —</option>
                      {customDropdownOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} — {opt.title}
                        </option>
                      ))}
                    </select>

                    <div className="rounded-xl border border-amber-200 bg-white p-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {customSigName || "নাম নির্বাচন করা হয়নি"}
                        </p>
                        <p className="text-[11px] text-slate-600 truncate">
                          {customSigTitle || "পদবি নির্বাচন করা হয়নি"}
                        </p>
                      </div>
                      {modCustomPreviewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={modCustomPreviewUrl}
                          alt={customSigName}
                          className="h-10 max-w-[140px] object-contain shrink-0"
                        />
                      ) : (
                        <span className="text-[10px] text-slate-400 shrink-0">
                          (স্বাক্ষর নির্বাচন করা হয়নি)
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-xl font-semibold">
                    ⚠️ অ্যাডমিন প্যানেল থেকে এখনো কোনো কাস্টম স্বাক্ষর ড্রপডাউনে যুক্ত করা হয়নি।
                  </p>
                )}
              </div>
            )
          )}

          {/* অন্যান্য চেকবক্স */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold pt-1">
            <label className="flex items-center gap-1.5 bg-white p-2 rounded-xl border cursor-pointer">
              <input
                type="checkbox"
                checked={showOrgLogo}
                onChange={(e) => setShowOrgLogo(e.target.checked)}
                className="size-4 accent-cyan-700"
              />
              <span>সংগঠন লোগো</span>
            </label>
            <label className="flex items-center gap-1.5 bg-white p-2 rounded-xl border cursor-pointer">
              <input
                type="checkbox"
                checked={showUnivLogo}
                onChange={(e) => setShowUnivLogo(e.target.checked)}
                className="size-4 accent-cyan-700"
              />
              <span>বিশ্ববিদ্যালয় লোগো</span>
            </label>
            <label className="flex items-center gap-1.5 bg-white p-2 rounded-xl border cursor-pointer">
              <input
                type="checkbox"
                checked={showSeal}
                onChange={(e) => setShowSeal(e.target.checked)}
                className="size-4 accent-cyan-700"
              />
              <span>সিলমোহর</span>
            </label>
            <label className="flex items-center gap-1.5 bg-white p-2 rounded-xl border cursor-pointer">
              <input
                type="checkbox"
                checked={showAddress}
                onChange={(e) => setShowAddress(e.target.checked)}
                className="size-4 accent-cyan-700"
              />
              <span>ঠিকানা ও যোগাযোগ</span>
            </label>
          </div>

          {isAdmin && (
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="size-4 accent-amber-600"
              />
              <Pin className="size-3.5 text-amber-700" />
              <span>হোমপেজের শীর্ষে (লিড পজিশনে) পিন করে রাখুন</span>
            </label>
          )}
        </div>

        {/* ৯. লাইভ A4 প্রিভিউ সুইচ ও প্রকাশ বাটন */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setShowLivePreview((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-800 cursor-pointer"
          >
            <Eye className="size-4 text-cyan-700" />
            <span>{showLivePreview ? "লাইভ A4 প্রিভিউ লুকান" : "লাইভ A4 প্রিভিউ দেখুন"}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handlePublishOrUpdate}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white px-6 py-3 font-bold text-xs sm:text-sm shadow-lg cursor-pointer disabled:opacity-50"
          >
            <FileCheck2 className="size-4" />
            <span>
              {busy
                ? "প্রসেসিং ও আপলোড হচ্ছে..."
                : editItem
                  ? "পরিবর্তন সেভ ও আপডেট করুন"
                  : "🚀 প্রকাশ করুন (হোমপেজ + A4)"}
            </span>
          </button>
        </div>
      </div>

      {/* লাইভ A4 কার্ড প্রিভিউ */}
      {showLivePreview && (
        <div className="bg-slate-900 rounded-2xl p-3 sm:p-5 space-y-3 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-cyan-300 font-bold">
            <span>👁️ লাইভ A4 প্রিভিউ (স্বাক্ষর ও নাম-পদবি তাৎক্ষণিকভাবে আপডেট হবে)</span>
          </div>
          <OfficialPostCard
            item={liveDraft}
            settings={settings}
            presets={presets}
            previewOnly
          />
        </div>
      )}

      {/* প্রকাশিত দাপ্তরিক পোস্ট তালিকা */}
      <div className="space-y-3">
        <h3 className="font-bold text-sm text-slate-800 px-1">
          প্রকাশিত দাপ্তরিক পোস্টসমূহ ({list.length}টি)
        </h3>

        {loading && (
          <div className="bg-white rounded-2xl border p-6 text-center text-xs text-slate-500">
            তালিকা লোড হচ্ছে...
          </div>
        )}

        {!loading &&
          list.map((item) => {
            const preset = getOfficialPreset(item.post_type, presets)
            const typeBadge = item.custom_type_label || preset.labelBn
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-3.5 text-xs space-y-2.5 shadow-xs ${
                  item.is_pinned ? "border-amber-400 bg-amber-50/30" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.is_pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-[10px] font-bold">
                          <Pin className="size-3" /> পিন করা
                        </span>
                      )}
                      <span className="rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 text-[10px] font-bold">
                        {typeBadge}
                      </span>
                      {item.ref_number && (
                        <span className="font-mono text-[10px] text-slate-500">
                          {item.ref_number}
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-sm text-slate-900">{item.title}</p>
                    <p className="text-[11px] text-slate-500">
                      তারিখ: {item.issue_date} · প্রকাশক: {item.author_name || "অ্যাডমিন"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-2 font-bold">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDownloadItem(item)}
                    className="inline-flex items-center gap-1 text-cyan-700 hover:underline cursor-pointer"
                  >
                    <Download className="size-3.5" /> A4 JPEG (300 DPI)
                  </button>

                  {item.post_id && (
                    <Link
                      href={`/post/${item.post_id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                    >
                      <ExternalLink className="size-3.5" /> সংবাদ দেখুন
                    </Link>
                  )}

                  {isAdmin && (
                    <div className="ml-auto flex items-center gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleTogglePin(item)}
                        className="inline-flex items-center gap-1 text-amber-700 hover:underline cursor-pointer"
                      >
                        <Pin className="size-3.5" />
                        <span>{item.is_pinned ? "পিন সরান" : "পিন করুন"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline cursor-pointer"
                      >
                        <Pencil className="size-3.5" /> এডিট
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="size-3.5" /> মুছুন
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}

        {!loading && list.length === 0 && (
          <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">
            এখনো কোনো দাপ্তরিক পোস্ট প্রকাশিত হয়নি। উপরের ১-ক্লিক প্রিসেট ব্যবহার করে প্রথম পোস্ট তৈরি করুন।
          </div>
        )}
      </div>
    </div>
  )
}
