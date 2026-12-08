"use client"

import React, { useEffect, useMemo, useState } from "react"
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
} from "lucide-react"
import { uploadImage } from "@/lib/sb"
import { getSiteSettings, DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/site-settings"
import {
  OFFICIAL_POST_PRESETS,
  OFFICIAL_DESIGNS,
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
  type SignatoryMode,
} from "@/lib/official-posts"
import {
  OfficialPostCard,
  generateOfficialPostA4Jpeg,
  type OfficialCardDraft,
} from "@/components/portal/official-post-card"

const inp =
  "w-full border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 transition"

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
  const [list, setList] = useState<OfficialPostItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  const [editItem, setEditItem] = useState<OfficialPostItem | null>(null)
  const [showLivePreview, setShowLivePreview] = useState(true)

  // ফর্ম ফিল্ডসমূহ (ডিফল্ট প্রিসেট দিয়ে শুরু)
  const initPreset = OFFICIAL_POST_PRESETS[0]
  const [postType, setPostType] = useState<OfficialPostType>(initPreset.type)
  const [designId, setDesignId] = useState<OfficialDesignId>(initPreset.defaultDesign)
  const [title, setTitle] = useState(initPreset.defaultTitle)
  const [subtitle, setSubtitle] = useState(initPreset.defaultSubtitle)
  const [refNumber, setRefNumber] = useState(generateDefaultRefNumber())
  const [issueDate, setIssueDate] = useState(todayBanglaDate())
  const [body, setBody] = useState(initPreset.defaultBody)
  const [recipientName, setRecipientName] = useState("")
  const [recipientDesignation, setRecipientDesignation] = useState("")

  // ছবি (ফাইল অথবা সরাসরি লিংক)
  const [photoMode, setPhotoMode] = useState<"file" | "url">("file")
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoUrl, setPhotoUrl] = useState("")

  // স্বাক্ষর ও ব্র্যান্ডিং অপশন
  const [signatoryMode, setSignatoryMode] = useState<SignatoryMode>("both")
  const [customSigName, setCustomSigName] = useState("")
  const [customSigTitle, setCustomSigTitle] = useState("")
  const [showOrgLogo, setShowOrgLogo] = useState(true)
  const [showUnivLogo, setShowUnivLogo] = useState(true)
  const [showSeal, setShowSeal] = useState(true)
  const [showAddress, setShowAddress] = useState(true)
  const [isPinned, setIsPinned] = useState(false)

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
    const [cfg, items] = await Promise.all([
      getSiteSettings(),
      getOfficialPosts(true, token),
    ])
    setSettings(cfg)
    setList(items)
    setLoading(false)
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  function applyPreset(nextType: OfficialPostType) {
    const p = getOfficialPreset(nextType)
    setPostType(p.type)
    setDesignId(p.defaultDesign)
    setTitle(p.defaultTitle)
    setSubtitle(p.defaultSubtitle)
    setBody(p.defaultBody)
    if (!refNumber) setRefNumber(generateDefaultRefNumber())
    if (!issueDate) setIssueDate(todayBanglaDate())
  }

  function resetToNew() {
    setEditItem(null)
    applyPreset("press_release")
    setRefNumber(generateDefaultRefNumber())
    setIssueDate(todayBanglaDate())
    setRecipientName("")
    setRecipientDesignation("")
    setPhotoFile(null)
    setPhotoUrl("")
    setSignatoryMode("both")
    setCustomSigName("")
    setCustomSigTitle("")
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
    setDesignId(item.design_id)
    setTitle(item.title)
    setSubtitle(item.subtitle || "")
    setRefNumber(item.ref_number || "")
    setIssueDate(item.issue_date)
    setBody(item.body)
    setRecipientName(item.recipient_name || "")
    setRecipientDesignation(item.recipient_designation || "")
    setPhotoFile(null)
    setPhotoUrl(item.photo_url || "")
    setPhotoMode(item.photo_url ? "url" : "file")
    setSignatoryMode(item.signatory_mode || "both")
    setCustomSigName(item.custom_signatory_name || "")
    setCustomSigTitle(item.custom_signatory_title || "")
    setShowOrgLogo(item.show_org_logo !== false)
    setShowUnivLogo(item.show_univ_logo !== false)
    setShowSeal(item.show_seal !== false)
    setShowAddress(item.show_address !== false)
    setIsPinned(Boolean(item.is_pinned))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const liveDraft: OfficialCardDraft = {
    post_type: postType,
    design_id: designId,
    title: title || "শিরোনাম লিখুন",
    subtitle: subtitle || null,
    ref_number: refNumber || null,
    issue_date: issueDate || todayBanglaDate(),
    body: body || "",
    recipient_name: recipientName || null,
    recipient_designation: recipientDesignation || null,
    photo_url: photoFilePreview || photoUrl.trim() || null,
    card_image_url: null,
    signatory_mode: signatoryMode,
    custom_signatory_name: customSigName || null,
    custom_signatory_title: customSigTitle || null,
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
      })
      const cardImageUrl = await uploadImage(token, a4Blob)

      const payload: Omit<OfficialPostItem, "id" | "post_id" | "created_at" | "updated_at"> = {
        post_type: postType,
        design_id: designId,
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        ref_number: refNumber.trim() || null,
        issue_date: issueDate.trim() || todayBanglaDate(),
        body: body.trim(),
        recipient_name: recipientName.trim() || null,
        recipient_designation: recipientDesignation.trim() || null,
        photo_url: finalPhotoUrl,
        card_image_url: cardImageUrl,
        signatory_mode: signatoryMode,
        custom_signatory_name: customSigName.trim() || null,
        custom_signatory_title: customSigTitle.trim() || null,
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
      const blob = await generateOfficialPostA4Jpeg(item, settings, { quality: 0.96 })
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

  const activePreset = getOfficialPreset(postType)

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
              ১-ক্লিকে রেডিমেড প্রেস বিজ্ঞপ্তি, ব্রিফিং, বিবৃতি, অভিনন্দন ও সংবর্ধনা A4 কার্ড তৈরি ও হোমপেজে প্রকাশ করুন।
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
              মডারেটর প্যানেল: আপনি নতুন দাপ্তরিক পোস্ট তৈরি ও প্রকাশ করতে পারবেন; তবে পূর্বের পোস্ট এডিট, পিন বা ডিলিট শুধুমাত্র অ্যাডমিন করতে পারবেন।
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

        {/* ১. রেডিমেড টেমপ্লেট বাটন (১-ক্লিক ডিফল্ট সেটআপ) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-amber-600" />
            <span>১. ধরন ও রেডিমেড ডিফল্ট লেখা বাছাই করুন (১ ক্লিক):</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {OFFICIAL_POST_PRESETS.map((p) => {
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
        </div>

        {/* ২. কার্ডের ডিজাইন নির্বাচন (১টি ডিফল্ট সহ ৫টি ডিজাইন) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Palette className="size-3.5 text-cyan-700" />
            <span>২. A4 কার্ডের ডিজাইন বেছে নিন:</span>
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

        {/* ৩. স্মারক ও তারিখ */}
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

        {/* ৪. শিরোনাম ও মূল বক্তব্য */}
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

        {/* ৫. ছবি যুক্ত করা (সরাসরি ফাইল অথবা লিংক) */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              🖼️ কার্ডে ছবি যুক্ত করুন (ঐচ্ছিক — ফাইল অথবা লিংক):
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
            <div className="flex items-center gap-3 pt-1">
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
                }}
                className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
              >
                ✕ ছবি সরান
              </button>
            </div>
          )}
        </div>

        {/* ৬. স্বাক্ষর, লোগো, সিল ও পিন অপশন */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              স্বাক্ষরকারী (সাইট সেটিংসের স্বাক্ষর ও সিল ব্যবহার হবে):
            </label>
            <select
              className={inp}
              value={signatoryMode}
              onChange={(e) => setSignatoryMode(e.target.value as SignatoryMode)}
            >
              <option value="both">সভাপতি ও সাধারণ সম্পাদক (উভয়ের স্বাক্ষর)</option>
              <option value="president">শুধু সভাপতি</option>
              <option value="gs">শুধু সাধারণ সম্পাদক</option>
              <option value="custom">কাস্টম নাম ও পদবি</option>
              <option value="none">কোনো স্বাক্ষর নয়</option>
            </select>
          </div>

          {signatoryMode === "custom" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className={inp}
                placeholder="স্বাক্ষরকারীর নাম"
                value={customSigName}
                onChange={(e) => setCustomSigName(e.target.value)}
              />
              <input
                className={inp}
                placeholder="পদবি"
                value={customSigTitle}
                onChange={(e) => setCustomSigTitle(e.target.value)}
              />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold">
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

        {/* ৭. লাইভ A4 প্রিভিউ সুইচ ও প্রকাশ বাটন */}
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
            <span>👁️ লাইভ A4 প্রিভিউ (ডাউনলোডে 300 DPI JPEG হিসেবে পাবেন)</span>
          </div>
          <OfficialPostCard item={liveDraft} settings={settings} previewOnly />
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
            const preset = getOfficialPreset(item.post_type)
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
                        {preset.labelBn}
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

                  {/* শুধুমাত্র অ্যাডমিন এডিট, পিন ও ডিলিট করতে পারবেন */}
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
                        disabled={busy}
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline cursor-pointer"
                      >
                        <Pencil className="size-3.5" /> এডিট
                      </button>

                      <button
                        type="button"
                        disabled={busy}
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
