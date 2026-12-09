import { SB_URL, SB_KEY, createPostReturningId, deletePost } from "./sb"

export type OfficialPostType = string

export type OfficialDesignId =
  | "classic_pad"
  | "royal_blue"
  | "emerald_gold"
  | "crimson_briefing"
  | "minimal_cream"

export type OfficialLayoutId =
  | "band_pad"
  | "classic_seal_ruled"
  | "corner_crest_frame"
  | "modern_sidebar_press"
  | "split_banner_ribbon"
  | "top_bottom_accent_bar"
  | "arch_crest_certificate"
  | "minimal_editorial_grid"

export type SignatoryMode = "both" | "president" | "gs" | "custom" | "none"

export interface OfficialPostItem {
  id: string
  post_id: string | null
  post_type: OfficialPostType
  design_id: OfficialDesignId
  layout_id?: OfficialLayoutId
  font_family?: string
  photo_caption?: string | null
  custom_type_id?: string | null
  custom_type_label?: string | null
  custom_badge_text?: string | null
  title: string
  subtitle: string | null
  ref_number: string | null
  issue_date: string
  body: string
  recipient_name: string | null
  recipient_designation: string | null
  photo_url: string | null
  card_image_url: string | null
  signatory_mode: SignatoryMode
  custom_signatory_name: string | null
  custom_signatory_title: string | null
  custom_signatory_signature?: string | null
  president_name_override?: string | null
  president_title_override?: string | null
  president_signature_override?: string | null
  gs_name_override?: string | null
  gs_title_override?: string | null
  gs_signature_override?: string | null
  show_org_logo: boolean
  show_univ_logo: boolean
  show_seal: boolean
  show_address: boolean
  is_pinned: boolean
  is_active: boolean
  author_id: string | null
  author_name: string | null
  created_at: string
  updated_at: string
}

export interface OfficialPreset {
  type: string
  labelBn: string
  labelEn: string
  badgeText: string
  defaultDesign: OfficialDesignId
  defaultLayout?: OfficialLayoutId
  defaultFont?: string
  defaultTitle: string
  defaultSubtitle: string
  defaultBody: string
  showRecipientFields: boolean
  recipientPlaceholder: string
  isCustom?: boolean
}

export interface OfficialLayoutTheme {
  id: OfficialLayoutId
  nameBn: string
  descBn: string
}

export interface OfficialFontOption {
  id: string
  labelBn: string
  cssFont: string
}

export interface OfficialPostMetaExtra {
  layout_id?: OfficialLayoutId
  font_family?: string
  photo_caption?: string | null
  custom_type_id?: string | null
  custom_type_label?: string | null
  custom_badge_text?: string | null
  custom_signatory_signature?: string | null
  president_name_override?: string | null
  president_title_override?: string | null
  president_signature_override?: string | null
  gs_name_override?: string | null
  gs_title_override?: string | null
  gs_signature_override?: string | null
}

export const OFFICIAL_LAYOUTS: OfficialLayoutTheme[] = [
  {
    id: "band_pad",
    nameBn: "১. ক্লাসিক হেডার ব্যান্ড (বিদ্যমান)",
    descBn: "পুরো প্রস্থের রঙিন হেডার, দুই পাশে লোগো ও দ্বিস্তর বর্ডার",
  },
  {
    id: "classic_seal_ruled",
    nameBn: "২. প্রাতিষ্ঠানিক ডাবল-রুল ও কেন্দ্রীয় লোগো",
    descBn: "সাদা হেডারে কেন্দ্রীয় লোগো, ডাবল ডিভাইডার ও বাম মার্জিন স্ট্রিপ",
  },
  {
    id: "corner_crest_frame",
    nameBn: "৩. রাজকীয় কর্নার-বর্ডার ও সনদ ফ্রেম",
    descBn: "চার কোণায় L-আকৃতির কর্নার ব্র্যাকেট ও প্রাতিষ্ঠানিক স্মারক লেআউট",
  },
  {
    id: "modern_sidebar_press",
    nameBn: "৪. আধুনিক সাইড-স্পাইন ও প্রেস প্যাড",
    descBn: "বাম পাশে গাঢ় রঙিন স্পাইন, আধুনিক হেডার ব্লক ও পরিচ্ছন্ন ফুটার",
  },
  {
    id: "split_banner_ribbon",
    nameBn: "৫. ডুয়াল-টোন স্প্লিট ব্যানার ও রিবন প্যাড (নতুন)",
    descBn: "বামে রঙিন ব্র্যান্ড প্যানেল ও ডানে যোগাযোগ কার্ডসহ রিবন লেআউট",
  },
  {
    id: "top_bottom_accent_bar",
    nameBn: "৬. টপ-বটম সলিড বার ও বুলেটিন প্যাড (নতুন)",
    descBn: "উপরে ও নিচে শক্তিশালী রঙিন বার, দুই পাশে লোগো ও পরিচ্ছন্ন মেটা সারি",
  },
  {
    id: "arch_crest_certificate",
    nameBn: "৭. আর্চ-ক্রেস্ট ও বক্সড স্মারক প্যাড (নতুন)",
    descBn: "শীর্ষে খিলান-শৈলীর ক্রেস্ট হেডার ও মূল বক্তব্য ঘিরে মার্জিত বর্ডার বক্স",
  },
  {
    id: "minimal_editorial_grid",
    nameBn: "৮. মিনিমাল নিউজরুম ও গ্রিড হেডার প্যাড (নতুন)",
    descBn: "বামে বড় শিরোনাম, ডানে জোড়া লোগো ও বক্স-আকৃতির স্মারক-তারিখ গ্রিড",
  },
]

export const OFFICIAL_FONTS: OfficialFontOption[] = [
  {
    id: "solaiman",
    labelBn: "১. সোলাইমান লিপি (ডিফল্ট বাংলা)",
    cssFont: "'SolaimanLipi', ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "noto_serif",
    labelBn: "২. নোটো সেরিফ বাংলা (প্রাতিষ্ঠানিক)",
    cssFont: "'Noto Serif Bengali', Georgia, 'SolaimanLipi', serif",
  },
  {
    id: "hind_siliguri",
    labelBn: "৩. হিন্দ শিলিগুড়ি (আধুনিক)",
    cssFont: "'Hind Siliguri', 'SolaimanLipi', sans-serif",
  },
  {
    id: "kalpurush",
    labelBn: "৪. কালপুরুষ (দাপ্তরিক)",
    cssFont: "'Kalpurush', 'SolaimanLipi', sans-serif",
  },
  {
    id: "tiro_bangla",
    labelBn: "৫. তিরো বাংলা (স্মারক ও সনদ)",
    cssFont: "'Tiro Bangla', 'SolaimanLipi', serif",
  },
  {
    id: "system_sans",
    labelBn: "৬. ক্লিন স্যান্স (বাংলা ও ইংরেজি)",
    cssFont: "ui-sans-serif, system-ui, -apple-system, 'SolaimanLipi', sans-serif",
  },
]

export const OFFICIAL_POST_PRESETS: OfficialPreset[] = [
  {
    type: "press_release",
    labelBn: "প্রেস বিজ্ঞপ্তি",
    labelEn: "Press Release",
    badgeText: "প্রেস বিজ্ঞপ্তি • PRESS RELEASE",
    defaultDesign: "classic_pad",
    defaultLayout: "band_pad",
    defaultFont: OFFICIAL_FONTS[0].cssFont,
    defaultTitle: "মাভাবিপ্রবি রিপোর্টার্স ইউনিটির আনুষ্ঠানিক প্রেস বিজ্ঞপ্তি",
    defaultSubtitle: "সকল গণমাধ্যম ও সংশ্লিষ্ট সকলের অবগতির জন্য",
    defaultBody:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটির (মাভাবিপ্রবি রিপোর্টার্স ইউনিটি) পক্ষ থেকে সংশ্লিষ্ট সকলের অবগতির জন্য জানানো যাচ্ছে যে, বিশ্ববিদ্যালয়ের চলমান বিষয়াবলি নিয়ে আমাদের অবস্থান ও সিদ্ধান্ত আনুষ্ঠানিকভাবে প্রকাশ করা হলো।\n\nআমরা সর্বদা বস্তুনিষ্ঠ, সত্যনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা চর্চায় অঙ্গীকারবদ্ধ।",
    showRecipientFields: false,
    recipientPlaceholder: "",
  },
  {
    type: "press_briefing",
    labelBn: "প্রেস ব্রিফিং",
    labelEn: "Press Briefing",
    badgeText: "প্রেস ব্রিফিং • PRESS BRIEFING",
    defaultDesign: "crimson_briefing",
    defaultLayout: "modern_sidebar_press",
    defaultFont: OFFICIAL_FONTS[0].cssFont,
    defaultTitle: "জরুরি প্রেস ব্রিফিং আহ্বান সংক্রান্ত বিজ্ঞপ্তি",
    defaultSubtitle: "ক্যাম্পাসের সাম্প্রতিক পরিস্থিতি ও সাংবাদিকদের করণীয়",
    defaultBody:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটির পক্ষ থেকে জানানো যাচ্ছে যে, আগামীকাল সকাল ১১:০০ ঘটিকায় সংগঠনের কার্যালয়ে এক জরুরি প্রেস ব্রিফিংয়ের আয়োজন করা হয়েছে।\n\nউক্ত প্রেস ব্রিফিংয়ে বিশ্ববিদ্যালয়ে কর্মরত সকল গণমাধ্যম প্রতিনিধি ও সংশ্লিষ্ট সদস্যদের যথাসময়ে উপস্থিত থাকার জন্য অনুরোধ জানানো হলো।",
    showRecipientFields: false,
    recipientPlaceholder: "",
  },
  {
    type: "statement",
    labelBn: "বিবৃতি / প্রতিবাদলিপি",
    labelEn: "Official Statement",
    badgeText: "আনুষ্ঠানিক বিবৃতি • STATEMENT",
    defaultDesign: "minimal_cream",
    defaultLayout: "classic_seal_ruled",
    defaultFont: OFFICIAL_FONTS[0].cssFont,
    defaultTitle: "সাম্প্রতিক ঘটনায় মাভাবিপ্রবি রিপোর্টার্স ইউনিটির আনুষ্ঠানিক বিবৃতি",
    defaultSubtitle: "সত্য ও ন্যায়ের পক্ষে দৃঢ় অবস্থান",
    defaultBody:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ে সম্প্রতি সংঘটিত অনাকাঙ্ক্ষিত ঘটনার তীব্র নিন্দা ও প্রতিবাদ জানাচ্ছে মাভাবিপ্রবি রিপোর্টার্স ইউনিটি।\n\nস্বাধীন ও নিরাপদ ক্যাম্পাস সাংবাদিকতার পরিবেশ নিশ্চিত করতে বিশ্ববিদ্যালয় প্রশাসনের প্রতি দ্রুত ও কার্যকর পদক্ষেপ গ্রহণের আহ্বান জানানো হচ্ছে।",
    showRecipientFields: false,
    recipientPlaceholder: "",
  },
  {
    type: "congratulation",
    labelBn: "অভিনন্দন কার্ড",
    labelEn: "Congratulation Card",
    badgeText: "অভিনন্দন বার্তা • CONGRATULATIONS",
    defaultDesign: "emerald_gold",
    defaultLayout: "corner_crest_frame",
    defaultFont: OFFICIAL_FONTS[0].cssFont,
    defaultTitle: "আন্তরিক শুভেচ্ছা ও প্রাণঢালা অভিনন্দন",
    defaultSubtitle: "অসামান্য সাফল্য ও গৌরবময় অর্জনে মাভাবিপ্রবি রিপোর্টার্স ইউনিটির পক্ষ থেকে অভিনন্দন",
    defaultBody:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের গৌরব বৃদ্ধি করায় আপনাকে মাভাবিপ্রবি রিপোর্টার্স ইউনিটির পক্ষ থেকে জানাই আন্তরিক শুভেচ্ছা ও অভিনন্দন।\n\nআপনার আগামী দিনের পথচলা আরও সফল ও সাফল্যমণ্ডিত হোক—এই কামনা করি।",
    showRecipientFields: true,
    recipientPlaceholder: "যাঁকে অভিনন্দন জানানো হচ্ছে তাঁর নাম",
  },
  {
    type: "reception",
    labelBn: "সংবর্ধনা কার্ড",
    labelEn: "Reception Card",
    badgeText: "সংবর্ধনা • FELICITATION",
    defaultDesign: "emerald_gold",
    defaultLayout: "corner_crest_frame",
    defaultFont: OFFICIAL_FONTS[0].cssFont,
    defaultTitle: "শ্রদ্ধা, ভালোবাসা ও আন্তরিক সংবর্ধনা",
    defaultSubtitle: "বরেণ্য অতিথি ও গুণীজনের সম্মানে বিশেষ সংবর্ধনা স্মারক",
    defaultBody:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটির পক্ষ থেকে আপনার শুভাগমন ও অমূল্য অবদানের স্বীকৃতিস্বরূপ জানাই আন্তরিক সংবর্ধনা ও শ্রদ্ধাঞ্জলি।\n\nআপনার দিকনির্দেশনা ও অনুপ্রেরণা আমাদের ক্যাম্পাস সাংবাদিকতার পথচলাকে আরও সমৃদ্ধ করবে।",
    showRecipientFields: true,
    recipientPlaceholder: "সংবর্ধিত অতিথির পূর্ণ নাম",
  },
  {
    type: "greeting",
    labelBn: "অভিবাদন / শুভেচ্ছা",
    labelEn: "Greetings",
    badgeText: "শুভেচ্ছা ও অভিবাদন • GREETINGS",
    defaultDesign: "royal_blue",
    defaultLayout: "band_pad",
    defaultFont: OFFICIAL_FONTS[0].cssFont,
    defaultTitle: "আন্তরিক শুভেচ্ছা ও অভিবাদন",
    defaultSubtitle: "মাভাবিপ্রবি পরিবার ও দেশবাসীর প্রতি শুভেচ্ছা বার্তা",
    defaultBody:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটির পক্ষ থেকে বিশ্ববিদ্যালয়ের সকল শিক্ষক, শিক্ষার্থী, কর্মকর্তা-কর্মচারী ও শুভানুধ্যায়ীদের জানাই আন্তরিক শুভেচ্ছা ও অভিবাদন।\n\nসকলের জীবন হোক আনন্দময়, নিরাপদ ও কল্যাণকর।",
    showRecipientFields: true,
    recipientPlaceholder: "সম্বোধন বা উপলক্ষ (ঐচ্ছিক)",
  },
  {
    type: "condolence",
    labelBn: "শোকবার্তা / ঘোষণা",
    labelEn: "Condolence / Notice",
    badgeText: "শোকবার্তা • CONDOLENCE",
    defaultDesign: "classic_pad",
    defaultLayout: "classic_seal_ruled",
    defaultFont: OFFICIAL_FONTS[0].cssFont,
    defaultTitle: "গভীর শোক ও সমবেদনা জ্ঞাপন",
    defaultSubtitle: "মাভাবিপ্রবি রিপোর্টার্স ইউনিটির শোক বিবৃতি",
    defaultBody:
      "মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় রিপোর্টার্স ইউনিটি গভীর শোক ও দুঃখের সাথে শোকসন্তপ্ত পরিবারের প্রতি আন্তরিক সমবেদনা জ্ঞাপন করছে।\n\nমহান সৃষ্টিকর্তা মরহুমের বিদেহী আত্মার মাগফিরাত দান করুন এবং শোকসন্তপ্ত পরিবারকে ধৈর্য ধারণের তৌফিক দিন।",
    showRecipientFields: true,
    recipientPlaceholder: "মরহুম/শোকসন্তপ্ত ব্যক্তির নাম (ঐচ্ছিক)",
  },
]

export interface OfficialDesignTheme {
  id: OfficialDesignId
  nameBn: string
  paperBg: string
  headerBg: string
  headerText: string
  accent: string
  border: string
  textMain: string
  textMuted: string
  badgeBg: string
  badgeText: string
  isDarkHeader: boolean
}

export const OFFICIAL_DESIGNS: OfficialDesignTheme[] = [
  {
    id: "classic_pad",
    nameBn: "১. ক্লাসিক টিল (ডিফল্ট)",
    paperBg: "#ffffff",
    headerBg: "#f8fafc",
    headerText: "#0f172a",
    accent: "#0b6e7d",
    border: "#0b6e7d",
    textMain: "#111827",
    textMuted: "#475569",
    badgeBg: "#0b6e7d",
    badgeText: "#ffffff",
    isDarkHeader: false,
  },
  {
    id: "royal_blue",
    nameBn: "২. রয়েল ব্লু",
    paperBg: "#f8fafc",
    headerBg: "#0b1e4d",
    headerText: "#ffffff",
    accent: "#1d4ed8",
    border: "#1e3a8a",
    textMain: "#0f172a",
    textMuted: "#334155",
    badgeBg: "#1e40af",
    badgeText: "#ffffff",
    isDarkHeader: true,
  },
  {
    id: "emerald_gold",
    nameBn: "৩. গোল্ডেন-এমারেল্ড",
    paperBg: "#fffdf7",
    headerBg: "#064e3b",
    headerText: "#ffffff",
    accent: "#b45309",
    border: "#d97706",
    textMain: "#1c1917",
    textMuted: "#44403c",
    badgeBg: "#d97706",
    badgeText: "#ffffff",
    isDarkHeader: true,
  },
  {
    id: "crimson_briefing",
    nameBn: "৪. ক্রিমসন রেড",
    paperBg: "#ffffff",
    headerBg: "#9f1239",
    headerText: "#ffffff",
    accent: "#c8102e",
    border: "#be123c",
    textMain: "#111827",
    textMuted: "#4b5563",
    badgeBg: "#c8102e",
    badgeText: "#ffffff",
    isDarkHeader: true,
  },
  {
    id: "minimal_cream",
    nameBn: "৫. এডিটোরিয়াল ক্রিম",
    paperBg: "#faf8f3",
    headerBg: "#f1ede4",
    headerText: "#1e293b",
    accent: "#334155",
    border: "#475569",
    textMain: "#0f172a",
    textMuted: "#475569",
    badgeBg: "#1e293b",
    badgeText: "#ffffff",
    isDarkHeader: false,
  },
]

const PRESETS_CONFIG_KEY = "official_post_presets_v1"
const EXTRA_META_CONFIG_KEY = "official_posts_meta_v1"
const KNOWN_SQL_TYPES = new Set([
  "press_release",
  "press_briefing",
  "statement",
  "greeting",
  "reception",
  "congratulation",
  "condolence",
])

export function getOfficialPreset(
  type: OfficialPostType,
  presetsList?: OfficialPreset[]
): OfficialPreset {
  const source = presetsList && presetsList.length > 0 ? presetsList : OFFICIAL_POST_PRESETS
  return (
    source.find((p) => p.type === type) ||
    OFFICIAL_POST_PRESETS.find((p) => p.type === type) ||
    source[0] ||
    OFFICIAL_POST_PRESETS[0]
  )
}

export function getOfficialDesign(id?: string | null): OfficialDesignTheme {
  return OFFICIAL_DESIGNS.find((d) => d.id === id) || OFFICIAL_DESIGNS[0]
}

export function getOfficialLayout(id?: string | null): OfficialLayoutTheme {
  return OFFICIAL_LAYOUTS.find((l) => l.id === id) || OFFICIAL_LAYOUTS[0]
}

export function todayBanglaDate(): string {
  return new Date().toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  })
}

export function generateDefaultRefNumber(): string {
  const year = new Date().getFullYear()
  const seq = String(Math.floor(100 + Math.random() * 899))
  return `MBSTURU/${year}/${seq}`
}

function hdr(token?: string, json = false): Record<string, string> {
  const h: Record<string, string> = { apikey: SB_KEY }
  h.Authorization = `Bearer ${token || SB_KEY}`
  if (json) h["Content-Type"] = "application/json"
  return h
}

async function ok(res: Response): Promise<Response> {
  if (res.ok) return res
  let msg = `ত্রুটি (${res.status})`
  try {
    const j = await res.json()
    msg = j.message || j.msg || j.error_description || msg
  } catch {}
  throw new Error(msg)
}

export async function getOfficialPresets(): Promise<OfficialPreset[]> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${PRESETS_CONFIG_KEY}`,
      { headers: hdr(), cache: "no-store" }
    )
    if (!res.ok) return OFFICIAL_POST_PRESETS
    const rows: Array<{ value?: string }> = await res.json()
    if (!rows[0]?.value) return OFFICIAL_POST_PRESETS
    const parsed = JSON.parse(rows[0].value)
    if (!Array.isArray(parsed) || parsed.length === 0) return OFFICIAL_POST_PRESETS
    return parsed.map((p: OfficialPreset) => ({
      ...p,
      defaultLayout: p.defaultLayout || "band_pad",
      defaultFont: p.defaultFont || OFFICIAL_FONTS[0].cssFont,
    }))
  } catch {
    return OFFICIAL_POST_PRESETS
  }
}

export async function saveOfficialPresets(
  token: string,
  presets: OfficialPreset[]
): Promise<void> {
  await ok(
    await fetch(`${SB_URL}/rest/v1/app_config`, {
      method: "POST",
      headers: {
        ...hdr(token, true),
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        key: PRESETS_CONFIG_KEY,
        value: JSON.stringify(presets),
      }),
    })
  )
}

async function getOfficialPostsMetaMap(
  token?: string
): Promise<Record<string, OfficialPostMetaExtra>> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${EXTRA_META_CONFIG_KEY}`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return {}
    const rows: Array<{ value?: string }> = await res.json()
    if (!rows[0]?.value) return {}
    const parsed = JSON.parse(rows[0].value)
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

async function saveOfficialPostMeta(
  token: string,
  id: string,
  meta: OfficialPostMetaExtra
): Promise<void> {
  const map = await getOfficialPostsMetaMap(token)
  map[id] = meta
  await ok(
    await fetch(`${SB_URL}/rest/v1/app_config`, {
      method: "POST",
      headers: {
        ...hdr(token, true),
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        key: EXTRA_META_CONFIG_KEY,
        value: JSON.stringify(map),
      }),
    })
  )
}

async function deleteOfficialPostMeta(token: string, id: string): Promise<void> {
  try {
    const map = await getOfficialPostsMetaMap(token)
    if (!(id in map)) return
    delete map[id]
    await fetch(`${SB_URL}/rest/v1/app_config`, {
      method: "POST",
      headers: {
        ...hdr(token, true),
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        key: EXTRA_META_CONFIG_KEY,
        value: JSON.stringify(map),
      }),
    })
  } catch {}
}

function hydrateOfficialItem(
  row: OfficialPostItem,
  metaMap: Record<string, OfficialPostMetaExtra>
): OfficialPostItem {
  const extra = metaMap[row.id]
  if (!extra) {
    return {
      ...row,
      layout_id: row.layout_id || "band_pad",
      font_family: row.font_family || OFFICIAL_FONTS[0].cssFont,
    }
  }
  return {
    ...row,
    post_type: extra.custom_type_id || row.post_type,
    layout_id: extra.layout_id || row.layout_id || "band_pad",
    font_family: extra.font_family || row.font_family || OFFICIAL_FONTS[0].cssFont,
    photo_caption: extra.photo_caption ?? row.photo_caption ?? null,
    custom_type_id: extra.custom_type_id ?? null,
    custom_type_label: extra.custom_type_label ?? null,
    custom_badge_text: extra.custom_badge_text ?? null,
    custom_signatory_signature: extra.custom_signatory_signature ?? null,
    president_name_override: extra.president_name_override ?? null,
    president_title_override: extra.president_title_override ?? null,
    president_signature_override: extra.president_signature_override ?? null,
    gs_name_override: extra.gs_name_override ?? null,
    gs_title_override: extra.gs_title_override ?? null,
    gs_signature_override: extra.gs_signature_override ?? null,
  }
}

export async function getOfficialPosts(
  includeInactive = false,
  token?: string
): Promise<OfficialPostItem[]> {
  try {
    const filter = includeInactive ? "" : "&is_active=eq.true"
    const [res, metaMap] = await Promise.all([
      fetch(
        `${SB_URL}/rest/v1/official_posts?select=*${filter}&order=is_pinned.desc,created_at.desc&limit=150`,
        { headers: hdr(token), cache: "no-store" }
      ),
      getOfficialPostsMetaMap(token),
    ])
    if (!res.ok) return []
    const rows: OfficialPostItem[] = await res.json()
    return Array.isArray(rows) ? rows.map((r) => hydrateOfficialItem(r, metaMap)) : []
  } catch {
    return []
  }
}

export async function getOfficialPostByPostId(
  postId: string,
  officialPostId?: string | null
): Promise<OfficialPostItem | null> {
  try {
    const query = officialPostId
      ? `id=eq.${encodeURIComponent(officialPostId)}`
      : `post_id=eq.${encodeURIComponent(postId)}`
    const [res, metaMap] = await Promise.all([
      fetch(`${SB_URL}/rest/v1/official_posts?select=*&${query}&limit=1`, {
        headers: hdr(),
        cache: "no-store",
      }),
      getOfficialPostsMetaMap(),
    ])
    if (!res.ok) return null
    const rows: OfficialPostItem[] = await res.json()
    if (!rows[0]) return null
    return hydrateOfficialItem(rows[0], metaMap)
  } catch {
    return null
  }
}

function buildNewsSummary(
  item: Pick<OfficialPostItem, "ref_number" | "issue_date" | "body" | "recipient_name">
): string {
  const parts: string[] = []
  if (item.ref_number) parts.push(`স্মারক নং: ${item.ref_number}`)
  if (item.issue_date) parts.push(`তারিখ: ${item.issue_date}`)
  if (item.recipient_name) parts.push(`প্রাপক/সম্মাননা: ${item.recipient_name}`)
  const head = parts.length ? parts.join(" · ") + " — " : ""
  const cleanBody = item.body.replace(/\s+/g, " ").trim()
  const full = head + cleanBody
  return full.length > 220 ? full.slice(0, 217) + "..." : full
}

function buildNewsBody(
  item: Pick<
    OfficialPostItem,
    "ref_number" | "issue_date" | "recipient_name" | "recipient_designation" | "photo_caption" | "body"
  >
): string {
  const lines: string[] = []
  if (item.ref_number) lines.push(`স্মারক নং: ${item.ref_number}`)
  if (item.issue_date) lines.push(`তারিখ: ${item.issue_date}`)
  if (item.recipient_name) {
    lines.push(
      `প্রাপক / সম্মানিত ব্যক্তি: ${item.recipient_name}${
        item.recipient_designation ? ` (${item.recipient_designation})` : ""
      }`
    )
  }
  if (item.photo_caption?.trim()) {
    lines.push(`ছবির ক্যাপশন: ${item.photo_caption.trim()}`)
  }
  if (lines.length > 0) lines.push("")
  lines.push(item.body.trim())
  return lines.join("\n")
}

function extractDbColumns(
  input: Partial<OfficialPostItem>
): Record<string, unknown> {
  const allowedKeys = [
    "post_id",
    "post_type",
    "design_id",
    "title",
    "subtitle",
    "ref_number",
    "issue_date",
    "body",
    "recipient_name",
    "recipient_designation",
    "photo_url",
    "card_image_url",
    "signatory_mode",
    "custom_signatory_name",
    "custom_signatory_title",
    "show_org_logo",
    "show_univ_logo",
    "show_seal",
    "show_address",
    "is_pinned",
    "is_active",
    "author_id",
    "author_name",
    "updated_at",
  ] as const

  const out: Record<string, unknown> = {}
  for (const k of allowedKeys) {
    if (k in input && input[k] !== undefined) {
      out[k] = input[k]
    }
  }
  return out
}

export async function createOfficialPost(
  token: string,
  input: Omit<OfficialPostItem, "id" | "post_id" | "created_at" | "updated_at">
): Promise<OfficialPostItem> {
  const presets = await getOfficialPresets()
  const preset = getOfficialPreset(input.post_type, presets)
  const badgeLabel = input.custom_type_label || preset.labelBn

  const linkedPostId = await createPostReturningId(token, {
    title: input.title.trim(),
    heading: input.subtitle?.trim() || badgeLabel,
    body: buildNewsBody(input),
    category: "দাপ্তরিক পোস্ট",
    author: input.author_name || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি",
    author_avatar: null,
    show_author_avatar: false,
    image_url: input.card_image_url || input.photo_url || null,
    video_url: null,
    embed_media_url: null,
    link_url: "/official-posts",
    hidden: !input.is_active,
    is_featured: input.is_pinned,
    summary: buildNewsSummary(input),
    tags: ["দাপ্তরিক পোস্ট", badgeLabel],
    is_pinned: input.is_pinned,
  } as any)

  const dbPayload = extractDbColumns({
    ...input,
    post_id: linkedPostId,
    post_type: KNOWN_SQL_TYPES.has(input.post_type) ? input.post_type : "press_release",
  })

  let res = await fetch(`${SB_URL}/rest/v1/official_posts?select=*`, {
    method: "POST",
    headers: { ...hdr(token, true), Prefer: "return=representation" },
    body: JSON.stringify({ ...dbPayload, post_type: input.post_type }),
  })

  if (!res.ok) {
    res = await ok(
      await fetch(`${SB_URL}/rest/v1/official_posts?select=*`, {
        method: "POST",
        headers: { ...hdr(token, true), Prefer: "return=representation" },
        body: JSON.stringify(dbPayload),
      })
    )
  }

  const rows: OfficialPostItem[] = await res.json()
  const created = rows[0]

  if (created?.id) {
    const extraMeta: OfficialPostMetaExtra = {
      layout_id: input.layout_id || "band_pad",
      font_family: input.font_family || OFFICIAL_FONTS[0].cssFont,
      photo_caption: input.photo_caption?.trim() || null,
      custom_type_id: input.post_type,
      custom_type_label: input.custom_type_label || preset.labelBn,
      custom_badge_text: input.custom_badge_text || preset.badgeText,
      custom_signatory_signature: input.custom_signatory_signature ?? null,
      president_name_override: input.president_name_override ?? null,
      president_title_override: input.president_title_override ?? null,
      president_signature_override: input.president_signature_override ?? null,
      gs_name_override: input.gs_name_override ?? null,
      gs_title_override: input.gs_title_override ?? null,
      gs_signature_override: input.gs_signature_override ?? null,
    }
    await saveOfficialPostMeta(token, created.id, extraMeta).catch(() => {})
  }

  if (linkedPostId && created?.id) {
    await fetch(`${SB_URL}/rest/v1/posts?id=eq.${encodeURIComponent(linkedPostId)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({ official_post_id: created.id }),
    }).catch(() => {})
  }

  return {
    ...created,
    post_type: input.post_type,
    layout_id: input.layout_id || "band_pad",
    font_family: input.font_family || OFFICIAL_FONTS[0].cssFont,
    photo_caption: input.photo_caption || null,
    custom_type_label: input.custom_type_label || preset.labelBn,
    custom_badge_text: input.custom_badge_text || preset.badgeText,
    custom_signatory_signature: input.custom_signatory_signature ?? null,
    president_name_override: input.president_name_override ?? null,
    president_title_override: input.president_title_override ?? null,
    president_signature_override: input.president_signature_override ?? null,
    gs_name_override: input.gs_name_override ?? null,
    gs_title_override: input.gs_title_override ?? null,
    gs_signature_override: input.gs_signature_override ?? null,
  }
}

export async function updateOfficialPost(
  token: string,
  existing: OfficialPostItem,
  updates: Partial<OfficialPostItem>
): Promise<void> {
  const merged = { ...existing, ...updates, updated_at: new Date().toISOString() }
  const presets = await getOfficialPresets()
  const preset = getOfficialPreset(merged.post_type, presets)
  const badgeLabel = merged.custom_type_label || preset.labelBn

  const dbPayload = extractDbColumns({
    ...updates,
    updated_at: merged.updated_at,
  })
  if ("post_type" in dbPayload && !KNOWN_SQL_TYPES.has(String(dbPayload.post_type))) {
    dbPayload.post_type = "press_release"
  }

  if (Object.keys(dbPayload).length > 0) {
    let res = await fetch(
      `${SB_URL}/rest/v1/official_posts?id=eq.${encodeURIComponent(existing.id)}`,
      {
        method: "PATCH",
        headers: { ...hdr(token, true), Prefer: "return=minimal" },
        body: JSON.stringify({
          ...dbPayload,
          ...(updates.post_type ? { post_type: updates.post_type } : {}),
        }),
      }
    )

    if (!res.ok) {
      await ok(
        await fetch(
          `${SB_URL}/rest/v1/official_posts?id=eq.${encodeURIComponent(existing.id)}`,
          {
            method: "PATCH",
            headers: { ...hdr(token, true), Prefer: "return=minimal" },
            body: JSON.stringify(dbPayload),
          }
        )
      )
    }
  }

  const extraMeta: OfficialPostMetaExtra = {
    layout_id: merged.layout_id || "band_pad",
    font_family: merged.font_family || OFFICIAL_FONTS[0].cssFont,
    photo_caption: merged.photo_caption?.trim() || null,
    custom_type_id: merged.post_type,
    custom_type_label: merged.custom_type_label || preset.labelBn,
    custom_badge_text: merged.custom_badge_text || preset.badgeText,
    custom_signatory_signature: merged.custom_signatory_signature ?? null,
    president_name_override: merged.president_name_override ?? null,
    president_title_override: merged.president_title_override ?? null,
    president_signature_override: merged.president_signature_override ?? null,
    gs_name_override: merged.gs_name_override ?? null,
    gs_title_override: merged.gs_title_override ?? null,
    gs_signature_override: merged.gs_signature_override ?? null,
  }
  await saveOfficialPostMeta(token, existing.id, extraMeta).catch(() => {})

  if (existing.post_id) {
    await fetch(
      `${SB_URL}/rest/v1/posts?id=eq.${encodeURIComponent(existing.post_id)}`,
      {
        method: "PATCH",
        headers: { ...hdr(token, true), Prefer: "return=minimal" },
        body: JSON.stringify({
          title: merged.title.trim(),
          heading: merged.subtitle?.trim() || badgeLabel,
          body: buildNewsBody(merged),
          image_url: merged.card_image_url || merged.photo_url || null,
          hidden: !merged.is_active,
          is_featured: merged.is_pinned,
          is_pinned: merged.is_pinned,
          summary: buildNewsSummary(merged),
          tags: ["দাপ্তরিক পোস্ট", badgeLabel],
          updated_at: merged.updated_at,
        }),
      }
    ).catch(() => {})
  }
}

export async function toggleOfficialPostPin(
  token: string,
  item: OfficialPostItem
): Promise<boolean> {
  const nextPinned = !item.is_pinned
  await updateOfficialPost(token, item, { is_pinned: nextPinned })
  return nextPinned
}

export async function deleteOfficialPost(
  token: string,
  item: OfficialPostItem
): Promise<void> {
  if (item.post_id) {
    await deletePost(token, item.post_id).catch(() => {})
  }
  await deleteOfficialPostMeta(token, item.id)
  await ok(
    await fetch(
      `${SB_URL}/rest/v1/official_posts?id=eq.${encodeURIComponent(item.id)}`,
      {
        method: "DELETE",
        headers: hdr(token),
      }
    )
  )
}
