"use client"

import React, { useEffect, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  HardDrive,
  Image as ImageIcon,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_COVER_PRESETS,
  EMERGENCY_EMOJI_PRESETS,
  deleteSupabaseStorageIfManaged,
  getEmergencyServices,
  getImgbbApiKey,
  normalizeImageInputUrl,
  normalizeWebUrl,
  saveEmergencyServices,
  saveImgbbApiKey,
  uploadEmergencyImage,
  type EmergencyServiceItem,
} from "@/lib/emergency"

const inp =
  "w-full border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 transition"

export default function EmergencyManager({ token }: { token: string }) {
  const [list, setList] = useState<EmergencyServiceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)

  // স্টোরেজ সাশ্রয়ী ImgBB API Key
  const [showStorageTip, setShowStorageTip] = useState(false)
  const [imgbbKey, setImgbbKey] = useState("")
  const [savingKey, setSavingKey] = useState(false)

  // ফর্ম ফিল্ডসমূহ
  const [titleBn, setTitleBn] = useState("")
  const [titleEn, setTitleEn] = useState("")
  const [category, setCategory] = useState<string>(EMERGENCY_CATEGORIES[0])
  const [descriptionBn, setDescriptionBn] = useState("")
  const [phone, setPhone] = useState("")
  const [phoneAlt, setPhoneAlt] = useState("")
  const [email, setEmail] = useState("")
  const [location, setLocation] = useState("")
  const [serviceHours, setServiceHours] = useState("২৪ ঘণ্টা খোলা")
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [fbUrl, setFbUrl] = useState("")
  const [photoUrl, setPhotoUrl] = useState("")
  const [coverUrl, setCoverUrl] = useState("")
  const [coverGradient, setCoverGradient] = useState<string>(EMERGENCY_COVER_PRESETS[0].key)
  const [iconEmoji, setIconEmoji] = useState("🏥")
  const [isActive, setIsActive] = useState(true)

  const [uploadingField, setUploadingField] = useState<"logo" | "cover" | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  async function loadAll() {
    setLoading(true)
    const [items, key] = await Promise.all([
      getEmergencyServices(),
      getImgbbApiKey(token),
    ])
    setList(items)
    setImgbbKey(key)
    setLoading(false)
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  function notifyMenuUpdated() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("mbstu-emergency-updated"))
    }
  }

  function resetForm() {
    setEditId(null)
    setTitleBn("")
    setTitleEn("")
    setCategory(EMERGENCY_CATEGORIES[0])
    setDescriptionBn("")
    setPhone("")
    setPhoneAlt("")
    setEmail("")
    setLocation("")
    setServiceHours("২৪ ঘণ্টা খোলা")
    setWebsiteUrl("")
    setFbUrl("")
    setPhotoUrl("")
    setCoverUrl("")
    setCoverGradient(EMERGENCY_COVER_PRESETS[0].key)
    setIconEmoji("🏥")
    setIsActive(true)
  }

  function openNewForm() {
    resetForm()
    setFormOpen(true)
    setMsg("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function startEdit(item: EmergencyServiceItem) {
    setEditId(item.id)
    setTitleBn(item.titleBn || "")
    setTitleEn(item.titleEn || "")
    setCategory(item.category || EMERGENCY_CATEGORIES[0])
    setDescriptionBn(item.descriptionBn || "")
    setPhone(item.phone || "")
    setPhoneAlt(item.phone_alt || "")
    setEmail(item.email || "")
    setLocation(item.location || "")
    setServiceHours(item.service_hours || "")
    setWebsiteUrl(item.website_url || "")
    setFbUrl(item.fb_url || "")
    setPhotoUrl(item.photo_url || "")
    setCoverUrl(item.cover_url || "")
    setCoverGradient(item.cover_gradient || EMERGENCY_COVER_PRESETS[0].key)
    setIconEmoji(item.icon_or_emoji || "🏥")
    setIsActive(item.is_active !== false)
    setFormOpen(true)
    setMsg("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleSaveImgbbKey() {
    setSavingKey(true)
    setMsg("")
    try {
      await saveImgbbApiKey(token, imgbbKey)
      setMsg(
        imgbbKey.trim()
          ? "✅ ImgBB Key সেভ হয়েছে! এখন ছবি আপলোডে Supabase-এ ০ বাইট জায়গা খরচ হবে।"
          : "✅ ImgBB Key সরানো হয়েছে (ছবি আল্ট্রা-কম্প্রেসড WebP হয়ে সেভ হবে)।"
      )
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "Key সেভ করা যায়নি"))
    }
    setSavingKey(false)
  }

  async function handleUploadFile(file: File, kind: "logo" | "cover") {
    setUploadingField(kind)
    setMsg(
      imgbbKey.trim()
        ? "ছবি সংকুচিত করে ফ্রি ImgBB ক্লাউডে আপলোড হচ্ছে..."
        : "ছবি আল্ট্রা-কম্প্রেসড WebP (~৩০ KB) করে আপলোড হচ্ছে..."
    )
    try {
      const prevUrl = kind === "logo" ? photoUrl : coverUrl
      const res = await uploadEmergencyImage(token, file, kind, imgbbKey)
      if (prevUrl && prevUrl !== res.url) {
        await deleteSupabaseStorageIfManaged(token, prevUrl)
      }
      if (kind === "logo") setPhotoUrl(res.url)
      else setCoverUrl(res.url)
      setMsg(
        res.provider === "imgbb"
          ? "✅ ImgBB-তে আপলোড সম্পন্ন! (Supabase-এ ০ বাইট খরচ)"
          : "✅ আল্ট্রা-কম্প্রেসড WebP ছবি আপলোড সম্পন্ন!"
      )
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "ছবি আপলোড ব্যর্থ হয়েছে"))
    }
    setUploadingField(null)
  }

  async function handleSaveService() {
    if (!titleBn.trim() || !phone.trim()) {
      setMsg("❌ অনুগ্রহ করে সেবার বাংলা নাম এবং অন্তত একটি ফোন নম্বর লিখুন")
      return
    }

    setBusy(true)
    setMsg("")
    try {
      const existing = editId ? list.find((x) => x.id === editId) : null
      const nextItem: EmergencyServiceItem = {
        id: editId || `em-${Date.now()}`,
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim(),
        category: category.trim() || "জরুরি সেবা",
        descriptionBn: descriptionBn.trim(),
        phone: phone.trim(),
        phone_alt: phoneAlt.trim(),
        email: email.trim(),
        location: location.trim(),
        service_hours: serviceHours.trim(),
        website_url: normalizeWebUrl(websiteUrl),
        fb_url: normalizeWebUrl(fbUrl),
        photo_url: normalizeImageInputUrl(photoUrl),
        cover_url: normalizeImageInputUrl(coverUrl),
        cover_gradient: coverGradient || EMERGENCY_COVER_PRESETS[0].key,
        icon_or_emoji: iconEmoji.trim() || "🏥",
        sort_order: existing?.sort_order ?? (list.length ? Math.max(...list.map((x) => x.sort_order || 0)) + 10 : 10),
        is_active: isActive,
        created_at: existing?.created_at || new Date().toISOString(),
      }

      const updated = editId
        ? list.map((x) => (x.id === editId ? nextItem : x))
        : [...list, nextItem]

      await saveEmergencyServices(token, updated)
      setList(updated)
      notifyMenuUpdated()
      setFormOpen(false)
      resetForm()
      setMsg(editId ? "✅ জরুরি সেবার তথ্য আপডেট হয়েছে!" : "✅ নতুন জরুরি সেবা সফলভাবে যুক্ত হয়েছে!")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "সংরক্ষণ করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleToggleActive(item: EmergencyServiceItem) {
    setBusy(true)
    try {
      const updated = list.map((x) =>
        x.id === item.id ? { ...x, is_active: !(x.is_active !== false) } : x
      )
      await saveEmergencyServices(token, updated)
      setList(updated)
      notifyMenuUpdated()
      setMsg(item.is_active !== false ? "✅ সেবাটি লুকানো হয়েছে" : "✅ সেবাটি দৃশ্যমান করা হয়েছে")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "পরিবর্তন করা যায়নি"))
    }
    setBusy(false)
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir
    if (target < 0 || target >= list.length) return
    const copy = [...list]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    const reindexed = copy.map((item, i) => ({ ...item, sort_order: (i + 1) * 10 }))
    setList(reindexed)
    try {
      await saveEmergencyServices(token, reindexed)
      notifyMenuUpdated()
    } catch {
      await loadAll()
    }
  }

  async function handleDelete(item: EmergencyServiceItem) {
    if (!confirm(`"${item.titleBn}" জরুরি সেবাটি তালিকা থেকে মুছে ফেলতে চান?`)) return
    setBusy(true)
    try {
      await Promise.all([
        deleteSupabaseStorageIfManaged(token, item.photo_url),
        deleteSupabaseStorageIfManaged(token, item.cover_url),
      ])
      const updated = list.filter((x) => x.id !== item.id)
      await saveEmergencyServices(token, updated)
      setList(updated)
      notifyMenuUpdated()
      if (editId === item.id) {
        setFormOpen(false)
        resetForm()
      }
      setMsg("✅ জরুরি সেবা মুছে ফেলা হয়েছে")
    } catch (e: any) {
      setMsg("❌ " + (e?.message || "মুছতে সমস্যা হয়েছে"))
    }
    setBusy(false)
  }

  const normalizedPhotoPreview = normalizeImageInputUrl(photoUrl)
  const normalizedCoverPreview = normalizeImageInputUrl(coverUrl)

  return (
    <div className="space-y-4 text-slate-800">
      {/* হেডার ও + বাটন */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
              <ShieldAlert className="size-5 text-rose-600" />
              <span>জরুরি সেবা পরিচালনা ({list.length}টি)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              অ্যাম্বুলেন্স, মেডিকেল সেন্টার, আইসিটি সেল, প্রক্টর অফিস, ফায়ার সার্ভিস ও নতুন জরুরি সেবা যোগ বা পরিবর্তন করুন।
            </p>
          </div>

          <a
            href="/emergency"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            <span>লাইভ পেজ</span>
            <ExternalLink className="size-3.5" />
          </a>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openNewForm}
            className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow cursor-pointer transition active:scale-98"
          >
            <Plus className="size-4" />
            <span>নতুন জরুরি সেবা যোগ করুন</span>
          </button>

          <button
            type="button"
            onClick={() => setShowStorageTip((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-300 bg-cyan-50 hover:bg-cyan-100 text-cyan-900 px-3.5 py-2.5 text-xs font-bold cursor-pointer transition"
          >
            <HardDrive className="size-4 text-cyan-700" />
            <span>{imgbbKey ? "✓ জিরো-স্টোরেজ চালু" : "স্টোরেজ-সাশ্রয়ী সেটিং"}</span>
          </button>
        </div>

        {/* স্টোরেজ-সাশ্রয়ী সমাধান বক্স */}
        {showStorageTip && (
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 p-3.5 space-y-2.5 text-xs animate-in fade-in">
            <p className="font-bold text-cyan-950 flex items-center gap-1.5">
              <HardDrive className="size-4 text-cyan-700" />
              <span>Supabase স্টোরেজ বাঁচানোর আধুনিক সমাধান:</span>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700 leading-relaxed">
              <li>
                <b>১. Google Drive লিংক (০ বাইট):</b> যেকোনো ছবি Drive-এ রেখে <i>"Anyone with the link"</i> করে শেয়ার লিংক পেস্ট করলেই সরাসরি দেখাবে।
              </li>
              <li>
                <b>২. ফ্রি ImgBB API Key (০ বাইট — সবচেয়ে সহজ):</b> নিচে ফ্রি ImgBB API Key (
                <a
                  href="https://api.imgbb.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 underline font-bold"
                >
                  api.imgbb.com
                </a>
                ) সেভ করলে ফোন থেকে সরাসরি ছবি দিলেও তা ImgBB-তে যাবে, Supabase-এ একদমই জায়গা নেবে না।
              </li>
              <li>
                <b>৩. অটো আল্ট্রা-কম্প্রেস (Fallback):</b> উপরের কোনোটাই না থাকলে ছবি অটো ~৩০ KB WebP হয়ে সেভ হবে।
              </li>
            </ul>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                className={inp}
                placeholder="ঐচ্ছিক: আপনার ফ্রি ImgBB API Key এখানে পেস্ট করুন..."
                value={imgbbKey}
                onChange={(e) => setImgbbKey(e.target.value)}
              />
              <button
                type="button"
                disabled={savingKey}
                onClick={handleSaveImgbbKey}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white px-4 py-2 text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Save className="size-3.5" />
                <span>{savingKey ? "সেভ হচ্ছে..." : "Key সেভ"}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {msg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold text-center">
          {msg}
        </div>
      )}

      {/* নতুন যোগ / এডিট ফর্ম */}
      {formOpen && (
        <div className="bg-white rounded-2xl shadow-md border-2 border-rose-200 p-4 space-y-3.5 animate-in fade-in">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-bold text-sm sm:text-base text-slate-900">
              {editId ? "✏️ জরুরি সেবা সম্পাদনা" : "➕ নতুন জরুরি সেবা যুক্ত করুন"}
            </h4>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false)
                resetForm()
              }}
              className="inline-flex items-center gap-1 text-xs text-rose-600 font-bold cursor-pointer"
            >
              <X className="size-4" />
              <span>বন্ধ করুন</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                সেবার নাম (বাংলা) *
              </label>
              <input
                className={inp}
                placeholder="যেমন: অ্যাম্বুলেন্স সেবা / মেডিকেল সেন্টার"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Service Name (English)
              </label>
              <input
                className={inp}
                placeholder="e.g. Ambulance Service"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                সেবার ধরন / ক্যাটাগরি:
              </label>
              <select
                className={inp}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {EMERGENCY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                আইকন / ইমোজি (ছবি না দিলে এটি দেখাবে):
              </label>
              <div className="flex gap-1.5 items-center">
                <input
                  className={`${inp} w-16 text-center text-base`}
                  value={iconEmoji}
                  onChange={(e) => setIconEmoji(e.target.value)}
                />
                <div className="flex flex-wrap gap-1">
                  {EMERGENCY_EMOJI_PRESETS.slice(0, 6).map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setIconEmoji(em)}
                      className={`size-8 rounded-lg border text-sm cursor-pointer ${
                        iconEmoji === em ? "bg-rose-100 border-rose-500" : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ছবি (Logo / Photo) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ImageIcon className="size-4 text-cyan-700" />
                <span>১. সেবার ছবি বা লোগো (ঐচ্ছিক):</span>
              </span>

              <label className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer">
                <Upload className="size-3.5" />
                <span>{uploadingField === "logo" ? "আপলোড হচ্ছে..." : "ফোন থেকে ছবি"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingField !== null}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleUploadFile(f, "logo")
                    e.target.value = ""
                  }}
                />
              </label>
            </div>

            <input
              className={inp}
              placeholder="অথবা ছবির URL / Google Drive শেয়ার লিংক পেস্ট করুন (০ বাইট স্টোরেজ)..."
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
            />

            {normalizedPhotoPreview && (
              <div className="flex items-center gap-3 pt-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={normalizedPhotoPreview}
                  alt="Preview"
                  className="size-14 rounded-xl object-cover border bg-white"
                />
                <button
                  type="button"
                  onClick={() => setPhotoUrl("")}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  ✕ ছবি সরান
                </button>
              </div>
            )}
          </div>

          {/* কভার ছবি (Cover Photo) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ImageIcon className="size-4 text-indigo-700" />
                <span>২. কভার ছবি (Cover Photo — ঐচ্ছিক):</span>
              </span>

              <label className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer">
                <Upload className="size-3.5" />
                <span>{uploadingField === "cover" ? "আপলোড হচ্ছে..." : "ফোন থেকে কভার"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingField !== null}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleUploadFile(f, "cover")
                    e.target.value = ""
                  }}
                />
              </label>
            </div>

            <input
              className={inp}
              placeholder="অথবা কভার ছবির URL / Google Drive শেয়ার লিংক পেস্ট করুন..."
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
            />

            {normalizedCoverPreview ? (
              <div className="space-y-1.5 pt-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={normalizedCoverPreview}
                  alt="Cover Preview"
                  className="w-full h-28 rounded-xl object-cover border bg-white"
                />
                <button
                  type="button"
                  onClick={() => setCoverUrl("")}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  ✕ কভার ছবি সরান
                </button>
              </div>
            ) : (
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  কভার ছবি না দিলে রেডিমেড ব্যানার রঙ:
                </label>
                <select
                  className={inp}
                  value={coverGradient}
                  onChange={(e) => setCoverGradient(e.target.value)}
                >
                  {EMERGENCY_COVER_PRESETS.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* যোগাযোগের সকল তথ্য */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                <Phone className="size-3 text-emerald-700" />
                <span>জরুরি ফোন / হটলাইন *</span>
              </label>
              <input
                className={inp}
                type="tel"
                placeholder="যেমন: +880 17XXXXXXXX বা 999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                <Phone className="size-3 text-slate-500" />
                <span>বিকল্প ফোন নম্বর (ঐচ্ছিক)</span>
              </label>
              <input
                className={inp}
                type="tel"
                placeholder="দ্বিতীয় কোনো নম্বর থাকলে"
                value={phoneAlt}
                onChange={(e) => setPhoneAlt(e.target.value)}
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                <Mail className="size-3 text-cyan-700" />
                <span>ইমেইল (ঐচ্ছিক)</span>
              </label>
              <input
                className={inp}
                type="email"
                placeholder="example@mbstu.ac.bd"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                <Clock className="size-3 text-amber-700" />
                <span>সেবার সময়সূচি (ঐচ্ছিক)</span>
              </label>
              <input
                className={inp}
                placeholder="যেমন: ২৪ ঘণ্টা খোলা"
                value={serviceHours}
                onChange={(e) => setServiceHours(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
              <MapPin className="size-3 text-rose-600" />
              <span>দপ্তর / স্থান (ঐচ্ছিক)</span>
            </label>
            <input
              className={inp}
              placeholder="যেমন: প্রশাসনিক ভবন / মেডিকেল সেন্টার, মাভাবিপ্রবি"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          {/* ফেসবুক ও ওয়েবসাইট লিংক */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                <Globe className="size-3 text-blue-600" />
                <span>ফেসবুক পেজ / গ্রুপ লিংক (ঐচ্ছিক)</span>
              </label>
              <input
                className={inp}
                placeholder="https://facebook.com/..."
                value={fbUrl}
                onChange={(e) => setFbUrl(e.target.value)}
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1">
                <Globe className="size-3 text-cyan-700" />
                <span>অফিসিয়াল ওয়েবসাইট লিংক (ঐচ্ছিক)</span>
              </label>
              <input
                className={inp}
                placeholder="https://..."
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              সংক্ষিপ্ত বিবরণ (ঐচ্ছিক):
            </label>
            <textarea
              className={inp}
              rows={2}
              placeholder="সেবা সম্পর্কে গুরুত্বপূর্ণ তথ্য..."
              value={descriptionBn}
              onChange={(e) => setDescriptionBn(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="size-4 accent-rose-600"
            />
            <span>ওয়েবসাইট ও মেনুবারে এই সেবাটি দৃশ্যমান রাখুন</span>
          </label>

          <button
            type="button"
            disabled={busy || uploadingField !== null}
            onClick={handleSaveService}
            className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white py-3 font-bold text-sm shadow-md cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="size-4" />
            <span>
              {busy
                ? "সংরক্ষণ হচ্ছে..."
                : editId
                  ? "পরিবর্তন সেভ করুন"
                  : "নতুন জরুরি সেবা সেভ করুন"}
            </span>
          </button>
        </div>
      )}

      {/* বর্তমান জরুরি সেবাসমূহের তালিকা */}
      <div className="space-y-2.5">
        <h4 className="font-bold text-xs sm:text-sm text-slate-700 px-1">
          তালিকাভুক্ত জরুরি সেবাসমূহ ({list.length}টি)
        </h4>

        {loading && (
          <p className="bg-white rounded-2xl border p-6 text-center text-xs text-slate-500">
            লোড হচ্ছে...
          </p>
        )}

        {!loading &&
          list.map((item, idx) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border p-3.5 text-xs space-y-2.5 shadow-xs ${
                item.is_active === false ? "opacity-60 border-amber-300 bg-amber-50/30" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {item.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={normalizeImageInputUrl(item.photo_url)}
                      alt={item.titleBn}
                      className="size-12 rounded-xl object-cover border shrink-0 bg-slate-100"
                    />
                  ) : (
                    <span className="size-12 rounded-xl bg-rose-50 border border-rose-200 text-2xl flex items-center justify-center shrink-0">
                      {item.icon_or_emoji || "🏥"}
                    </span>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-sm text-slate-900 truncate">{item.titleBn}</p>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          item.is_active !== false
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {item.is_active !== false ? "সক্রিয়" : "লুকানো"}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-rose-700 mt-0.5">{item.phone}</p>
                    <p className="text-[10px] text-slate-500 truncate">{item.category}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 font-bold">
                <button
                  type="button"
                  disabled={idx === 0 || busy}
                  onClick={() => handleMove(idx, -1)}
                  className="p-1.5 rounded-lg border bg-slate-50 disabled:opacity-30 cursor-pointer"
                  title="উপরে নিন"
                >
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === list.length - 1 || busy}
                  onClick={() => handleMove(idx, 1)}
                  className="p-1.5 rounded-lg border bg-slate-50 disabled:opacity-30 cursor-pointer"
                  title="নিচে নিন"
                >
                  <ArrowDown className="size-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleActive(item)}
                  className="inline-flex items-center gap-1 text-amber-700 hover:underline px-2 cursor-pointer"
                >
                  {item.is_active !== false ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  <span>{item.is_active !== false ? "লুকান" : "দেখান"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="ml-auto inline-flex items-center gap-1 text-cyan-700 hover:underline px-2 cursor-pointer"
                >
                  <Pencil className="size-3.5" />
                  <span>এডিট</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  className="inline-flex items-center gap-1 text-rose-600 hover:underline px-2 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>মুছুন</span>
                </button>
              </div>
            </div>
          ))}

        {!loading && list.length === 0 && (
          <div className="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">
            এখনো কোনো জরুরি সেবা যুক্ত নেই। উপরের <b>"+ নতুন জরুরি সেবা যোগ করুন"</b> বাটনে চাপুন।
          </div>
        )}
      </div>
    </div>
  )
}
