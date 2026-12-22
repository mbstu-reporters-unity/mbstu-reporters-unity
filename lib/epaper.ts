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

export type EpaperPageMode = 'dynamic' | 'image'

export interface EpaperHotspot {
  id: string
  /** পাতার বাম থেকে শতাংশ (0-100) */
  x: number
  /** পাতার ওপর থেকে শতাংশ (0-100) */
  y: number
  /** প্রস্থ শতাংশ (0-100) */
  w: number
  /** উচ্চতা শতাংশ (0-100) */
  h: number
  title: string
  category?: string | null
  author?: string | null
  postId?: string | null
  body?: string | null
  /** যদি একই খবরের বাকি অংশ অন্য কোনো পাতায় থাকে (কালবেলা স্টাইল) */
  continuedPageNumber?: number | null
  continuedHotspotId?: string | null
}

export interface EpaperArticleItem {
  id: string
  postId?: string | null
  title: string
  subtitle?: string | null
  kicker?: string | null
  author?: string | null
  category?: string | null
  excerpt: string
  highlights?: string[] | null
  jumpNote?: string | null
  imageUrl?: string | null
  imageCaption?: string | null
  span?: 'lead' | 'second-lead' | 'wide' | 'normal' | 'box' | 'anchor'
  colSpan?: 1 | 2 | 3 | 4 | 5 | 6 | 8
  highlightColor?: EpaperHighlightColor
}

export interface EpaperPage {
  id: string
  pageNumber: number
  sectionTitle: string
  layout: EpaperPageLayout
  templateId?: EpaperTemplateId
  /** 'dynamic' = অটো/কাস্টম HTML ব্রডশিট, 'image' = আপলোডকৃত পূর্ণ পাতার ছবি + হটস্পট */
  pageMode?: EpaperPageMode
  pageImageUrl?: string | null
  hotspots?: EpaperHotspot[]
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

export interface EpaperDefaultSettings {
  defaultTemplateId: EpaperTemplateId
  defaultMaxPages: number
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
    subtitleBn: '৮-কলাম গ্রিড, লাল-কালো শিরোনাম, বুলেট বক্স ও কলাম রুল',
    accentHex: '#b91c1c',
    secondaryHex: '#0f172a',
    headerBgHex: '#ffffff',
    paperTintHex: '#fffdf9',
    badgeText: 'ক্লাসিক ব্রডশিট',
  },
  {
    id: 'amar-desh',
    nameBn: 'আমার দেশ স্টাইল',
    subtitleBn: 'সবুজ-লাল অ্যাক্সেন্ট, পরিচ্ছন্ন ম্যাস্টহেড ও ব্রডশিট গ্রিড',
    accentHex: '#c8102e',
    secondaryHex: '#065f46',
    headerBgHex: '#ffffff',
    paperTintHex: '#ffffff',
    badgeText: 'আধুনিক বাংলা',
  },
  {
    id: 'jugantor',
    nameBn: 'যুগান্তর ব্রডশিট',
    subtitleBn: 'রঙিন ফোলিও বার, টিন্ট বক্স ও ৮-কলাম নিউজরুম গ্রিড',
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
    subtitleBn: 'সেরিফ হেডলাইন, পাতলা বর্ডার ও IN FOCUS ডার্ক বার',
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
  front: 'প্রথম পাতা (লিড ও ৮-কলাম)',
  news: 'সংবাদ পাতা (মাল্টি-কলাম)',
  editorial: 'সম্পাদকীয় ও মতামত',
  feature: 'ফিচার ও ম্যাগাজিন',
  sports: 'খেলা ও সংস্কৃতি',
  back: 'শেষ পাতা (শেষ দৃশ্য)',
}

const KEY_EPAPER_INDEX = 'epaper_editions_index_v1'
const KEY_EPAPER_PREFIX = 'epaper_edition_v1_'
const KEY_EPAPER_DEFAULTS = 'epaper_default_settings_v1'

export function buildEpaperEditionId(frequency: EpaperFrequency, date: string): string {
  return `${frequency}-${date}`
}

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

function extractBulletHighlights(rawText: string, maxBullets = 3): string[] {
  const clean = stripHtmlToCleanText(rawText)
  if (clean.length < 220) return []
  const sentences = clean
    .split(/[।\n!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 105)

  if (sentences.length < 2) return []
  return sentences.slice(1, 1 + maxBullets)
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
  options: {
    span?: EpaperArticleItem['span']
    colSpan?: EpaperArticleItem['colSpan']
    highlightColor?: EpaperHighlightColor
    maxChars?: number
    includeHighlights?: boolean
    jumpNote?: string | null
    kicker?: string | null
  } = {}
): EpaperArticleItem {
  const rawBody = post.body || post.summary || post.heading || ''
  const maxChars = options.maxChars ?? 420
  const cleanFull = stripHtmlToCleanText(rawBody)
  const truncated = truncateNewspaperText(rawBody, maxChars)
  const autoJump =
    options.jumpNote !== undefined
      ? options.jumpNote
      : cleanFull.length > maxChars + 80
        ? '▶ বিস্তারিত ভেতরের পাতায়'
        : null

  return {
    id: `art-${post.id}-${Math.random().toString(36).slice(2, 6)}`,
    postId: post.id,
    title: post.title,
    subtitle: post.heading && post.heading !== post.title ? post.heading : null,
    kicker: options.kicker ?? (post.category || null),
    author: post.author || 'মাভাবিপ্রবি প্রতিনিধি',
    category: post.category || 'ক্যাম্পাস সংবাদ',
    excerpt: truncated,
    highlights: options.includeHighlights ? extractBulletHighlights(rawBody, 3) : null,
    jumpNote: autoJump,
    imageUrl: post.image_url || null,
    imageCaption: post.heading || null,
    span: options.span || 'normal',
    colSpan: options.colSpan,
    highlightColor: options.highlightColor || 'none',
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

  // পাতা ভরার জন্য পর্যাপ্ত সংবাদ পুল নিশ্চিত করা
  const pool = inWindow.length >= 16 ? inWindow : visible.slice(0, 80)
  const requestedPages = Math.max(2, Math.min(16, options.maxPages || 6))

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

  // পাতা ১: প্রথম পাতা (জাতীয় দৈনিকের ৮-কলাম ঘন বিন্যাস: ১ লিড + ১ সেকেন্ড লিড + ১ হাইলাইট বক্স + ৪-৫ অন্যান্য + ১ অ্যাঙ্কর)
  const frontPosts = take(() => true, 8)
  let leadContinuationPost: Post | null = null

  if (frontPosts.length > 0) {
    usedTitles.add('প্রথম পাতা')
    const leadRawClean = stripHtmlToCleanText(frontPosts[0].body || frontPosts[0].summary || '')
    const hasLeadContinuation = leadRawClean.length > 620
    if (hasLeadContinuation) leadContinuationPost = frontPosts[0]

    pages.push({
      id: `page-1-${Date.now()}`,
      pageNumber: 1,
      sectionTitle: 'প্রথম পাতা',
      layout: 'front',
      pageMode: 'dynamic',
      items: frontPosts.map((p, idx) => {
        if (idx === 0) {
          return postToArticleItem(p, {
            span: 'lead',
            colSpan: 5,
            maxChars: 640,
            includeHighlights: true,
            jumpNote: hasLeadContinuation ? '▶ পৃষ্ঠা ২ ক. ১' : null,
          })
        }
        if (idx === 1) {
          return postToArticleItem(p, {
            span: 'second-lead',
            colSpan: 3,
            maxChars: 420,
            includeHighlights: true,
          })
        }
        if (idx === 2) {
          return postToArticleItem(p, {
            span: 'box',
            colSpan: 2,
            highlightColor: 'sky',
            maxChars: 310,
          })
        }
        if (idx === frontPosts.length - 1 && frontPosts.length >= 6) {
          return postToArticleItem(p, {
            span: 'anchor',
            colSpan: 4,
            maxChars: 420,
          })
        }
        return postToArticleItem(p, {
          span: 'normal',
          colSpan: 2,
          maxChars: 300,
        })
      }),
    })
  }

  // বিষয়ভিত্তিক পাতা সাজানোর হেল্পার
  const addThemedPage = (
    title: string,
    layout: EpaperPageLayout,
    predicate: (p: Post) => boolean,
    extraTopItem?: EpaperArticleItem | null
  ) => {
    if (pages.length >= requestedPages - 1) return
    let chunk = take(predicate, 7)
    // যদি নির্দিষ্ট ক্যাটাগরিতে খুব কম নিউজ থাকে তবে সাধারণ পুল থেকে নিয়ে পাতাটি পূর্ণ করা
    if (chunk.length < 4) {
      const topUp = take(() => true, 6 - chunk.length)
      chunk = [...chunk, ...topUp]
    }
    if (chunk.length === 0) return

    usedTitles.add(title)
    const items: EpaperArticleItem[] = []

    if (extraTopItem) {
      items.push(extraTopItem)
    }

    chunk.forEach((p, idx) => {
      if (idx === 0 && !extraTopItem) {
        items.push(
          postToArticleItem(p, {
            span: 'lead',
            colSpan: 5,
            maxChars: 560,
            includeHighlights: true,
          })
        )
      } else if (idx === 1) {
        items.push(
          postToArticleItem(p, {
            span: 'box',
            colSpan: 3,
            highlightColor: layout === 'editorial' ? 'amber' : 'sky',
            maxChars: 340,
          })
        )
      } else if (idx === 2) {
        items.push(
          postToArticleItem(p, {
            span: 'wide',
            colSpan: 4,
            maxChars: 420,
          })
        )
      } else {
        items.push(
          postToArticleItem(p, {
            span: 'normal',
            colSpan: 2,
            maxChars: 320,
          })
        )
      }
    })

    pages.push({
      id: `page-${pages.length + 1}-${Date.now()}`,
      pageNumber: pages.length + 1,
      sectionTitle: title,
      layout,
      pageMode: 'dynamic',
      items,
    })
  }

  // পাতা ২: ক্যাম্পাস ও শিক্ষাঙ্গন (প্রথম পাতার লিড নিউজের বাকি অংশসহ)
  const continuationItem: EpaperArticleItem | null = leadContinuationPost
    ? {
        id: `cont-${leadContinuationPost.id}-${Date.now()}`,
        postId: leadContinuationPost.id,
        title: leadContinuationPost.title,
        kicker: 'প্রথম পৃষ্ঠার পর',
        subtitle: 'বিস্তারিত অংশ',
        author: leadContinuationPost.author || 'মাভাবিপ্রবি প্রতিনিধি',
        category: leadContinuationPost.category || 'ক্যাম্পাস',
        excerpt: stripHtmlToCleanText(
          leadContinuationPost.body || leadContinuationPost.summary || ''
        ).slice(560, 1300),
        span: 'box',
        colSpan: 3,
        highlightColor: 'amber',
        jumpNote: '◀ প্রথম পৃষ্ঠা থেকে সংযুক্ত',
      }
    : null

  addThemedPage(
    'ক্যাম্পাস ও শিক্ষাঙ্গন',
    'news',
    (p) =>
      /ক্যাম্পাস|শিক্ষা|একাডেমিক|গবেষণা|প্রশাসন|ছাত্র|বিশ্ববিদ্যালয়|চাকরি|স্কলারশিপ/i.test(
        p.category || ''
      ),
    continuationItem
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

  // পাতা ৬: ফিচার, সাহিত্য ও প্রযুক্তি
  addThemedPage('ফিচার ও প্রযুক্তি', 'feature', (p) =>
    /ফিচার|প্রযুক্তি|বিজ্ঞান|সাহিত্য|লাইফ|ধর্ম|পরিবেশ/i.test(p.category || '')
  )

  // পাতা ৭: খেলা ও সংস্কৃতি
  addThemedPage(
    'খেলা ও সংস্কৃতি',
    templateId === 'magazine-color' ? 'feature' : 'sports',
    (p) => /খেলা|ক্রীড়া|সংস্কৃতি|বিনোদন|ফিল্ম/i.test(p.category || '')
  )

  // অতিরিক্ত পাতা (যদি ৮/১২/১৬ পাতা চাওয়া হয় এবং সংবাদ বাকি থাকে)
  const candidateTitles = [
    'বাংলার মুখ / সারাদেশ',
    'বিশেষ প্রতিবেদন',
    'ক্যাম্পাস পরিক্রমা',
    'সাহিত্য ও জীবন',
    'অনুসন্ধানী সংবাদ',
    'তথ্য ও প্রযুক্তি',
    'নগর মহানগর',
    'শিল্প ও বাণিজ্য',
  ]
  let cIdx = 0
  while (usedIds.size < pool.length && pages.length < requestedPages - 1) {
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
      pageMode: 'dynamic',
      items: chunk.map((p, idx) =>
        postToArticleItem(p, {
          span: idx === 0 ? 'lead' : idx === 1 ? 'box' : idx === 2 ? 'wide' : 'normal',
          colSpan: idx === 0 ? 5 : idx === 1 ? 3 : idx === 2 ? 4 : 2,
          highlightColor: idx === 1 ? 'rose' : 'none',
          maxChars: idx === 0 ? 500 : 340,
          includeHighlights: idx === 0,
        })
      ),
    })
  }

  // শেষ পৃষ্ঠা: সবসময় স্বতন্ত্র 'শেষ পৃষ্ঠা' নাম ও 'back' লেআউট (খালি থাকবে না)
  let backPosts = take(() => true, 7)
  if (backPosts.length < 3 && pool.length > 0) {
    // যদি সব পোস্ট শেষ হয়ে যায় তবু শেষ পাতা ভরাট রাখতে সাম্প্রতিক কিছু খবর নেওয়া
    const extraFallback = pool.filter((p) => !backPosts.some((b) => b.id === p.id)).slice(0, 5)
    backPosts = [...backPosts, ...extraFallback.slice(0, Math.max(0, 5 - backPosts.length))]
  }

  if (pages.length < requestedPages || pages.length === 1) {
    pages.push({
      id: `page-back-${Date.now()}`,
      pageNumber: pages.length + 1,
      sectionTitle: 'শেষ পৃষ্ঠা',
      layout: 'back',
      pageMode: 'dynamic',
      items: backPosts.map((p, idx) =>
        postToArticleItem(p, {
          span: idx === 0 ? 'lead' : idx === 1 ? 'box' : idx === 2 ? 'wide' : 'normal',
          colSpan: idx === 0 ? 5 : idx === 1 ? 3 : idx === 2 ? 4 : 2,
          highlightColor: idx === 1 ? 'emerald' : 'none',
          maxChars: idx === 0 ? 540 : 340,
          includeHighlights: idx === 0,
        })
      ),
    })
  } else if (pages.length > 1) {
    const lastPage = pages[pages.length - 1]
    lastPage.sectionTitle = 'শেষ পৃষ্ঠা'
    lastPage.layout = 'back'
  }

  const nowIso = new Date().toISOString()
  const defaultEdLabel =
    options.editionLabel?.trim() ||
    (frequency === 'daily'
      ? 'প্রথম সংস্করণ'
      : frequency === 'weekly'
        ? 'সাপ্তাহিক সংখ্যা'
        : 'মাসিক সংখ্যা')

  return {
    id: buildEpaperEditionId(frequency, date),
    date,
    frequency,
    editionLabel: defaultEdLabel,
    volumeLabel: options.volumeLabel?.trim() || 'বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ',
    templateId,
    tagline: 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা',
    pages: pages.slice(0, requestedPages).map((pg, idx) => ({ ...pg, pageNumber: idx + 1 })),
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

export async function getEpaperDefaultSettings(): Promise<EpaperDefaultSettings> {
  return await readAppConfigValue<EpaperDefaultSettings>(KEY_EPAPER_DEFAULTS, {
    defaultTemplateId: 'kaler-kantho',
    defaultMaxPages: 6,
  })
}

export async function saveEpaperDefaultSettings(
  token: string,
  settings: EpaperDefaultSettings
): Promise<void> {
  await writeAppConfigValue(token, KEY_EPAPER_DEFAULTS, settings)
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
  const resolvedId = buildEpaperEditionId(edition.frequency, edition.date)
  const normalized: EpaperEdition = {
    ...edition,
    id: resolvedId,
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
