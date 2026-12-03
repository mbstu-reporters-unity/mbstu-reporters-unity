import { SB_URL, SB_KEY, uploadImage } from "./sb"

export const EMERGENCY_CONFIG_KEY = "site_emergency_services_v1"
export const IMGBB_CONFIG_KEY = "emergency_imgbb_api_key"

export const EMERGENCY_CATEGORIES = [
  "স্বাস্থ্য ও চিকিৎসা",
  "অ্যাম্বুলেন্স ও পরিবহন",
  "নিরাপত্তা ও প্রক্টরিয়াল টিম",
  "প্রযুক্তি ও আইসিটি সেবা",
  "ফায়ার সার্ভিস ও জরুরি উদ্ধার",
  "হল ও আবাসিক সেবা",
  "অন্যান্য জরুরি সেবা",
] as const

export const EMERGENCY_COVER_PRESETS = [
  { key: "from-rose-900 via-red-800 to-slate-900", label: "জরুরি লাল (Red)" },
  { key: "from-emerald-900 via-teal-800 to-slate-900", label: "চিকিৎসা সবুজ (Emerald)" },
  { key: "from-blue-900 via-indigo-900 to-slate-950", label: "প্রশাসনিক নীল (Royal Blue)" },
  { key: "from-amber-900 via-orange-800 to-slate-900", label: "সতর্কতা কমলা (Amber)" },
  { key: "from-cyan-900 via-sky-800 to-slate-900", label: "প্রযুক্তি সায়ান (Cyan)" },
] as const

export const EMERGENCY_EMOJI_PRESETS = [
  "🚑",
  "🏥",
  "🛡️",
  "💻",
  "🚒",
  "🚓",
  "📞",
  "🚌",
  "🩸",
  "🏛️",
] as const

export interface EmergencyServiceItem {
  id: string
  titleBn: string
  titleEn: string
  category: string
  descriptionBn: string
  phone: string
  phone_alt?: string
  email: string
  location?: string
  service_hours?: string
  website_url: string
  fb_url: string
  photo_url: string
  cover_url: string
  cover_gradient?: string
  icon_or_emoji: string
  sort_order: number
  is_active: boolean
  created_at: string
}

export const DEFAULT_EMERGENCY_SERVICES: EmergencyServiceItem[] = [
  {
    id: "em-ambulance",
    titleBn: "বিশ্ববিদ্যালয় অ্যাম্বুলেন্স সেবা",
    titleEn: "MBSTU Ambulance Service",
    category: "অ্যাম্বুলেন্স ও পরিবহন",
    descriptionBn: "জরুরি অসুস্থতা বা দুর্ঘটনায় রোগী পরিবহনের জন্য ২৪ ঘণ্টা অ্যাম্বুলেন্স সেবা।",
    phone: "+880 1700-000001",
    phone_alt: "",
    email: "",
    location: "মেডিকেল সেন্টার সংলগ্ন, মাভাবিপ্রবি",
    service_hours: "২৪ ঘণ্টা খোলা",
    website_url: "",
    fb_url: "",
    photo_url: "",
    cover_url: "",
    cover_gradient: "from-rose-900 via-red-800 to-slate-900",
    icon_or_emoji: "🚑",
    sort_order: 10,
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "em-medical",
    titleBn: "বিশ্ববিদ্যালয় মেডিকেল সেন্টার",
    titleEn: "MBSTU Medical Centre",
    category: "স্বাস্থ্য ও চিকিৎসা",
    descriptionBn: "শিক্ষক, শিক্ষার্থী ও কর্মকর্তা-কর্মচারীদের প্রাথমিক ও জরুরি চিকিৎসাসেবা।",
    phone: "+880 1700-000002",
    phone_alt: "",
    email: "medical@mbstu.ac.bd",
    location: "মেডিকেল সেন্টার ভবন, মাভাবিপ্রবি",
    service_hours: "সকাল ৯টা – বিকাল ৫টা (জরুরি ২৪ ঘণ্টা)",
    website_url: "https://mbstu.ac.bd",
    fb_url: "",
    photo_url: "",
    cover_url: "",
    cover_gradient: "from-emerald-900 via-teal-800 to-slate-900",
    icon_or_emoji: "🏥",
    sort_order: 20,
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "em-ict",
    titleBn: "আইসিটি সেল (ICT Cell)",
    titleEn: "ICT Cell, MBSTU",
    category: "প্রযুক্তি ও আইসিটি সেবা",
    descriptionBn: "ক্যাম্পাস ওয়াইফাই, প্রাতিষ্ঠানিক ইমেইল ও আইটি সংক্রান্ত জরুরি সহায়তা।",
    phone: "+880 1700-000003",
    phone_alt: "",
    email: "ict@mbstu.ac.bd",
    location: "আইসিটি ভবন, মাভাবিপ্রবি",
    service_hours: "রবি – বৃহঃ, সকাল ৯টা – বিকাল ৫টা",
    website_url: "https://mbstu.ac.bd",
    fb_url: "",
    photo_url: "",
    cover_url: "",
    cover_gradient: "from-cyan-900 via-sky-800 to-slate-900",
    icon_or_emoji: "💻",
    sort_order: 30,
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "em-proctor",
    titleBn: "প্রক্টর অফিস",
    titleEn: "Office of the Proctor",
    category: "নিরাপত্তা ও প্রক্টরিয়াল টিম",
    descriptionBn: "ক্যাম্পাসের নিরাপত্তা, শৃঙ্খলা এবং যেকোনো অনাকাঙ্ক্ষিত ঘটনায় তাৎক্ষণিক সহায়তা।",
    phone: "+880 1700-000004",
    phone_alt: "",
    email: "proctor@mbstu.ac.bd",
    location: "প্রশাসনিক ভবন, মাভাবিপ্রবি",
    service_hours: "জরুরি প্রয়োজনে ২৪ ঘণ্টা",
    website_url: "https://mbstu.ac.bd",
    fb_url: "",
    photo_url: "",
    cover_url: "",
    cover_gradient: "from-blue-900 via-indigo-900 to-slate-950",
    icon_or_emoji: "🛡️",
    sort_order: 40,
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "em-fire",
    titleBn: "ফায়ার সার্ভিস ও সিভিল ডিফেন্স",
    titleEn: "Fire Service & Civil Defence",
    category: "ফায়ার সার্ভিস ও জরুরি উদ্ধার",
    descriptionBn: "অগ্নিকাণ্ড ও যেকোনো বড় দুর্যোগে দ্রুত উদ্ধার সহায়তার জন্য টাঙ্গাইল ফায়ার সার্ভিস ও জাতীয় হটলাইন।",
    phone: "999",
    phone_alt: "0921-65199",
    email: "",
    location: "সদর, টাঙ্গাইল",
    service_hours: "২৪ ঘণ্টা খোলা",
    website_url: "",
    fb_url: "",
    photo_url: "",
    cover_url: "",
    cover_gradient: "from-amber-900 via-orange-800 to-slate-900",
    icon_or_emoji: "🚒",
    sort_order: 50,
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
  },
]

function hdr(token?: string, json = false): Record<string, string> {
  const h: Record<string, string> = { apikey: SB_KEY }
  h.Authorization = `Bearer ${token || SB_KEY}`
  if (json) h["Content-Type"] = "application/json"
  return h
}

/** Google Drive শেয়ার লিংককে অটোমেটিক ডাইরেক্ট ছবি লিংকে রূপান্তর করে (০ বাইট স্টোরেজ) */
export function normalizeImageInputUrl(raw?: string | null): string {
  const t = (raw || "").trim()
  if (!t) return ""

  // Google Drive: /file/d/FILE_ID/view বা ?id=FILE_ID
  const fileMatch = t.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i)
  const idParamMatch = t.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i)
  const driveId = fileMatch?.[1] || idParamMatch?.[1]
  if (driveId) {
    return `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200`
  }

  if (/^https?:\/\//i.test(t) || (t.startsWith("/") && !t.startsWith("//"))) {
    return t
  }
  return `https://${t}`
}

export function normalizeWebUrl(raw?: string | null): string {
  const t = (raw || "").trim()
  if (!t) return ""
  if (/^https?:\/\//i.test(t)) return t
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(t)) return ""
  return `https://${t}`
}

export async function getEmergencyServices(): Promise<EmergencyServiceItem[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${EMERGENCY_CONFIG_KEY}`,
      { headers: hdr(), cache: "no-store" }
    )
    if (!res.ok) return DEFAULT_EMERGENCY_SERVICES
    const rows: Array<{ value?: string }> = await res.json()
    if (!rows || rows.length === 0 || rows[0]?.value === undefined) {
      return DEFAULT_EMERGENCY_SERVICES
    }
    const parsed = JSON.parse(rows[0].value)
    return Array.isArray(parsed) ? parsed : DEFAULT_EMERGENCY_SERVICES
  } catch {
    return DEFAULT_EMERGENCY_SERVICES
  }
}

export async function saveEmergencyServices(
  token: string,
  items: EmergencyServiceItem[]
): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/app_config`, {
    method: "POST",
    headers: {
      ...hdr(token, true),
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      key: EMERGENCY_CONFIG_KEY,
      value: JSON.stringify(items),
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || err.msg || "জরুরি সেবা সংরক্ষণ করা যায়নি")
  }
}

export async function getImgbbApiKey(token?: string): Promise<string> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${IMGBB_CONFIG_KEY}`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return ""
    const rows: Array<{ value?: string }> = await res.json()
    return (rows[0]?.value || "").trim()
  } catch {
    return ""
  }
}

export async function saveImgbbApiKey(token: string, apiKey: string): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/app_config`, {
    method: "POST",
    headers: {
      ...hdr(token, true),
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      key: IMGBB_CONFIG_KEY,
      value: apiKey.trim(),
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || "ImgBB API Key সেভ করা যায়নি")
  }
}

/** মোবাইল থেকে নেওয়া ছবি আল্ট্রা-কম্প্রেসড WebP/JPEG এ রূপান্তর (সর্বোচ্চ ~২৫–৪৫ KB) */
async function compressImageForMobile(file: File, maxDim: number): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") {
    return file
  }
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(bmp.width * scale))
    canvas.height = Math.max(1, Math.round(bmp.height * scale))
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    if (typeof bmp.close === "function") bmp.close()

    const webpBlob = await new Promise<Blob | null>((res) =>
      canvas.toBlob((b) => res(b), "image/webp", 0.72)
    )
    if (webpBlob && webpBlob.type === "image/webp") {
      return webpBlob
    }

    const jpgBlob = await new Promise<Blob | null>((res) =>
      canvas.toBlob((b) => res(b), "image/jpeg", 0.76)
    )
    return jpgBlob || file
  } catch {
    return file
  }
}

/**
 * স্টোরেজ-সাশ্রয়ী আপলোডার:
 * ১. ImgBB Key থাকলে সরাসরি ফ্রি ImgBB-তে আপলোড হবে (Supabase-এ ০ বাইট খরচ)।
 * ২. না থাকলে আল্ট্রা-কম্প্রেসড WebP (~৩০ KB) হিসেবে Supabase-এ আপলোড হবে।
 */
export async function uploadEmergencyImage(
  token: string,
  file: File,
  kind: "logo" | "cover",
  imgbbApiKey?: string
): Promise<{ url: string; provider: "imgbb" | "supabase" }> {
  const maxDim = kind === "logo" ? 480 : 960
  const compressed = await compressImageForMobile(file, maxDim)
  const cleanKey = (imgbbApiKey || "").trim()

  if (cleanKey) {
    const fd = new FormData()
    fd.append("image", compressed, `${kind}-${Date.now()}.webp`)
    const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(cleanKey)}`, {
      method: "POST",
      body: fd,
    })
    const j = await res.json().catch(() => ({}))
    if (!res.ok || !j?.success || !j?.data?.url) {
      throw new Error(j?.error?.message || "ImgBB-তে ছবি আপলোড করা যায়নি (API Key যাচাই করুন)")
    }
    return { url: j.data.url as string, provider: "imgbb" }
  }

  const url = await uploadImage(token, compressed)
  return { url, provider: "supabase" }
}

/** সেবা ডিলিট বা ছবি বদলালে পুরোনো Supabase ফাইল মুছে ফেলা যাতে জায়গা খালি থাকে */
export async function deleteSupabaseStorageIfManaged(token: string, url?: string | null): Promise<void> {
  if (!url) return
  const marker = "/storage/v1/object/public/post-images/"
  const idx = url.indexOf(marker)
  if (idx === -1) return
  const objectPath = url.slice(idx + marker.length).split("?")[0]
  if (!objectPath) return

  await fetch(`${SB_URL}/storage/v1/object/post-images/${objectPath}`, {
    method: "DELETE",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` },
  }).catch(() => {})
}
