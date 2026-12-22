import { SB_KEY, SB_URL, type Post } from './sb'
import {
  BN_MONTHS_GREGORIAN,
  BN_WEEKDAYS_FULL,
  calculatePrayerTimes,
  formatHourToBn12,
  getBengaliDate,
  getHijriDate,
  toBnDigits,
} from './calendar-engine'

export type EpaperFrequency = 'daily' | 'weekly' | 'monthly'

export type EpaperTemplateId =
  | 'kaler-kantho'
  | 'amar-desh'
  | 'jugantor'
  | 'magazine-color'
  | 'daily-star'

export type EpaperPageLayout =
  | 'front'
  | 'news'
  | 'editorial'
  | 'feature'
  | 'sports'
  | 'back'

export type EpaperHighlightColor = 'none' | 'sky' | 'amber' | 'rose' | 'emerald'

export interface EpaperArticleItem {
  id: string
  postId?: string | null
  title: string
  subtitle?: string | null
  author?: string | null
  category?: string | null
  excerpt: string
  imageUrl?: string | null
  imageCaption?: string | null
  span?: 'lead' | 'wide' | 'normal' | 'box'
  highlightColor?: EpaperHighlightColor
}

export interface EpaperPage {
  id: string
  pageNumber: number
  sectionTitle: string
  layout: EpaperPageLayout
  templateId?: EpaperTemplateId
  items: EpaperArticleItem[]
}

export interface EpaperEdition {
  id: string
  date: string // YYYY-MM-DD
  frequency: EpaperFrequency
  editionLabel: string
  volumeLabel?: string
  templateId: EpaperTemplateId
  tagline?: string
  pages: EpaperPage[]
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

export interface EpaperIndexEntry {
  id: string
  date: string
  frequency: EpaperFrequency
  editionLabel: string
  templateId: EpaperTemplateId
  pageCount: number
  isPublished: boolean
  updatedAt: string
}

export interface EpaperTemplateMeta {
  id: EpaperTemplateId
  nameBn: string
  subtitleBn: string
  accentHex: string
  secondaryHex: string
  headerBgHex: string
  paperTintHex: string
  badgeText: string
}

export const EPAPER_TEMPLATES: EpaperTemplateMeta[] = [
  {
    id: 'kaler-kantho',
    nameBn: 'কালের কণ্ঠ ক্লাসিক',
    subtitleBn: 'লাল-কালো শিরোনাম, বক্স হাইলাইট ও প্রিন্ট কলাম',
    accentHex: '#b91c1c',
    secondaryHex: '#0f172a',
    headerBgHex: '#ffffff',
    paperTintHex: '#fffdf9',
    badgeText: 'ক্লাসিক ব্রডশিট',
  },
  {
    id: 'amar-desh',
    nameBn: 'আমার দেশ স্টাইল',
    subtitleBn: 'সবুজ ও লাল অ্যাক্সেন্ট, পরিচ্ছন্ন প্রথম ও ভেতরের পাতা',
    accentHex: '#c8102e',
    secondaryHex: '#065f46',
    headerBgHex: '#ffffff',
    paperTintHex: '#ffffff',
    badgeText: 'আধুনিক বাংলা',
  },
  {
    id: 'jugantor',
    nameBn: 'যুগান্তর ব্রডশিট',
    subtitleBn: 'গাঢ় নীল-লাল পাতার বার ও ৪-কলাম নিউজরুম গ্রিড',
    accentHex: '#0f172a',
    secondaryHex: '#dc2626',
    headerBgHex: '#f8fafc',
    paperTintHex: '#fcfcfd',
    badgeText: 'নিউজরুম গ্রিড',
  },
  {
    id: 'magazine-color',
    nameBn: 'রঙ ও ফিচার ম্যাগাজিন',
    subtitleBn: 'রঙিন ব্যানার, ফটো-প্রধান ও সাহিত্য/বিনোদন পাতা',
    accentHex: '#be185d',
    secondaryHex: '#7c3aed',
    headerBgHex: '#fff1f2',
    paperTintHex: '#fffbfa',
    badgeText: 'ম্যাগাজিন',
  },
  {
    id: 'daily-star',
    nameBn: 'দ্য ডেইলি স্টার স্টাইল',
    subtitleBn: 'ক্লাসিক সেরিফ হেডলাইন, পাতলা বর্ডার ও IN FOCUS বক্স',
    accentHex: '#111827',
    secondaryHex: '#1d4ed8',
    headerBgHex: '#ffffff',
    paperTintHex: '#fdfcf8',
    badgeText: 'এডিটোরিয়াল/ইংরেজি',
  },
]

export const FREQUENCY_LABELS: Record<EpaperFrequency, string> = {
  daily: 'দৈনিক',
  weekly: 'সাপ্তাহিক',
  monthly: 'মাসিক',
}

export const LAYOUT_LABELS: Record<EpaperPageLayout, string> = {
  front: 'প্রথম পাতা (লিড ও বক্স)',
  news: 'সংবাদ পাতা (মাল্টি-কলাম)',
  editorial: 'সম্পাদকীয় ও মতামত',
  feature: 'ফিচার ও ম্যাগাজিন',
  sports: 'খেলা ও ক্যাম্পাস',
  back: 'শেষ পাতা (শেষ দৃশ্য)',
}

const KEY_EPAPER_INDEX = 'epaper_editions_index_v1'
const KEY_EPAPER_PREFIX = 'epaper_edition_v1_'

export function stripHtmlToCleanText(raw?: string | null): string {
  if (!raw) return ''
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function truncateNewspaperText(text: string, maxChars = 460): string {
  const clean = stripHtmlToCleanText(text)
  if (clean.length <= maxChars) return clean
  const cut = clean.slice(0, maxChars)
  const lastSpace = cut.lastIndexOf(' ')
  return `${lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut}…`
}

export function formatEpaperMastheadDates(isoDate: string): {
  weekdayBn: string
  gregorianBn: string
  bengaliBn: string
  hijriBn: string
  fullLineBn: string
} {
  const parts = isoDate.split('-').map(Number)
  const dt = new Date(parts[0] || 2026, (parts[1] || 12) - 1, parts[2] || 22, 12, 0, 0)
  const weekdayBn = BN_WEEKDAYS_FULL[dt.getDay()] || ''
  const gregorianBn = `${toBnDigits(dt.getDate())} ${BN_MONTHS_GREGORIAN[dt.getMonth()]} ${toBnDigits(dt.getFullYear())}`
  const bnDate = getBengaliDate(dt)
  const hjDate = getHijriDate(dt, 0)
  const bengaliBn = bnDate.formatted
  const hijriBn = hjDate.formatted
  return {
    weekdayBn,
    gregorianBn,
    bengaliBn,
    hijriBn,
    fullLineBn: `${weekdayBn} • ${gregorianBn} • ${bengaliBn} • ${hijriBn}`,
  }
}

export function getEpaperCornerInfo(isoDate: string): {
  prayerTimes: Array<{ label: string; time: string }>
  sunrise: string
  sunset: string
} {
  const parts = isoDate.split('-').map(Number)
  const dt = new Date(parts[0] || 2026, (parts[1] || 12) - 1, parts[2] || 22, 12, 0, 0)
  const pt = calculatePrayerTimes(dt, 24.2513, 89.9167, 'hanafi', 0)
  return {
    prayerTimes: [
      { label: 'ফজর', time: formatHourToBn12(pt.fajr) },
      { label: 'যোহর', time: formatHourToBn12(pt.dhuhr) },
      { label: 'আসর', time: formatHourToBn12(pt.asr) },
      { label: 'মাগরিব', time: formatHourToBn12(pt.maghrib) },
      { label: 'এশা', time: formatHourToBn12(pt.isha) },
    ],
    sunrise: formatHourToBn12(pt.sunrise),
    sunset: formatHourToBn12(pt.maghrib),
  }
}

export function getTemplateMeta(id?: EpaperTemplateId): EpaperTemplateMeta {
  return EPAPER_TEMPLATES.find((t) => t.id === id) || EPAPER_TEMPLATES[0]
}

function postToArticleItem(
  post: Post,
  span: EpaperArticleItem['span'] = 'normal',
  highlightColor: EpaperHighlightColor = 'none',
  maxChars = 420
): EpaperArticleItem {
  return {
    id: `art-${post.id}-${Math.random().toString(36).slice(2, 6)}`,
    postId: post.id,
    title: post.title,
    subtitle: post.heading && post.heading !== post.title ? post.heading : null,
    author: post.author || 'মাভাবিপ্রবি প্রতিনিধি',
    category: post.category || 'ক্যাম্পাস সংবাদ',
    excerpt: truncateNewspaperText(post.body || post.summary || post.heading || '', maxChars),
    imageUrl: post.image_url || null,
    imageCaption: post.heading || null,
    span,
    highlightColor,
  }
}

export function autoGenerateEpaperEdition(
  allPosts: Post[],
  options: {
    date: string
    frequency: EpaperFrequency
    templateId: EpaperTemplateId
    editionLabel?: string
    volumeLabel?: string
    maxPages?: number
  }
): EpaperEdition {
  const { date, frequency, templateId } = options
  const targetMs = Date.parse(`${date}T23:59:59+06:00`) || Date.now()
  const windowDays = frequency === 'daily' ? 2 : frequency === 'weekly' ? 8 : 32
  const minMs = targetMs - windowDays * 86400 * 1000

  const visible = allPosts
    .filter((p) => !p.hidden)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

  const inWindow = visible.filter((p) => {
    const t = Date.parse(p.created_at)
    return !isNaN(t) && t <= targetMs && t >= minMs
  })

  const pool = inWindow.length >= 6 ? inWindow : visible.slice(0, 48)
  const maxPages = Math.max(2, options.maxPages || 8)

  const pages: EpaperPage[] = []
  const usedIds = new Set<string>()
  const usedTitles = new Set<string>()

  const take = (predicate: (p: Post) => boolean, limit: number): Post[] => {
    const out: Post[] = []
    for (const p of pool) {
      if (usedIds.has(p.id)) continue
      if (predicate(p)) {
        usedIds.add(p.id)
        out.push(p)
        if (out.length >= limit) break
      }
    }
    return out
  }

  // পাতা ১: প্রথম পাতা
  const frontPosts = take(() => true, 6)
  if (frontPosts.length > 0) {
    usedTitles.add('প্রথম পাতা')
    pages.push({
      id: `page-1-${Date.now()}`,
      pageNumber: 1,
      sectionTitle: 'প্রথম পাতা',
      layout: 'front',
      items: frontPosts.map((p, idx) => {
        if (idx === 0) return postToArticleItem(p, 'lead', 'none', 680)
        if (idx === 1) return postToArticleItem(p, 'box', 'sky', 360)
        if (idx === 2) return postToArticleItem(p, 'wide', 'none', 450)
        return postToArticleItem(p, 'normal', 'none', 340)
      }),
    })
  }

  // বিষয়ভিত্তিক পাতা যোগ করার নিরাপদ হেল্পার
  const addThemedPage = (
    title: string,
    layout: EpaperPageLayout,
    predicate: (p: Post) => boolean
  ) => {
    if (pages.length >= maxPages - 1) return
    const chunk = take(predicate, 6)
    if (chunk.length === 0) return
    usedTitles.add(title)
    pages.push({
      id: `page-${pages.length + 1}-${Date.now()}`,
      pageNumber: pages.length + 1,
      sectionTitle: title,
      layout,
      items: chunk.map((p, idx) =>
        postToArticleItem(
          p,
          idx === 0 ? 'wide' : idx === 1 ? 'box' : 'normal',
          idx === 1 ? 'amber' : 'none',
          420
        )
      ),
    })
  }

  // পাতা ২: ক্যাম্পাস ও শিক্ষাঙ্গন
  addThemedPage('ক্যাম্পাস ও শিক্ষাঙ্গন', 'news', (p) =>
    /ক্যাম্পাস|শিক্ষা|একাডেমিক|গবেষণা|প্রশাসন|ছাত্র|বিশ্ববিদ্যালয়|চাকরি|স্কলারশিপ/i.test(
      p.category || ''
    )
  )

  // পাতা ৩: জাতীয় ও রাজনীতি
  addThemedPage('জাতীয় ও রাজনীতি', 'news', (p) =>
    /জাতীয়|রাজনীতি|সারাদেশ|আইন|আদালত|পরিবহন|নির্বাচন/i.test(p.category || '')
  )

  // পাতা ৪: সম্পাদকীয় ও মতামত
  addThemedPage('সম্পাদকীয় ও মতামত', 'editorial', (p) =>
    /সম্পাদক|মতামত|বিশ্লেষণ|ফিচার|কলাম|সাক্ষাৎকার|সাহিত্য/i.test(p.category || '')
  )

  // পাতা ৫: দেশ-বিদেশ ও অর্থনীতি
  addThemedPage('দেশ-বিদেশ ও অর্থনীতি', 'news', (p) =>
    /অর্থনীতি|বাণিজ্য|আন্তর্জাতিক|বিশ্ব|বিজ্ঞান|প্রযুক্তি|প্রবাস|সোশ্যাল/i.test(
      p.category || ''
    )
  )

  // পাতা ৬: খেলা ও সংস্কৃতি
  addThemedPage('খেলা ও সংস্কৃতি', templateId === 'magazine-color' ? 'feature' : 'sports', (p) =>
    /খেলা|ক্রীড়া|সংস্কৃতি|বিনোদন|ফিল্ম|লাইফ|ধর্ম|পরিবেশ/i.test(p.category || '')
  )

  // অতিরিক্ত সংবাদের পাতা (শিরোনাম যাতে কোনোভাবেই আগের কোনো পাতার সাথে ডুপ্লিকেট না হয়)
  const candidateTitles = [
    'বিশেষ প্রতিবেদন',
    'ক্যাম্পাস পরিক্রমা',
    'সারাদেশের খবর',
    'সাহিত্য ও জীবন',
    'অনুসন্ধানী সংবাদ',
    'তথ্য ও প্রযুক্তি',
  ]
  let cIdx = 0
  while (usedIds.size < pool.length && pages.length < maxPages - 1) {
    const chunk = take(() => true, 6)
    if (chunk.length === 0) break

    let sectionTitle = ''
    while (cIdx < candidateTitles.length) {
      const candidate = candidateTitles[cIdx++]
      if (!usedTitles.has(candidate)) {
        sectionTitle = candidate
        break
      }
    }
    if (!sectionTitle) {
      sectionTitle = `সংবাদ পরিক্রমা (${toBnDigits(pages.length + 1)})`
    }
    usedTitles.add(sectionTitle)

    pages.push({
      id: `page-extra-${pages.length + 1}-${Date.now()}`,
      pageNumber: pages.length + 1,
      sectionTitle,
      layout: 'news',
      items: chunk.map((p, idx) =>
        postToArticleItem(
          p,
          idx === 0 ? 'wide' : idx === 2 ? 'box' : 'normal',
          idx === 2 ? 'rose' : 'none',
          400
        )
      ),
    })
  }

  // শেষ পৃষ্ঠা: সবসময় স্বতন্ত্র 'শেষ পৃষ্ঠা' নাম ও 'back' লেআউট পাবে
  const backPosts = take(() => true, 5)
  if (backPosts.length > 0 || pages.length === 1) {
    pages.push({
      id: `page-back-${Date.now()}`,
      pageNumber: pages.length + 1,
      sectionTitle: 'শেষ পৃষ্ঠা',
      layout: 'back',
      items: (backPosts.length > 0 ? backPosts : pool.slice(0, 4)).map((p, idx) =>
        postToArticleItem(
          p,
          idx === 0 ? 'lead' : idx === 1 ? 'box' : 'normal',
          idx === 1 ? 'emerald' : 'none',
          440
        )
      ),
    })
  }

  // পাতার শেষ নিশ্চিতকরণ: সর্বশেষ পাতার নাম কোনো অবস্থাতেই যেন ডুপ্লিকেট না থাকে
  if (pages.length > 1) {
    const lastPage = pages[pages.length - 1]
    lastPage.sectionTitle = 'শেষ পৃষ্ঠা'
    lastPage.layout = 'back'
  }

  const nowIso = new Date().toISOString()
  const freqPrefix = frequency
  const defaultEdLabel =
    options.editionLabel?.trim() ||
    (frequency === 'daily'
      ? 'প্রথম সংস্করণ'
      : frequency === 'weekly'
        ? 'সাপ্তাহিক সংখ্যা'
        : 'মাসিক সংখ্যা')

  return {
    id: `${freqPrefix}-${date}`,
    date,
    frequency,
    editionLabel: defaultEdLabel,
    volumeLabel: options.volumeLabel?.trim() || 'বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ',
    templateId,
    tagline: 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা',
    pages: pages.map((pg, idx) => ({ ...pg, pageNumber: idx + 1 })),
    isPublished: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  }
}

/* ==================== Supabase app_config CRUD ==================== */

async function readAppConfigValue<T>(key: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/app_config?select=value&key=eq.${encodeURIComponent(key)}`,
      { headers: { apikey: SB_KEY }, cache: 'no-store' }
    )
    if (!res.ok) return fallback
    const rows: Array<{ value?: string }> = await res.json()
    if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.value) return fallback
    return JSON.parse(rows[0].value) as T
  } catch {
    return fallback
  }
}

async function writeAppConfigValue(token: string, key: string, valueObj: unknown): Promise<void> {
  const res = await fetch(`${SB_URL}/rest/v1/app_config`, {
    method: 'POST',
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ key, value: JSON.stringify(valueObj) }),
  })
  if (!res.ok) {
    let msg = `ত্রুটি (${res.status})`
    try {
      const j = await res.json()
      msg = j.message || j.msg || msg
    } catch {}
    throw new Error(msg)
  }
}

export async function getEpaperIndex(includeDrafts = false): Promise<EpaperIndexEntry[]> {
  const rows = await readAppConfigValue<EpaperIndexEntry[]>(KEY_EPAPER_INDEX, [])
  if (!Array.isArray(rows)) return []
  const filtered = includeDrafts ? rows : rows.filter((r) => r.isPublished !== false)
  return filtered.sort((a, b) => b.date.localeCompare(a.date))
}

export async function getEpaperEdition(id: string): Promise<EpaperEdition | null> {
  if (!id) return null
  return await readAppConfigValue<EpaperEdition | null>(`${KEY_EPAPER_PREFIX}${id}`, null)
}

export async function saveEpaperEdition(token: string, edition: EpaperEdition): Promise<EpaperEdition> {
  const normalized: EpaperEdition = {
    ...edition,
    pages: edition.pages.map((pg, idx) => ({ ...pg, pageNumber: idx + 1 })),
    updatedAt: new Date().toISOString(),
  }

  await writeAppConfigValue(token, `${KEY_EPAPER_PREFIX}${normalized.id}`, normalized)

  const currentIdx = await getEpaperIndex(true)
  const entry: EpaperIndexEntry = {
    id: normalized.id,
    date: normalized.date,
    frequency: normalized.frequency,
    editionLabel: normalized.editionLabel,
    templateId: normalized.templateId,
    pageCount: normalized.pages.length,
    isPublished: normalized.isPublished,
    updatedAt: normalized.updatedAt,
  }

  const nextIdx = [entry, ...currentIdx.filter((item) => item.id !== normalized.id)].sort((a, b) =>
    b.date.localeCompare(a.date)
  )
  await writeAppConfigValue(token, KEY_EPAPER_INDEX, nextIdx)
  return normalized
}

export async function deleteEpaperEdition(token: string, id: string): Promise<void> {
  const currentIdx = await getEpaperIndex(true)
  const nextIdx = currentIdx.filter((item) => item.id !== id)
  await writeAppConfigValue(token, KEY_EPAPER_INDEX, nextIdx)

  await fetch(
    `${SB_URL}/rest/v1/app_config?key=eq.${encodeURIComponent(`${KEY_EPAPER_PREFIX}${id}`)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${token}`,
      },
    }
  ).catch(() => {})
}
