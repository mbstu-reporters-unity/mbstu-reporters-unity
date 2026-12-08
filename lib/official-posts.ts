import { SB_URL, SB_KEY, createPostReturningId, deletePost } from "./sb"

export type OfficialPostType =
  | "press_release"
  | "press_briefing"
  | "statement"
  | "greeting"
  | "reception"
  | "congratulation"
  | "condolence"

export type OfficialDesignId =
  | "classic_pad"
  | "royal_blue"
  | "emerald_gold"
  | "crimson_briefing"
  | "minimal_cream"

export type SignatoryMode = "both" | "president" | "gs" | "custom" | "none"

export interface OfficialPostItem {
  id: string
  post_id: string | null
  post_type: OfficialPostType
  design_id: OfficialDesignId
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
  type: OfficialPostType
  labelBn: string
  labelEn: string
  badgeText: string
  defaultDesign: OfficialDesignId
  defaultTitle: string
  defaultSubtitle: string
  defaultBody: string
  showRecipientFields: boolean
  recipientPlaceholder: string
}

export const OFFICIAL_POST_PRESETS: OfficialPreset[] = [
  {
    type: "press_release",
    labelBn: "প্রেস বিজ্ঞপ্তি",
    labelEn: "Press Release",
    badgeText: "প্রেস বিজ্ঞপ্তি • PRESS RELEASE",
    defaultDesign: "classic_pad",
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
    nameBn: "১. ক্লাসিক অফিশিয়াল প্যাড (ডিফল্ট)",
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
    nameBn: "২. রয়েল ব্লু প্রেস কার্ড",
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
    nameBn: "৩. গোল্ডেন-এমারেল্ড (সংবর্ধনা/অভিনন্দন)",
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
    nameBn: "৪. রেড-অ্যালার্ট প্রেস ব্রিফিং",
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
    nameBn: "৫. মিনিমাল এডিটোরিয়াল ক্রিম",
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

export function getOfficialPreset(type: OfficialPostType): OfficialPreset {
  return OFFICIAL_POST_PRESETS.find((p) => p.type === type) || OFFICIAL_POST_PRESETS[0]
}

export function getOfficialDesign(id?: string | null): OfficialDesignTheme {
  return OFFICIAL_DESIGNS.find((d) => d.id === id) || OFFICIAL_DESIGNS[0]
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

export async function getOfficialPosts(includeInactive = false, token?: string): Promise<OfficialPostItem[]> {
  try {
    const filter = includeInactive ? "" : "&is_active=eq.true"
    const res = await fetch(
      `${SB_URL}/rest/v1/official_posts?select=*${filter}&order=is_pinned.desc,created_at.desc&limit=150`,
      { headers: hdr(token), cache: "no-store" }
    )
    if (!res.ok) return []
    const rows: OfficialPostItem[] = await res.json()
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

function buildNewsSummary(item: Pick<OfficialPostItem, "ref_number" | "issue_date" | "body" | "recipient_name">): string {
  const parts: string[] = []
  if (item.ref_number) parts.push(`স্মারক নং: ${item.ref_number}`)
  if (item.issue_date) parts.push(`তারিখ: ${item.issue_date}`)
  if (item.recipient_name) parts.push(`প্রাপক/সম্মাননা: ${item.recipient_name}`)
  const head = parts.length ? parts.join(" · ") + " — " : ""
  const cleanBody = item.body.replace(/\s+/g, " ").trim()
  const full = head + cleanBody
  return full.length > 220 ? full.slice(0, 217) + "..." : full
}

function buildNewsBody(item: Pick<OfficialPostItem, "ref_number" | "issue_date" | "recipient_name" | "recipient_designation" | "body">): string {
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
  if (lines.length > 0) lines.push("")
  lines.push(item.body.trim())
  return lines.join("\n")
}

export async function createOfficialPost(
  token: string,
  input: Omit<OfficialPostItem, "id" | "post_id" | "created_at" | "updated_at">
): Promise<OfficialPostItem> {
  const preset = getOfficialPreset(input.post_type)

  // ১. হোমপেজের মূল সংবাদ ফিডে (posts টেবিলে) তাৎক্ষণিক প্রকাশ
  const linkedPostId = await createPostReturningId(token, {
    title: input.title.trim(),
    heading: input.subtitle?.trim() || preset.labelBn,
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
    tags: ["দাপ্তরিক পোস্ট", preset.labelBn],
    is_pinned: input.is_pinned,
  } as any)

  // ২. official_posts টেবিলে সেভ
  const res = await ok(
    await fetch(`${SB_URL}/rest/v1/official_posts?select=*`, {
      method: "POST",
      headers: { ...hdr(token, true), Prefer: "return=representation" },
      body: JSON.stringify({
        ...input,
        post_id: linkedPostId,
      }),
    })
  )
  const rows: OfficialPostItem[] = await res.json()
  const created = rows[0]

  // ৩. posts টেবিলে official_post_id রেফারেন্স আপডেট (ঐচ্ছিক)
  if (linkedPostId && created?.id) {
    await fetch(`${SB_URL}/rest/v1/posts?id=eq.${encodeURIComponent(linkedPostId)}`, {
      method: "PATCH",
      headers: { ...hdr(token, true), Prefer: "return=minimal" },
      body: JSON.stringify({ official_post_id: created.id }),
    }).catch(() => {})
  }

  return created
}

export async function updateOfficialPost(
  token: string,
  existing: OfficialPostItem,
  updates: Partial<OfficialPostItem>
): Promise<void> {
  const merged = { ...existing, ...updates, updated_at: new Date().toISOString() }
  const preset = getOfficialPreset(merged.post_type)

  await ok(
    await fetch(
      `${SB_URL}/rest/v1/official_posts?id=eq.${encodeURIComponent(existing.id)}`,
      {
        method: "PATCH",
        headers: { ...hdr(token, true), Prefer: "return=minimal" },
        body: JSON.stringify({
          ...updates,
          updated_at: merged.updated_at,
        }),
      }
    )
  )

  if (existing.post_id) {
    await fetch(
      `${SB_URL}/rest/v1/posts?id=eq.${encodeURIComponent(existing.post_id)}`,
      {
        method: "PATCH",
        headers: { ...hdr(token, true), Prefer: "return=minimal" },
        body: JSON.stringify({
          title: merged.title.trim(),
          heading: merged.subtitle?.trim() || preset.labelBn,
          body: buildNewsBody(merged),
          image_url: merged.card_image_url || merged.photo_url || null,
          hidden: !merged.is_active,
          is_featured: merged.is_pinned,
          is_pinned: merged.is_pinned,
          summary: buildNewsSummary(merged),
          tags: ["দাপ্তরিক পোস্ট", preset.labelBn],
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
