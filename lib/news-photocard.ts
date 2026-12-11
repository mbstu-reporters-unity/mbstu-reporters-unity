import { SB_URL, SB_KEY, uploadImage, type Post } from "./sb"
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "./site-settings"
import { normalizeImageInputUrl } from "./emergency"

export type PhotocardAspect = "square" | "youtube"

export type PhotocardLayoutStyle =
  | "campus_teal"
  | "kalbela_classic"
  | "broadcast_crimson"
  | "politics_royal"
  | "economy_emerald"
  | "academic_indigo"
  | "sports_arena"
  | "culture_magazine"
  | "opinion_quote"
  | "factcheck_verdict"
  | "tech_cyber"
  | "islamic_ornate"
  | "club_spotlight"
  | "official_pad"
  | "fullbleed_overlay"
  | "minimal_framed"

export type PhotocardPhotoLayout =
  | "single"
  | "split_2"
  | "stack_2"
  | "inset_circle"
  | "collage_3"
  | "grid_4"

export interface PhotocardPhotoItem {
  id: string
  url: string
  zoom: number
  offsetX: number
  offsetY: number
}

export interface NewsPhotocardDesign {
  templateId: string
  layoutStyle: PhotocardLayoutStyle
  aspect: PhotocardAspect
  photoLayout: PhotocardPhotoLayout
  photos: PhotocardPhotoItem[]
  photoBorderRadius: number

  categoryText: string
  topTagText: string
  showTopTag: boolean

  headline: string
  subtitle: string
  authorLine: string
  authorRole: string
  dateText: string
  footerSiteText: string
  footerCtaText: string

  fontFamily: string
  headlineScale: number
  textAlign: "left" | "center" | "right"

  bgColor1: string
  bgColor2: string
  bgAngle: number
  headerFooterBg: string
  accentColor: string
  badgeBg: string
  badgeTextColor: string
  headlineColor: string
  highlightColor: string
  subtitleColor: string
  overlayOpacity: number
  borderColor: string
  borderWidth: number

  showOrgLogo: boolean
  showUnivLogo: boolean
  logoPosition: "top-left" | "top-right" | "top-center"
  showWatermark: boolean
  customOrgName?: string

  exportedUrl?: string | null
  updatedAt?: string
}

export interface PhotocardTemplatePreset {
  id: string
  nameBn: string
  descBn: string
  layoutStyle: PhotocardLayoutStyle
  photoLayout: PhotocardPhotoLayout
  sampleCategory: string
  topTagText: string
  showTopTag: boolean
  bgColor1: string
  bgColor2: string
  bgAngle: number
  headerFooterBg: string
  accentColor: string
  badgeBg: string
  badgeTextColor: string
  headlineColor: string
  highlightColor: string
  subtitleColor: string
  overlayOpacity: number
  borderColor: string
  borderWidth: number
  textAlign: "left" | "center" | "right"
  isCustom?: boolean
}

export const PHOTOCARD_FONTS = [
  {
    id: "solaiman",
    label: "সোলাইমান লিপি (সংবাদপত্র)",
    cssFont: "'SolaimanLipi', ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "noto_serif",
    label: "নোটো সেরিফ বাংলা (এডিটোরিয়াল)",
    cssFont: "'Noto Serif Bengali', Georgia, 'SolaimanLipi', serif",
  },
  {
    id: "hind_siliguri",
    label: "হিন্দ শিলিগুড়ি (আধুনিক টিভি)",
    cssFont: "'Hind Siliguri', 'SolaimanLipi', sans-serif",
  },
  {
    id: "kalpurush",
    label: "কালপুরুষ (ক্লাসিক বাংলা)",
    cssFont: "'Kalpurush', 'SolaimanLipi', sans-serif",
  },
  {
    id: "tiro_bangla",
    label: "তিরো বাংলা (উক্তি ও ফিচার)",
    cssFont: "'Tiro Bangla', 'SolaimanLipi', serif",
  },
] as const

export const PHOTOCARD_TEMPLATES: PhotocardTemplatePreset[] = [
  {
    id: "campus_teal",
    nameBn: "১. ক্যাম্পাস ও শিক্ষাঙ্গন (টিল প্রফেশনাল)",
    descBn: "MBSTURU ব্র্যান্ড টিল ও পরিচ্ছন্ন সাদা কার্ড",
    layoutStyle: "campus_teal",
    photoLayout: "single",
    sampleCategory: "ক্যাম্পাস ও শিক্ষাঙ্গন",
    topTagText: "ক্যাম্পাস আপডেট",
    showTopTag: false,
    bgColor1: "#ffffff",
    bgColor2: "#f0fdfa",
    bgAngle: 180,
    headerFooterBg: "#0b6e7d",
    accentColor: "#0b6e7d",
    badgeBg: "#0b6e7d",
    badgeTextColor: "#ffffff",
    headlineColor: "#0f172a",
    highlightColor: "#c8102e",
    subtitleColor: "#334155",
    overlayOpacity: 20,
    borderColor: "#0b6e7d",
    borderWidth: 6,
    textAlign: "center",
  },
  {
    id: "kalbela_classic",
    nameBn: "২. জাতীয় ও সারাদেশ (সংবাদপত্র ক্লাসিক)",
    descBn: "লাল-সাদা হাইলাইটসহ প্রচলিত বাংলা দৈনিকের ফটোকার্ড",
    layoutStyle: "kalbela_classic",
    photoLayout: "single",
    sampleCategory: "জাতীয়",
    topTagText: "এইমাত্র",
    showTopTag: false,
    bgColor1: "#ffffff",
    bgColor2: "#f8fafc",
    bgAngle: 180,
    headerFooterBg: "#111827",
    accentColor: "#c8102e",
    badgeBg: "#c8102e",
    badgeTextColor: "#ffffff",
    headlineColor: "#111827",
    highlightColor: "#c8102e",
    subtitleColor: "#475569",
    overlayOpacity: 15,
    borderColor: "#c8102e",
    borderWidth: 6,
    textAlign: "center",
  },
  {
    id: "broadcast_crimson",
    nameBn: "৩. বিশেষ সংবাদ ও ব্রেকিং (টিভি ব্রডকাস্ট)",
    descBn: "লাল ও গাঢ় নেভির ব্রেকিং টেলিভিশন লোয়ার-থার্ড কার্ড",
    layoutStyle: "broadcast_crimson",
    photoLayout: "single",
    sampleCategory: "বিশেষ সংবাদ",
    topTagText: "BREAKING NEWS",
    showTopTag: true,
    bgColor1: "#0f172a",
    bgColor2: "#1e1b4b",
    bgAngle: 135,
    headerFooterBg: "#b91c1c",
    accentColor: "#facc15",
    badgeBg: "#dc2626",
    badgeTextColor: "#ffffff",
    headlineColor: "#ffffff",
    highlightColor: "#fde047",
    subtitleColor: "#e2e8f0",
    overlayOpacity: 45,
    borderColor: "#dc2626",
    borderWidth: 6,
    textAlign: "left",
  },
  {
    id: "politics_royal",
    nameBn: "৪. রাজনীতি ও প্রশাসন (রয়েল নেভি-গোল্ড)",
    descBn: "প্রশাসনিক ও রাজনৈতিক সংবাদের গম্ভীর ও স্পষ্ট লেআউট",
    layoutStyle: "politics_royal",
    photoLayout: "single",
    sampleCategory: "রাজনীতি",
    topTagText: "গুরুত্বপূর্ণ",
    showTopTag: false,
    bgColor1: "#0b1540",
    bgColor2: "#172554",
    bgAngle: 145,
    headerFooterBg: "#070e2b",
    accentColor: "#f59e0b",
    badgeBg: "#f59e0b",
    badgeTextColor: "#0f172a",
    headlineColor: "#ffffff",
    highlightColor: "#fcd34d",
    subtitleColor: "#cbd5e1",
    overlayOpacity: 35,
    borderColor: "#f59e0b",
    borderWidth: 5,
    textAlign: "center",
  },
  {
    id: "economy_emerald",
    nameBn: "৫. অর্থনীতি, চাকরি ও স্কলারশিপ",
    descBn: "সবুজ-সোনালী কর্পোরেট ও ক্যারিয়ার ফটোকার্ড",
    layoutStyle: "economy_emerald",
    photoLayout: "single",
    sampleCategory: "চাকরি",
    topTagText: "ক্যারিয়ার আপডেট",
    showTopTag: true,
    bgColor1: "#ecfdf5",
    bgColor2: "#ffffff",
    bgAngle: 180,
    headerFooterBg: "#065f46",
    accentColor: "#059669",
    badgeBg: "#059669",
    badgeTextColor: "#ffffff",
    headlineColor: "#064e3b",
    highlightColor: "#b45309",
    subtitleColor: "#1e293b",
    overlayOpacity: 15,
    borderColor: "#059669",
    borderWidth: 6,
    textAlign: "left",
  },
  {
    id: "academic_indigo",
    nameBn: "৬. একাডেমিক ও গবেষণা",
    descBn: "গবেষণা ও শিক্ষাবিষয়ক আধুনিক ইন্ডিগো কার্ড",
    layoutStyle: "academic_indigo",
    photoLayout: "single",
    sampleCategory: "গবেষণা",
    topTagText: "গবেষণা ও শিক্ষা",
    showTopTag: true,
    bgColor1: "#1e1b4b",
    bgColor2: "#0f172a",
    bgAngle: 135,
    headerFooterBg: "#312e81",
    accentColor: "#38bdf8",
    badgeBg: "#0284c7",
    badgeTextColor: "#ffffff",
    headlineColor: "#ffffff",
    highlightColor: "#7dd3fc",
    subtitleColor: "#cbd5e1",
    overlayOpacity: 30,
    borderColor: "#38bdf8",
    borderWidth: 5,
    textAlign: "center",
  },
  {
    id: "sports_arena",
    nameBn: "৭. খেলাধুলা (স্পোর্টস অ্যারেনা)",
    descBn: "উদ্দীপনাময় ডার্ক ও গোল্ডেন-লাইম স্পোর্টস ফটোকার্ড",
    layoutStyle: "sports_arena",
    photoLayout: "single",
    sampleCategory: "খেলাধুলা",
    topTagText: "SPORTS UPDATE",
    showTopTag: true,
    bgColor1: "#090d16",
    bgColor2: "#111827",
    bgAngle: 135,
    headerFooterBg: "#15803d",
    accentColor: "#eab308",
    badgeBg: "#eab308",
    badgeTextColor: "#090d16",
    headlineColor: "#ffffff",
    highlightColor: "#4ade80",
    subtitleColor: "#e2e8f0",
    overlayOpacity: 40,
    borderColor: "#22c55e",
    borderWidth: 6,
    textAlign: "center",
  },
  {
    id: "culture_magazine",
    nameBn: "৮. বিনোদন, সংস্কৃতি ও লাইফস্টাইল",
    descBn: "রঙিন প্লাম-রোজ ম্যাগাজিন স্টাইল",
    layoutStyle: "culture_magazine",
    photoLayout: "single",
    sampleCategory: "সংস্কৃতি",
    topTagText: "লাইফ ও কালচার",
    showTopTag: false,
    bgColor1: "#4c0519",
    bgColor2: "#701a75",
    bgAngle: 135,
    headerFooterBg: "#881337",
    accentColor: "#fb7185",
    badgeBg: "#e11d48",
    badgeTextColor: "#ffffff",
    headlineColor: "#ffffff",
    highlightColor: "#fde047",
    subtitleColor: "#fce7f3",
    overlayOpacity: 45,
    borderColor: "#f43f5e",
    borderWidth: 5,
    textAlign: "center",
  },
  {
    id: "opinion_quote",
    nameBn: "৯. উক্তি, সাক্ষাৎকার ও সম্পাদকীয়",
    descBn: "বক্তার গোল/পোর্ট্রেট ছবিসহ বড় কোটেশন কার্ড",
    layoutStyle: "opinion_quote",
    photoLayout: "inset_circle",
    sampleCategory: "সম্পাদকীয় ও মতামত",
    topTagText: "মতামত ও সাক্ষাৎকার",
    showTopTag: true,
    bgColor1: "#faf6ee",
    bgColor2: "#f3ead8",
    bgAngle: 180,
    headerFooterBg: "#0b6e7d",
    accentColor: "#c8102e",
    badgeBg: "#0b6e7d",
    badgeTextColor: "#ffffff",
    headlineColor: "#111827",
    highlightColor: "#c8102e",
    subtitleColor: "#374151",
    overlayOpacity: 0,
    borderColor: "#0b6e7d",
    borderWidth: 6,
    textAlign: "left",
  },
  {
    id: "factcheck_verdict",
    nameBn: "১০. ফ্যাক্ট-চেক (যাচাইকৃত / গুজব)",
    descBn: "তথ্য-যাচাই ও গুজব প্রতিরোধে স্পষ্ট স্ট্যাম্প কার্ড",
    layoutStyle: "factcheck_verdict",
    photoLayout: "single",
    sampleCategory: "ফ্যাক্ট-চেক",
    topTagText: "ফ্যাক্ট-চেক • যাচাই",
    showTopTag: true,
    bgColor1: "#111827",
    bgColor2: "#1f2937",
    bgAngle: 160,
    headerFooterBg: "#991b1b",
    accentColor: "#f59e0b",
    badgeBg: "#dc2626",
    badgeTextColor: "#ffffff",
    headlineColor: "#ffffff",
    highlightColor: "#fbbf24",
    subtitleColor: "#e5e7eb",
    overlayOpacity: 35,
    borderColor: "#ef4444",
    borderWidth: 6,
    textAlign: "center",
  },
  {
    id: "tech_cyber",
    nameBn: "১১. বিজ্ঞান, প্রযুক্তি ও সোশ্যাল মিডিয়া",
    descBn: "আধুনিক সায়ান-নিয়ন ও ডার্ক টেক কার্ড",
    layoutStyle: "tech_cyber",
    photoLayout: "single",
    sampleCategory: "বিজ্ঞান ও প্রযুক্তি",
    topTagText: "TECH & SCIENCE",
    showTopTag: true,
    bgColor1: "#020617",
    bgColor2: "#082f49",
    bgAngle: 135,
    headerFooterBg: "#0369a1",
    accentColor: "#22d3ee",
    badgeBg: "#06b6d4",
    badgeTextColor: "#020617",
    headlineColor: "#f8fafc",
    highlightColor: "#22d3ee",
    subtitleColor: "#cbd5e1",
    overlayOpacity: 35,
    borderColor: "#22d3ee",
    borderWidth: 5,
    textAlign: "left",
  },
  {
    id: "islamic_ornate",
    nameBn: "১২. ইসলাম ও জীবন / নামাজ-সেহরি-ইফতার",
    descBn: "সোনালী ও পান্না-সবুজ ঐতিহ্যবাহী ইসলামিক ফ্রেম",
    layoutStyle: "islamic_ornate",
    photoLayout: "single",
    sampleCategory: "ইসলাম ও জীবন",
    topTagText: "ইসলাম ও জীবন",
    showTopTag: true,
    bgColor1: "#064e3b",
    bgColor2: "#022c22",
    bgAngle: 160,
    headerFooterBg: "#047857",
    accentColor: "#fbbf24",
    badgeBg: "#d97706",
    badgeTextColor: "#ffffff",
    headlineColor: "#fffbeb",
    highlightColor: "#fde047",
    subtitleColor: "#d1fae5",
    overlayOpacity: 25,
    borderColor: "#fbbf24",
    borderWidth: 6,
    textAlign: "center",
  },
  {
    id: "club_spotlight",
    nameBn: "১৩. ক্যাম্পাস ক্লাব, পরিবেশ ও সমস্যা",
    descBn: "সতেজ কমলা-টিল ক্যাম্পাস ও ক্লাব অ্যাক্টিভিটি কার্ড",
    layoutStyle: "club_spotlight",
    photoLayout: "single",
    sampleCategory: "ক্যাম্পাস ক্লাব",
    topTagText: "ক্যাম্পাস কার্যক্রম",
    showTopTag: false,
    bgColor1: "#ffffff",
    bgColor2: "#fff7ed",
    bgAngle: 180,
    headerFooterBg: "#0f766e",
    accentColor: "#ea580c",
    badgeBg: "#ea580c",
    badgeTextColor: "#ffffff",
    headlineColor: "#0f172a",
    highlightColor: "#0f766e",
    subtitleColor: "#334155",
    overlayOpacity: 15,
    borderColor: "#ea580c",
    borderWidth: 6,
    textAlign: "center",
  },
  {
    id: "official_pad",
    nameBn: "১৪. দাপ্তরিক ঘোষণা ও বিজ্ঞপ্তি",
    descBn: "প্রাতিষ্ঠানিক দ্বিস্তর বর্ডারসহ মার্জিত প্যাড ফটোকার্ড",
    layoutStyle: "official_pad",
    photoLayout: "single",
    sampleCategory: "দাপ্তরিক পোস্ট",
    topTagText: "দাপ্তরিক ঘোষণা",
    showTopTag: true,
    bgColor1: "#f8fafc",
    bgColor2: "#e2e8f0",
    bgAngle: 180,
    headerFooterBg: "#0b6e7d",
    accentColor: "#0b6e7d",
    badgeBg: "#0f172a",
    badgeTextColor: "#ffffff",
    headlineColor: "#0f172a",
    highlightColor: "#0b6e7d",
    subtitleColor: "#334155",
    overlayOpacity: 10,
    borderColor: "#0b6e7d",
    borderWidth: 7,
    textAlign: "center",
  },
  {
    id: "fullbleed_overlay",
    nameBn: "১৫. ফুল-ছবি ম্যাগাজিন ওভারলে",
    descBn: "পুরো কার্ড জুড়ে ছবি ও নিচে ডার্ক গ্রেডিয়েন্ট শিরোনাম",
    layoutStyle: "fullbleed_overlay",
    photoLayout: "single",
    sampleCategory: "ফিচার",
    topTagText: "বিশেষ প্রতিবেদন",
    showTopTag: false,
    bgColor1: "#020617",
    bgColor2: "#0f172a",
    bgAngle: 180,
    headerFooterBg: "#020617",
    accentColor: "#22d3ee",
    badgeBg: "#c8102e",
    badgeTextColor: "#ffffff",
    headlineColor: "#ffffff",
    highlightColor: "#fde047",
    subtitleColor: "#e2e8f0",
    overlayOpacity: 75,
    borderColor: "#ffffff",
    borderWidth: 3,
    textAlign: "left",
  },
  {
    id: "minimal_framed",
    nameBn: "১৬. মিনিমাল ব্রডশিট ফ্রেম",
    descBn: "সাদামাটা কিন্তু প্রিমিয়াম সংবাদপত্র পোলারয়েড ফ্রেম",
    layoutStyle: "minimal_framed",
    photoLayout: "single",
    sampleCategory: "বিশ্লেষণ",
    topTagText: "বিশ্লেষণ",
    showTopTag: false,
    bgColor1: "#ffffff",
    bgColor2: "#ffffff",
    bgAngle: 180,
    headerFooterBg: "#f8fafc",
    accentColor: "#111827",
    badgeBg: "#111827",
    badgeTextColor: "#ffffff",
    headlineColor: "#111827",
    highlightColor: "#0b6e7d",
    subtitleColor: "#4b5563",
    overlayOpacity: 10,
    borderColor: "#111827",
    borderWidth: 4,
    textAlign: "left",
  },
]

const CATEGORY_TO_TEMPLATE_ID: Array<{ pattern: RegExp; templateId: string }> = [
  { pattern: /দাপ্তরিক/i, templateId: "official_pad" },
  { pattern: /ফ্যাক্ট/i, templateId: "factcheck_verdict" },
  { pattern: /সম্পাদক|মতামত|সাক্ষাৎকার/i, templateId: "opinion_quote" },
  { pattern: /খেলা/i, templateId: "sports_arena" },
  { pattern: /বিনোদন|সংস্কৃতি|লাইফস্টাইল/i, templateId: "culture_magazine" },
  { pattern: /ইসলাম|নামাজ|সেহরি|ইফতার/i, templateId: "islamic_ornate" },
  { pattern: /বিজ্ঞান|প্রযুক্তি|সোশ্যাল/i, templateId: "tech_cyber" },
  { pattern: /গবেষণা|একাডেমিক|শিক্ষা(?!ঙ্গন)/i, templateId: "academic_indigo" },
  { pattern: /অর্থনীতি|চাকরি|স্কলারশিপ/i, templateId: "economy_emerald" },
  { pattern: /রাজনীতি|প্রশাসন|আইন|আদালত/i, templateId: "politics_royal" },
  { pattern: /বিশেষ সংবাদ|ব্রেকিং/i, templateId: "broadcast_crimson" },
  { pattern: /ক্লাব|পরিবেশ|সমস্যা/i, templateId: "club_spotlight" },
  { pattern: /ফিচার|বিশ্লেষণ/i, templateId: "fullbleed_overlay" },
  { pattern: /জাতীয়|সারাদেশ|আন্তর্জাতিক|পরিবহন/i, templateId: "kalbela_classic" },
  { pattern: /ক্যাম্পাস|শিক্ষাঙ্গন|প্রথম|শিক্ষার্থী/i, templateId: "campus_teal" },
]

export function resolveDefaultTemplateForCategory(
  category?: string | null,
  allTemplates: PhotocardTemplatePreset[] = PHOTOCARD_TEMPLATES
): PhotocardTemplatePreset {
  const cat = (category || "").normalize("NFC").trim()
  for (const rule of CATEGORY_TO_TEMPLATE_ID) {
    if (rule.pattern.test(cat)) {
      const found = allTemplates.find((t) => t.id === rule.templateId)
      if (found) return found
    }
  }
  return allTemplates[0] || PHOTOCARD_TEMPLATES[0]
}

export function todayPhotocardBanglaDate(iso?: string | null): string {
  const d = iso ? new Date(iso) : new Date()
  const safe = Number.isNaN(d.getTime()) ? new Date() : d
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(safe)
}

export function buildDefaultPhotocardDesign(params: {
  title?: string | null
  subtitle?: string | null
  category?: string | null
  author?: string | null
  date?: string | null
  imageUrls?: string[]
  aspect?: PhotocardAspect
  template?: PhotocardTemplatePreset
  settings?: SiteSettings
}): NewsPhotocardDesign {
  const tpl = params.template || resolveDefaultTemplateForCategory(params.category)
  const imgs = (params.imageUrls || []).filter((u) => Boolean(u && u.trim()))
  const photoItems: PhotocardPhotoItem[] = imgs.slice(0, 6).map((url, idx) => ({
    id: `ph_${idx}_${Date.now()}`,
    url: url.trim(),
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  }))

  let autoPhotoLayout: PhotocardPhotoLayout = tpl.photoLayout
  if (photoItems.length >= 4) autoPhotoLayout = "grid_4"
  else if (photoItems.length === 3) autoPhotoLayout = "collage_3"
  else if (photoItems.length === 2) {
    autoPhotoLayout = tpl.layoutStyle === "opinion_quote" ? "inset_circle" : "split_2"
  }

  return {
    templateId: tpl.id,
    layoutStyle: tpl.layoutStyle,
    aspect: params.aspect || "square",
    photoLayout: autoPhotoLayout,
    photos: photoItems,
    photoBorderRadius: 12,

    categoryText: (params.category || tpl.sampleCategory || "ক্যাম্পাস সংবাদ").trim(),
    topTagText: tpl.topTagText,
    showTopTag: tpl.showTopTag,

    headline: (params.title || "").trim() || "সংবাদের মূল শিরোনাম এখানে লিখুন",
    subtitle: (params.subtitle || "").trim(),
    authorLine: (params.author || "").trim() || params.settings?.behaviorAndPages.defaultAuthorName || "মাভাবিপ্রবি প্রতিনিধি",
    authorRole: "",
    dateText: todayPhotocardBanglaDate(params.date),
    footerSiteText: "mbsturu.me",
    footerCtaText: "বিস্তারিত কমেন্টে",

    fontFamily: PHOTOCARD_FONTS[0].cssFont,
    headlineScale: 1,
    textAlign: tpl.textAlign,

    bgColor1: tpl.bgColor1,
    bgColor2: tpl.bgColor2,
    bgAngle: tpl.bgAngle,
    headerFooterBg: tpl.headerFooterBg,
    accentColor: tpl.accentColor,
    badgeBg: tpl.badgeBg,
    badgeTextColor: tpl.badgeTextColor,
    headlineColor: tpl.headlineColor,
    highlightColor: tpl.highlightColor,
    subtitleColor: tpl.subtitleColor,
    overlayOpacity: tpl.overlayOpacity,
    borderColor: tpl.borderColor,
    borderWidth: tpl.borderWidth,

    showOrgLogo: true,
    showUnivLogo: false,
    logoPosition: "top-left",
    showWatermark: true,
    customOrgName: params.settings?.branding.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি",
  }
}

export function applyTemplateToPhotocardDesign(
  current: NewsPhotocardDesign,
  tpl: PhotocardTemplatePreset
): NewsPhotocardDesign {
  return {
    ...current,
    templateId: tpl.id,
    layoutStyle: tpl.layoutStyle,
    topTagText: tpl.topTagText,
    showTopTag: tpl.showTopTag,
    bgColor1: tpl.bgColor1,
    bgColor2: tpl.bgColor2,
    bgAngle: tpl.bgAngle,
    headerFooterBg: tpl.headerFooterBg,
    accentColor: tpl.accentColor,
    badgeBg: tpl.badgeBg,
    badgeTextColor: tpl.badgeTextColor,
    headlineColor: tpl.headlineColor,
    highlightColor: tpl.highlightColor,
    subtitleColor: tpl.subtitleColor,
    overlayOpacity: tpl.overlayOpacity,
    borderColor: tpl.borderColor,
    borderWidth: tpl.borderWidth,
    textAlign: tpl.textAlign,
  }
}

export interface HeadlineSegment {
  text: string
  highlight: boolean
}

/**
 * শিরোনামের ভেতরে *শব্দ* বা ==শব্দ== থাকলে সেটি হাইলাইট অংশ হিসেবে আলাদা করে
 */
export function parseHighlightedHeadline(raw: string): HeadlineSegment[] {
  if (!raw) return []
  const regex = /(\*[^*]+\*|==[^=]+==)/g
  const parts = raw.split(regex).filter(Boolean)
  return parts.map((part) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return { text: part.slice(1, -1), highlight: true }
    }
    if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      return { text: part.slice(2, -2), highlight: true }
    }
    return { text: part, highlight: false }
  })
}

/* =========================================================
   Supabase app_config ও LocalStorage এ এডিটেবল ডিজাইন সংরক্ষণ
   ========================================================= */

const DESIGNS_MAP_KEY = "news_photocard_designs_v1"
const CUSTOM_PRESETS_KEY = "news_photocard_custom_presets_v1"
const LOCAL_DESIGNS_CACHE_KEY = "mbstu_photocard_designs_local_v1"

function readLocalDesignsMap(): Record<string, NewsPhotocardDesign> {
  if (typeof window === "undefined") return {}
  try {
    const raw = localStorage.getItem(LOCAL_DESIGNS_CACHE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

function writeLocalDesign(postId: string, design: NewsPhotocardDesign) {
  if (typeof window === "undefined") return
  try {
    const map = readLocalDesignsMap()
    map[postId] = design
    localStorage.setItem(LOCAL_DESIGNS_CACHE_KEY, JSON.stringify(map))
  } catch {}
}

export async function getAllSavedPhotocardDesigns(
  token?: string
): Promise<Record<string, NewsPhotocardDesign>> {
  const localMap = readLocalDesignsMap()
  try {
    const headers: Record<string, string> = { apikey: SB_KEY }
    if (token) headers.Authorization = `Bearer ${token}`
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${DESIGNS_MAP_KEY}`,
      { headers, cache: "no-store" }
    )
    if (!res.ok) return localMap
    const rows: Array<{ value?: string }> = await res.json()
    if (!rows[0]?.value) return localMap
    const parsed = JSON.parse(rows[0].value)
    if (parsed && typeof parsed === "object") {
      return { ...localMap, ...parsed }
    }
    return localMap
  } catch {
    return localMap
  }
}

export async function getPostPhotocardDesign(
  postId: string,
  token?: string
): Promise<NewsPhotocardDesign | null> {
  if (!postId) return null
  const map = await getAllSavedPhotocardDesigns(token)
  return map[postId] || null
}

export async function uploadPendingPhotocardPhotos(
  token: string,
  design: NewsPhotocardDesign,
  pendingFiles: Map<string, File>,
  shrink: (f: File) => Promise<Blob>
): Promise<NewsPhotocardDesign> {
  if (pendingFiles.size === 0) return design
  const nextPhotos: PhotocardPhotoItem[] = []

  for (const photo of design.photos) {
    const file = pendingFiles.get(photo.id)
    if (file) {
      const shrunk = await shrink(file)
      const url = await uploadImage(token, shrunk)
      nextPhotos.push({ ...photo, url })
    } else {
      nextPhotos.push(photo)
    }
  }

  return { ...design, photos: nextPhotos }
}

export async function savePostPhotocardDesign(
  token: string,
  postId: string,
  design: NewsPhotocardDesign
): Promise<{ remoteSaved: boolean }> {
  const cleanDesign: NewsPhotocardDesign = {
    ...design,
    updatedAt: new Date().toISOString(),
  }
  writeLocalDesign(postId, cleanDesign)

  try {
    const map = await getAllSavedPhotocardDesigns(token)
    map[postId] = cleanDesign

    // ডাটাবেজে মাত্রাতিরিক্ত বড় না করতে সাম্প্রতিক ১৫০টি ডিজাইন রাখা
    const entries = Object.entries(map).slice(-150)
    const compactMap = Object.fromEntries(entries)

    const res = await fetch(`${SB_URL}/rest/v1/app_config`, {
      method: "POST",
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        key: DESIGNS_MAP_KEY,
        value: JSON.stringify(compactMap),
      }),
    })
    return { remoteSaved: res.ok }
  } catch {
    return { remoteSaved: false }
  }
}

export async function getCustomPhotocardPresets(): Promise<PhotocardTemplatePreset[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${CUSTOM_PRESETS_KEY}`,
      { headers: { apikey: SB_KEY }, cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: Array<{ value?: string }> = await res.json()
    if (!rows[0]?.value) return []
    const parsed = JSON.parse(rows[0].value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function saveCustomPhotocardPresets(
  token: string,
  presets: PhotocardTemplatePreset[]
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
      key: CUSTOM_PRESETS_KEY,
      value: JSON.stringify(presets),
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || "কাস্টম প্রিসেট সংরক্ষণ করা যায়নি")
  }
}

export function buildPhotocardDesignFromPost(
  post: Post,
  settings?: SiteSettings,
  aspect: PhotocardAspect = "square"
): NewsPhotocardDesign {
  const imgs: string[] = []
  if (post.image_url) imgs.push(post.image_url)
  return buildDefaultPhotocardDesign({
    title: post.title,
    subtitle: post.heading || post.summary || "",
    category: post.category,
    author: post.author,
    date: post.created_at,
    imageUrls: imgs,
    aspect,
    settings,
  })
}

/* =========================================================
   হাই-রেজোলিউশন Canvas এক্সপোর্ট ইঞ্জিন (1080×1080 & 1920×1080)
   ========================================================= */

function withCacheBust(url: string): string {
  const sep = url.includes("?") ? "&" : "?"
  return `${url}${sep}_cb=${Date.now()}`
}

function loadImgEl(src: string, useCors: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    let done = false
    const finish = (val: HTMLImageElement | null) => {
      if (done) return
      done = true
      resolve(val)
    }
    const timer = setTimeout(() => finish(null), 5000)
    const img = new Image()
    if (useCors) img.crossOrigin = "anonymous"
    img.onload = () => {
      clearTimeout(timer)
      finish(img)
    }
    img.onerror = () => {
      clearTimeout(timer)
      finish(null)
    }
    img.src = src
  })
}

async function fetchImgAsDataUrl(src: string, mode: RequestMode): Promise<HTMLImageElement | null> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    const res = await fetch(src, { mode, cache: "no-store", signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) return null
    const blob = await res.blob()
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : "")
      reader.onerror = () => resolve("")
      reader.readAsDataURL(blob)
    })
    if (!dataUrl) return null
    return await loadImgEl(dataUrl, false)
  } catch {
    return null
  }
}

async function loadSafeCanvasImg(rawSrc?: string | null): Promise<HTMLImageElement | null> {
  const clean = (rawSrc || "").trim()
  if (!clean) return null
  if (clean.startsWith("data:") || clean.startsWith("blob:")) {
    return loadImgEl(clean, false)
  }
  const normalized = normalizeImageInputUrl(clean)
  if (normalized.startsWith("/")) {
    const el = await loadImgEl(withCacheBust(normalized), false)
    if (el) return el
    return fetchImgAsDataUrl(withCacheBust(normalized), "same-origin")
  }
  const direct = await fetchImgAsDataUrl(withCacheBust(normalized), "cors")
  if (direct) return direct
  if (/^https:\/\//i.test(normalized)) {
    return fetchImgAsDataUrl(`/api/card-image?url=${encodeURIComponent(normalized)}`, "same-origin")
  }
  return null
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  photo: PhotocardPhotoItem,
  radius: number
) {
  ctx.save()
  drawRoundedRectPath(ctx, x, y, w, h, radius)
  ctx.clip()

  const baseScale = Math.max(w / img.width, h / img.height)
  const finalScale = baseScale * (photo.zoom || 1)
  const dw = img.width * finalScale
  const dh = img.height * finalScale
  const dx = x + (w - dw) / 2 + ((photo.offsetX || 0) / 100) * w
  const dy = y + (h - dh) / 2 + ((photo.offsetY || 0) / 100) * h
  ctx.drawImage(img, dx, dy, dw, dh)
  ctx.restore()
}

function drawMultiPhotoGrid(
  ctx: CanvasRenderingContext2D,
  loadedImgs: Array<{ photo: PhotocardPhotoItem; img: HTMLImageElement }>,
  x: number,
  y: number,
  w: number,
  h: number,
  layout: PhotocardPhotoLayout,
  radius: number,
  borderColor: string
) {
  if (loadedImgs.length === 0) return
  const gap = 8

  if (layout === "inset_circle" && loadedImgs.length >= 2) {
    drawCoverPhoto(ctx, loadedImgs[0].img, x, y, w, h, loadedImgs[0].photo, radius)
    const circleSize = Math.round(Math.min(w, h) * 0.44)
    const cx = x + w - circleSize / 2 - 20
    const cy = y + h - circleSize / 2 - 20
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, circleSize / 2 + 5, 0, Math.PI * 2)
    ctx.fillStyle = "#ffffff"
    ctx.fill()
    ctx.strokeStyle = borderColor
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.restore()
    drawCoverPhoto(
      ctx,
      loadedImgs[1].img,
      cx - circleSize / 2,
      cy - circleSize / 2,
      circleSize,
      circleSize,
      loadedImgs[1].photo,
      circleSize / 2
    )
    return
  }

  if ((layout === "split_2" || (layout !== "single" && loadedImgs.length === 2)) && loadedImgs.length >= 2) {
    const colW = (w - gap) / 2
    drawCoverPhoto(ctx, loadedImgs[0].img, x, y, colW, h, loadedImgs[0].photo, radius)
    drawCoverPhoto(ctx, loadedImgs[1].img, x + colW + gap, y, colW, h, loadedImgs[1].photo, radius)
    return
  }

  if (layout === "stack_2" && loadedImgs.length >= 2) {
    const rowH = (h - gap) / 2
    drawCoverPhoto(ctx, loadedImgs[0].img, x, y, w, rowH, loadedImgs[0].photo, radius)
    drawCoverPhoto(ctx, loadedImgs[1].img, x, y + rowH + gap, w, rowH, loadedImgs[1].photo, radius)
    return
  }

  if ((layout === "collage_3" || loadedImgs.length === 3) && loadedImgs.length >= 3) {
    const leftW = w * 0.58 - gap / 2
    const rightW = w - leftW - gap
    const rowH = (h - gap) / 2
    drawCoverPhoto(ctx, loadedImgs[0].img, x, y, leftW, h, loadedImgs[0].photo, radius)
    drawCoverPhoto(ctx, loadedImgs[1].img, x + leftW + gap, y, rightW, rowH, loadedImgs[1].photo, radius)
    drawCoverPhoto(ctx, loadedImgs[2].img, x + leftW + gap, y + rowH + gap, rightW, rowH, loadedImgs[2].photo, radius)
    return
  }

  if ((layout === "grid_4" || loadedImgs.length >= 4) && loadedImgs.length >= 4) {
    const colW = (w - gap) / 2
    const rowH = (h - gap) / 2
    drawCoverPhoto(ctx, loadedImgs[0].img, x, y, colW, rowH, loadedImgs[0].photo, radius)
    drawCoverPhoto(ctx, loadedImgs[1].img, x + colW + gap, y, colW, rowH, loadedImgs[1].photo, radius)
    drawCoverPhoto(ctx, loadedImgs[2].img, x, y + rowH + gap, colW, rowH, loadedImgs[2].photo, radius)
    drawCoverPhoto(ctx, loadedImgs[3].img, x + colW + gap, y + rowH + gap, colW, rowH, loadedImgs[3].photo, radius)
    return
  }

  drawCoverPhoto(ctx, loadedImgs[0].img, x, y, w, h, loadedImgs[0].photo, radius)
}

function drawHighlightedWrappedText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  x: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
  fontFamily: string,
  normalColor: string,
  highlightColor: string,
  align: "left" | "center" | "right",
  maxLines = 4
): number {
  const segments = parseHighlightedHeadline(rawText)
  type Token = { text: string; highlight: boolean }
  const words: Token[] = []

  for (const seg of segments) {
    const splitWords = seg.text.split(/(\s+)/)
    for (const w of splitWords) {
      if (w) words.push({ text: w, highlight: seg.highlight })
    }
  }

  ctx.font = `bold ${fontSize}px ${fontFamily}`
  const lines: Token[][] = []
  let currentLine: Token[] = []
  let currentWidth = 0

  for (const tok of words) {
    const isSpace = /^\s+$/.test(tok.text)
    if (isSpace && currentLine.length === 0) continue
    const tw = ctx.measureText(tok.text).width
    if (currentWidth + tw > maxWidth && currentLine.length > 0 && !isSpace) {
      lines.push(currentLine)
      currentLine = [tok]
      currentWidth = tw
      if (lines.length >= maxLines) break
    } else {
      currentLine.push(tok)
      currentWidth += tw
    }
  }
  if (currentLine.length > 0 && lines.length < maxLines) {
    lines.push(currentLine)
  }

  let y = startY
  ctx.textBaseline = "top"
  for (const line of lines) {
    const trimmed = [...line]
    while (trimmed.length > 0 && /^\s+$/.test(trimmed[trimmed.length - 1].text)) {
      trimmed.pop()
    }
    const lineW = trimmed.reduce((acc, t) => acc + ctx.measureText(t.text).width, 0)
    let curX =
      align === "center"
        ? x + (maxWidth - lineW) / 2
        : align === "right"
          ? x + maxWidth - lineW
          : x

    ctx.textAlign = "left"
    for (const t of trimmed) {
      ctx.fillStyle = t.highlight ? highlightColor : normalColor
      ctx.fillText(t.text, curX, y)
      curX += ctx.measureText(t.text).width
    }
    y += lineHeight
  }

  return y
}

function drawSimpleWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
  fontWeight: string,
  fontFamily: string,
  color: string,
  align: "left" | "center" | "right",
  maxLines = 3
): number {
  if (!text.trim()) return startY
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`
  ctx.fillStyle = color
  ctx.textBaseline = "top"

  const rawWords = text.trim().split(/\s+/)
  const lines: string[] = []
  let line = ""

  for (const w of rawWords) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
      if (lines.length >= maxLines) break
    } else {
      line = test
    }
  }
  if (line && lines.length < maxLines) lines.push(line)

  const anchorX =
    align === "center" ? x + maxWidth / 2 : align === "right" ? x + maxWidth : x
  ctx.textAlign = align

  let y = startY
  for (const l of lines) {
    ctx.fillText(l, anchorX, y)
    y += lineHeight
  }
  return y
}

function drawLogoBadgeOnCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  borderColor: string
) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x + size / 2, y + size / 2, size / 2 + 4, 0, Math.PI * 2)
  ctx.fillStyle = "#ffffff"
  ctx.fill()
  ctx.strokeStyle = borderColor
  ctx.lineWidth = 3
  ctx.stroke()

  const pad = 6
  const inner = size - pad * 2
  const r = Math.min(inner / img.width, inner / img.height)
  const dw = img.width * r
  const dh = img.height * r
  ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh)
  ctx.restore()
}

export async function exportNewsPhotocardBlob(
  design: NewsPhotocardDesign,
  settings: SiteSettings = DEFAULT_SITE_SETTINGS,
  options?: { format?: "image/png" | "image/jpeg"; quality?: number }
): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready.catch(() => {})
  }

  const isYoutube = design.aspect === "youtube"
  const W = isYoutube ? 1920 : 1080
  const H = 1080

  const b = settings.branding
  const orgLogoUrl = b.orgLogoUrl || "/logo.png"
  const univLogoUrl = b.univLogoUrl || ""

  const [orgLogoImg, univLogoImg, ...photoImgs] = await Promise.all([
    design.showOrgLogo ? loadSafeCanvasImg(orgLogoUrl) : Promise.resolve(null),
    design.showUnivLogo && univLogoUrl ? loadSafeCanvasImg(univLogoUrl) : Promise.resolve(null),
    ...design.photos.slice(0, 4).map((p) => loadSafeCanvasImg(p.url)),
  ])

  const loadedPhotos: Array<{ photo: PhotocardPhotoItem; img: HTMLImageElement }> = []
  design.photos.slice(0, 4).forEach((photo, idx) => {
    const img = photoImgs[idx]
    if (img) loadedPhotos.push({ photo, img })
  })

  const render = (withExternalImages: boolean): HTMLCanvasElement => {
    const canvas = document.createElement("canvas")
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext("2d")!
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"

    // ১. ব্যাকগ্রাউন্ড গ্রেডিয়েন্ট
    const rad = ((design.bgAngle ?? 180) * Math.PI) / 180
    const gx = Math.cos(rad) * W * 0.5
    const gy = Math.sin(rad) * H * 0.5
    const grad = ctx.createLinearGradient(W / 2 - gx, H / 2 - gy, W / 2 + gx, H / 2 + gy)
    grad.addColorStop(0, design.bgColor1 || "#ffffff")
    grad.addColorStop(1, design.bgColor2 || design.bgColor1 || "#ffffff")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    // ২. ওয়াটারমার্ক
    if (withExternalImages && design.showWatermark && orgLogoImg) {
      ctx.save()
      ctx.globalAlpha = 0.055
      const wmSize = Math.round(Math.min(W, H) * 0.45)
      ctx.drawImage(orgLogoImg, (W - wmSize) / 2, (H - wmSize) / 2, wmSize, wmSize)
      ctx.restore()
    }

    const pad = isYoutube ? 56 : 44
    const footerH = isYoutube ? 86 : 80
    const scale = design.headlineScale || 1
    const isFullBleed = design.layoutStyle === "fullbleed_overlay"
    const isQuote = design.layoutStyle === "opinion_quote"

    // ৩. ফুল-ব্লিড ম্যাগাজিন লেআউট
    if (isFullBleed && withExternalImages && loadedPhotos.length > 0) {
      drawMultiPhotoGrid(
        ctx,
        loadedPhotos,
        0,
        0,
        W,
        H - footerH,
        design.photoLayout,
        0,
        design.borderColor
      )
      const ov = ctx.createLinearGradient(0, H * 0.25, 0, H - footerH)
      ov.addColorStop(0, "rgba(2, 6, 23, 0.08)")
      ov.addColorStop(0.5, `rgba(2, 6, 23, ${(design.overlayOpacity || 75) / 140})`)
      ov.addColorStop(1, `rgba(2, 6, 23, Math.min(0.95, ${(design.overlayOpacity || 75) / 100 + 0.15}))`)
      ctx.fillStyle = ov
      ctx.fillRect(0, 0, W, H - footerH)
    } else if (isYoutube) {
      // ইউটিউব (১৬:৯) প্রফেশনাল স্প্লিট লেআউট: ডানপাশে ছবি (বা বামে), বিপরীত পাশে লেখা
      const splitX = Math.round(W * 0.48)
      const imgX = pad
      const imgY = pad + 88
      const imgW = splitX - pad - 24
      const imgH = H - footerH - imgY - 28

      if (withExternalImages && loadedPhotos.length > 0) {
        drawMultiPhotoGrid(
          ctx,
          loadedPhotos,
          imgX,
          imgY,
          imgW,
          imgH,
          design.photoLayout,
          design.photoBorderRadius || 16,
          design.accentColor
        )
        if (design.overlayOpacity > 0) {
          ctx.save()
          drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, design.photoBorderRadius || 16)
          ctx.clip()
          ctx.fillStyle = `rgba(0,0,0,${Math.min(0.85, design.overlayOpacity / 220)})`
          ctx.fillRect(imgX, imgY, imgW, imgH)
          ctx.restore()
        }
      }

      const textX = loadedPhotos.length > 0 ? splitX + 20 : pad
      const textW = loadedPhotos.length > 0 ? W - textX - pad : W - pad * 2
      let curY = pad + 100

      // ক্যাটাগরি ব্যাজ + টপ ট্যাগ
      ctx.font = `bold 32px ${design.fontFamily}`
      const catW = ctx.measureText(design.categoryText).width + 52
      ctx.fillStyle = design.badgeBg
      drawRoundedRectPath(ctx, textX, curY, catW, 54, 12)
      ctx.fill()
      ctx.fillStyle = design.badgeTextColor
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(design.categoryText, textX + catW / 2, curY + 28)

      if (design.showTopTag && design.topTagText.trim()) {
        ctx.font = `bold 26px ${design.fontFamily}`
        const tagW = ctx.measureText(design.topTagText).width + 40
        ctx.fillStyle = design.accentColor
        drawRoundedRectPath(ctx, textX + catW + 14, curY + 4, tagW, 46, 10)
        ctx.fill()
        ctx.fillStyle = "#ffffff"
        ctx.fillText(design.topTagText, textX + catW + 14 + tagW / 2, curY + 28)
      }

      curY += 86

      if (isQuote) {
        ctx.font = `bold 90px Georgia, serif`
        ctx.fillStyle = design.accentColor
        ctx.textAlign = "left"
        ctx.textBaseline = "top"
        ctx.fillText("“", textX, curY - 22)
        curY += 50
      }

      const headFont = Math.round(64 * scale)
      curY = drawHighlightedWrappedText(
        ctx,
        design.headline,
        textX,
        curY,
        textW,
        headFont,
        Math.round(headFont * 1.28),
        design.fontFamily,
        design.headlineColor,
        design.highlightColor,
        design.textAlign,
        4
      )

      if (design.subtitle.trim()) {
        curY += 18
        drawSimpleWrappedText(
          ctx,
          design.subtitle,
          textX,
          curY,
          textW,
          32,
          44,
          "600",
          design.fontFamily,
          design.subtitleColor,
          design.textAlign,
          3
        )
      }
    } else if (isQuote && !isFullBleed) {
      // স্কয়ার (১:১) উক্তি / সাক্ষাৎকার / মতামত স্পেশাল কার্ড
      let curY = pad + 110
      const contentW = W - pad * 2

      // ক্যাটাগরি ব্যাজ
      ctx.font = `bold 28px ${design.fontFamily}`
      const catW = ctx.measureText(design.categoryText).width + 52
      ctx.fillStyle = design.badgeBg
      drawRoundedRectPath(ctx, (W - catW) / 2, curY, catW, 48, 24)
      ctx.fill()
      ctx.fillStyle = design.badgeTextColor
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(design.categoryText, W / 2, curY + 25)
      curY += 72

      // বক্তার গোল/ফ্রেম ছবি
      if (withExternalImages && loadedPhotos.length > 0) {
        const pSize = 290
        drawMultiPhotoGrid(
          ctx,
          loadedPhotos,
          (W - pSize) / 2,
          curY,
          pSize,
          pSize,
          loadedPhotos.length > 1 ? design.photoLayout : "single",
          loadedPhotos.length === 1 ? pSize / 2 : 16,
          design.accentColor
        )
        ctx.strokeStyle = design.accentColor
        ctx.lineWidth = 6
        if (loadedPhotos.length === 1) {
          ctx.beginPath()
          ctx.arc(W / 2, curY + pSize / 2, pSize / 2 + 4, 0, Math.PI * 2)
          ctx.stroke()
        }
        curY += pSize + 28
      }

      ctx.font = `bold 78px Georgia, serif`
      ctx.fillStyle = design.accentColor
      ctx.textAlign = "center"
      ctx.textBaseline = "top"
      ctx.fillText("“", W / 2, curY - 18)
      curY += 44

      const headFont = Math.round(48 * scale)
      curY = drawHighlightedWrappedText(
        ctx,
        design.headline,
        pad,
        curY,
        contentW,
        headFont,
        Math.round(headFont * 1.3),
        design.fontFamily,
        design.headlineColor,
        design.highlightColor,
        "center",
        4
      )

      if (design.authorLine.trim()) {
        curY += 16
        drawSimpleWrappedText(
          ctx,
          `— ${design.authorLine}${design.authorRole ? ` (${design.authorRole})` : ""}`,
          pad,
          curY,
          contentW,
          28,
          36,
          "bold",
          design.fontFamily,
          design.accentColor,
          "center",
          1
        )
      }
    }

    // ৪. স্ট্যান্ডার্ড স্কয়ার (১:১) কার্ড (যখন ইউটিউব, ফুল-ব্লিড বা কোট নয়)
    if (!isYoutube && !isFullBleed && !isQuote) {
      const contentW = W - pad * 2
      const imgY = pad + 92
      const hasSub = Boolean(design.subtitle.trim())
      const imgH = loadedPhotos.length > 0 ? (hasSub ? 450 : 510) : 0

      if (withExternalImages && loadedPhotos.length > 0) {
        drawMultiPhotoGrid(
          ctx,
          loadedPhotos,
          pad,
          imgY,
          contentW,
          imgH,
          design.photoLayout,
          design.photoBorderRadius || 16,
          design.accentColor
        )
        if (design.overlayOpacity > 0) {
          ctx.save()
          drawRoundedRectPath(ctx, pad, imgY, contentW, imgH, design.photoBorderRadius || 16)
          ctx.clip()
          ctx.fillStyle = `rgba(0,0,0,${Math.min(0.85, design.overlayOpacity / 240)})`
          ctx.fillRect(pad, imgY, contentW, imgH)
          ctx.restore()
        }
      }

      let curY = loadedPhotos.length > 0 ? imgY + imgH + 26 : pad + 140

      // ক্যাটাগরি ব্যাজ
      ctx.font = `bold 28px ${design.fontFamily}`
      const catW = ctx.measureText(design.categoryText).width + 50
      const catX =
        design.textAlign === "center"
          ? (W - catW) / 2
          : design.textAlign === "right"
            ? W - pad - catW
            : pad
      ctx.fillStyle = design.badgeBg
      drawRoundedRectPath(ctx, catX, curY, catW, 46, 10)
      ctx.fill()
      ctx.fillStyle = design.badgeTextColor
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(design.categoryText, catX + catW / 2, curY + 24)
      curY += 68

      const headFont = Math.round(50 * scale)
      curY = drawHighlightedWrappedText(
        ctx,
        design.headline,
        pad,
        curY,
        contentW,
        headFont,
        Math.round(headFont * 1.28),
        design.fontFamily,
        design.headlineColor,
        design.highlightColor,
        design.textAlign,
        3
      )

      if (hasSub) {
        curY += 14
        drawSimpleWrappedText(
          ctx,
          design.subtitle,
          pad,
          curY,
          contentW,
          26,
          36,
          "600",
          design.fontFamily,
          design.subtitleColor,
          design.textAlign,
          2
        )
      }
    }

    // ফুল-ব্লিড স্কয়ার/ইউটিউব টেক্সট ওভারলে
    if (isFullBleed) {
      const contentW = W - pad * 2
      let curY = H - footerH - (design.subtitle.trim() ? 310 : 240)
      ctx.font = `bold 28px ${design.fontFamily}`
      const catW = ctx.measureText(design.categoryText).width + 50
      ctx.fillStyle = design.badgeBg
      drawRoundedRectPath(ctx, pad, curY, catW, 46, 10)
      ctx.fill()
      ctx.fillStyle = design.badgeTextColor
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(design.categoryText, pad + catW / 2, curY + 24)
      curY += 66

      const headFont = Math.round(52 * scale)
      curY = drawHighlightedWrappedText(
        ctx,
        design.headline,
        pad,
        curY,
        contentW,
        headFont,
        Math.round(headFont * 1.26),
        design.fontFamily,
        design.headlineColor,
        design.highlightColor,
        design.textAlign,
        3
      )
      if (design.subtitle.trim()) {
        curY += 12
        drawSimpleWrappedText(
          ctx,
          design.subtitle,
          pad,
          curY,
          contentW,
          26,
          34,
          "600",
          design.fontFamily,
          design.subtitleColor,
          design.textAlign,
          2
        )
      }
    }

    // ৫. টপ ব্র্যান্ডিং ও লোগো বার
    const logoSize = 68
    const topY = 26
    const orgTitle = design.customOrgName || b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"

    if (design.logoPosition === "top-center") {
      if (withExternalImages && design.showOrgLogo && orgLogoImg) {
        drawLogoBadgeOnCanvas(ctx, orgLogoImg, W / 2 - logoSize / 2, topY, logoSize, design.accentColor)
      }
    } else if (design.logoPosition === "top-right") {
      if (withExternalImages && design.showOrgLogo && orgLogoImg) {
        drawLogoBadgeOnCanvas(ctx, orgLogoImg, W - pad - logoSize, topY, logoSize, design.accentColor)
      }
      ctx.fillStyle = isFullBleed ? "#ffffff" : design.headlineColor
      ctx.font = `bold 28px ${design.fontFamily}`
      ctx.textAlign = "right"
      ctx.textBaseline = "middle"
      ctx.fillText(orgTitle, W - pad - (design.showOrgLogo ? logoSize + 18 : 0), topY + logoSize / 2)
    } else {
      if (withExternalImages && design.showOrgLogo && orgLogoImg) {
        drawLogoBadgeOnCanvas(ctx, orgLogoImg, pad, topY, logoSize, design.accentColor)
      }
      ctx.fillStyle = isFullBleed ? "#ffffff" : design.headlineColor
      ctx.font = `bold 28px ${design.fontFamily}`
      ctx.textAlign = "left"
      ctx.textBaseline = "middle"
      ctx.fillText(orgTitle, pad + (design.showOrgLogo ? logoSize + 18 : 0), topY + logoSize / 2)

      if (withExternalImages && design.showUnivLogo && univLogoImg) {
        drawLogoBadgeOnCanvas(ctx, univLogoImg, W - pad - logoSize, topY, logoSize, design.borderColor)
      }
    }

    if (design.showTopTag && design.topTagText.trim() && !isYoutube) {
      ctx.font = `bold 22px ${design.fontFamily}`
      const tw = ctx.measureText(design.topTagText).width + 36
      const tx = design.logoPosition === "top-right" ? pad : W - pad - tw - (design.showUnivLogo ? logoSize + 16 : 0)
      ctx.fillStyle = design.accentColor
      drawRoundedRectPath(ctx, tx, topY + 14, tw, 40, 20)
      ctx.fill()
      ctx.fillStyle = "#ffffff"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(design.topTagText, tx + tw / 2, topY + 35)
    }

    // ৬. নিচের ফুটার বার (তারিখ | ওয়েবসাইট | বিস্তারিত কমেন্টে)
    ctx.fillStyle = design.headerFooterBg
    ctx.fillRect(0, H - footerH, W, footerH)

    ctx.fillStyle = design.accentColor
    ctx.fillRect(0, H - footerH, W, 5)

    ctx.font = `bold 24px ${design.fontFamily}`
    ctx.fillStyle = "#ffffff"
    ctx.textBaseline = "middle"
    const fy = H - footerH / 2 + 2

    ctx.textAlign = "left"
    ctx.fillText(design.dateText || todayPhotocardBanglaDate(), pad, fy)

    ctx.textAlign = "center"
    ctx.fillStyle = "#fde047"
    ctx.fillText(design.footerSiteText || "mbsturu.me", W / 2, fy)

    ctx.textAlign = "right"
    ctx.fillStyle = "#ffffff"
    ctx.fillText(design.footerCtaText || "বিস্তারিত কমেন্টে", W - pad, fy)

    // ৭. আউটার বর্ডার
    if (design.borderWidth > 0) {
      ctx.strokeStyle = design.borderColor
      ctx.lineWidth = design.borderWidth * 2
      ctx.strokeRect(
        design.borderWidth,
        design.borderWidth,
        W - design.borderWidth * 2,
        H - design.borderWidth * 2
      )
    }

    return canvas
  }

  const format = options?.format || "image/jpeg"
  const quality = options?.quality ?? 0.94

  const toBlob = (c: HTMLCanvasElement) =>
    new Promise<Blob>((resolve, reject) => {
      c.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("ফটোকার্ড ইমেজ তৈরি করা যায়নি"))),
        format,
        format === "image/jpeg" ? quality : undefined
      )
    })

  try {
    return await toBlob(render(true))
  } catch {
    return await toBlob(render(false))
  }
}
