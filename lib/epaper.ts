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
  | 'prothom-alo'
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

export type EpaperHighlightColor = 'none' | 'sky' | 'amber' | 'rose' | 'emerald' | 'slate'

export type EpaperPageMode = 'dynamic' | 'image'

export interface EpaperHotspot {
  id: string
  x: number
  y: number
  w: number
  h: number
  title: string
  category?: string | null
  author?: string | null
  postId?: string | null
  body?: string | null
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
  fullExcerpt?: string | null
  isHeadlineOnly?: boolean
  highlights?: string[] | null
  jumpNote?: string | null
  jumpTargetPage?: number | null
  imageUrl?: string | null
  imageCaption?: string | null
  photoCredit?: string | null
  hasDropCap?: boolean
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
  pageMode?: EpaperPageMode
  pageImageUrl?: string | null
  hotspots?: EpaperHotspot[]
  overflowHeadlineItems?: EpaperArticleItem[]
  items: EpaperArticleItem[]
}

export interface EpaperEdition {
  id: string
  date: string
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
    id: 'prothom-alo',
    nameBn: 'প্রথম আলো আধুনিক',
    subtitleBn: 'নিউজপ্রিন্ট শেডিং (#FAF9F6), স্কাইবক্স ও Noto Serif Bengali',
    accentHex: '#d91e2b',
    secondaryHex: '#0f766e',
    headerBgHex: '#FAF9F6',
    paperTintHex: '#FAF9F6',
    badgeText: 'প্রথম আলো ক্লাসিক',
  },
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
  front: 'প্রথম পাতা (শিরোনাম ও ছবির সূচি)',
  news: 'সংবাদ পাতা (বিস্তারিত কলাম)',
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
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\bwww\.\S+/gi, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function truncateNewspaperText(text: string, maxChars = 12000): string {
  const clean = stripHtmlToCleanText(text)
  if (clean.length <= maxChars) return clean
  const cut = clean.slice(0, maxChars)
  const lastSentence = Math.max(cut.lastIndexOf('।'), cut.lastIndexOf('.'))
  if (lastSentence > maxChars * 0.65) {
    return cut.slice(0, lastSentence + 1)
  }
  const lastSpace = cut.lastIndexOf(' ')
  return `${lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut}`
}

function splitAtSentenceBoundary(text: string, approxChars: number): [string, string] {
  if (text.length <= approxChars) return [text, '']
  const window = text.slice(0, approxChars)
  const idx = Math.max(window.lastIndexOf('।'), window.lastIndexOf('\n'), window.lastIndexOf('.'))
  const splitPoint = idx > approxChars * 0.55 ? idx + 1 : approxChars
  return [text.slice(0, splitPoint).trim(), text.slice(splitPoint).trim()]
}

function extractBulletHighlights(rawText: string, maxBullets = 3): string[] {
  const clean = stripHtmlToCleanText(rawText)
  if (clean.length < 280) return []
  const sentences = clean
    .split(/[।\n!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 95)

  if (sentences.length < 2) return []
  return sentences.slice(0, maxBullets)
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
    fullLineBn: `${weekdayBn}, ${gregorianBn} • ${bengaliBn} • ${hijriBn}`,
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
    includeHighlights?: boolean
    jumpNote?: string | null
    jumpTargetPage?: number | null
    kicker?: string | null
    customBody?: string | null
    isHeadlineOnly?: boolean
    hasDropCap?: boolean
    omitImage?: boolean
  } = {}
): EpaperArticleItem {
  const rawBody = options.customBody ?? (post.body || post.summary || post.heading || '')
  const cleanFull = stripHtmlToCleanText(rawBody)

  const headingClean = post.heading ? stripHtmlToCleanText(post.heading) : ''
  const isShortKicker =
    headingClean.length >= 4 && headingClean.length <= 36 && headingClean !== post.title.trim()

  const showSubtitle =
    !options.isHeadlineOnly &&
    headingClean.length > 36 &&
    headingClean.length <= 130 &&
    headingClean !== post.title.trim()
      ? headingClean
      : null

  // সাংবাদিক বাইলাইনে পেশাদার বুলেট পয়েন্ট (যেমন: ■ নিজস্ব প্রতিবেদক)
  let formattedAuthor = post.author?.trim() || 'নিজস্ব প্রতিবেদক'
  if (!formattedAuthor.startsWith('■')) {
    formattedAuthor = `■ ${formattedAuthor}`
  }

  // সংবাদের ধরন অনুযায়ী স্বয়ংক্রিয় কালার শেডিং ও ফটো ক্রেডিট
  let dynamicHighlightColor: EpaperHighlightColor = options.highlightColor || 'none'
  const cat = (post.category || '').toLowerCase()
  if (dynamicHighlightColor === 'none' && !options.isHeadlineOnly) {
    if (/মতামত|সম্পাদকীয়|কলাম|বিশ্লেষণ/.test(cat)) {
      dynamicHighlightColor = 'amber'
    } else if (/চাকরি|বিজ্ঞপ্তি|স্কলারশিপ/.test(cat)) {
      dynamicHighlightColor = 'sky'
    } else if (/বিশেষ|অনুসন্ধান|জরুরি/.test(cat)) {
      dynamicHighlightColor = 'rose'
    }
  }

  const assignedPhotoCredit = post.image_url ? 'ছবি: মাভাবিপ্রবি রিপোর্টার্স ইউনিটি' : null

  return {
    id: `art-${post.id}-${Math.random().toString(36).slice(2, 6)}`,
    postId: post.id,
    title: post.title,
    subtitle: showSubtitle,
    kicker: options.kicker ?? (isShortKicker ? headingClean : post.category || null),
    author: formattedAuthor,
    category: post.category || 'ক্যাম্পাস সংবাদ',
    excerpt: options.isHeadlineOnly ? '' : cleanFull,
    fullExcerpt: cleanFull,
    isHeadlineOnly: Boolean(options.isHeadlineOnly),
    hasDropCap: options.hasDropCap ?? (options.span === 'lead' && !options.isHeadlineOnly),
    highlights:
      !options.isHeadlineOnly && options.includeHighlights
        ? extractBulletHighlights(rawBody, 3)
        : null,
    jumpNote: options.jumpNote ?? null,
    jumpTargetPage: options.jumpTargetPage ?? null,
    imageUrl: options.omitImage ? null : post.image_url || null,
    imageCaption: null,
    photoCredit: assignedPhotoCredit,
    span: options.span || 'normal',
    colSpan: options.colSpan,
    highlightColor: dynamicHighlightColor,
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

  const pool = inWindow.length >= 24 ? inWindow : visible.slice(0, 140)
  const requestedPages = Math.max(2, Math.min(16, options.maxPages || 6))

  const detailPages: EpaperPage[] = []
  const usedIds = new Set<string>()
  const usedTitles = new Set<string>()
  const postToDetailLoc = new Map<string, { page: number; col: number }>()
  const pageBuckets: Post[][] = []

  const getCost = (p: Post) =>
    stripHtmlToCleanText(p.body || p.summary || p.heading || '').length + (p.image_url ? 260 : 0)

  const takeByStrictBudget = (
    predicate: (p: Post) => boolean,
    targetBudget: number,
    hardCapBudget: number,
    minCount: number,
    maxCount: number
  ): Post[] => {
    const chosen: Post[] = []
    let chars = 0

    const tryAdd = (p: Post): boolean => {
      const cost = getCost(p)
      if (chosen.length >= minCount && chars + cost > hardCapBudget) {
        return false
      }
      usedIds.add(p.id)
      chosen.push(p)
      chars += cost
      return true
    }

    for (const p of pool) {
      if (usedIds.has(p.id)) continue
      if (predicate(p)) {
        tryAdd(p)
        if (chosen.length >= maxCount || (chosen.length >= minCount && chars >= targetBudget)) {
          return chosen
        }
      }
    }

    for (const p of pool) {
      if (usedIds.has(p.id)) continue
      tryAdd(p)
      if (chosen.length >= maxCount || (chosen.length >= minCount && chars >= targetBudget)) {
        return chosen
      }
    }

    if (chosen.length < minCount && pool.length > 0) {
      for (const p of pool) {
        if (chosen.some((c) => c.id === p.id)) continue
        const cost = getCost(p)
        if (chosen.length >= 3 && chars + cost > hardCapBudget) continue
        chosen.push(p)
        chars += cost
        if (chosen.length >= minCount || (chosen.length >= 3 && chars >= targetBudget)) break
      }
    }

    return chosen
  }

  const estimateColumn = (idx: number, totalCount: number): number => {
    if (idx === 0) return 1
    if (idx === 1) return 6
    const flowCount = Math.max(1, totalCount - 2)
    const flowIdx = idx - 2
    return Math.min(4, Math.floor((flowIdx / flowCount) * 4) + 1)
  }

  const addDetailPage = (
    title: string,
    layout: EpaperPageLayout,
    predicate: (p: Post) => boolean,
    targetBudget = 6300,
    hardCapBudget = 7300
  ) => {
    if (detailPages.length >= requestedPages - 2) return
    const chunk = takeByStrictBudget(predicate, targetBudget, hardCapBudget, 3, 9)
    if (chunk.length === 0) return

    const assignedPageNum = detailPages.length + 2
    usedTitles.add(title)
    pageBuckets.push(chunk)

    chunk.forEach((p, idx) => {
      if (!postToDetailLoc.has(p.id)) {
        postToDetailLoc.set(p.id, {
          page: assignedPageNum,
          col: estimateColumn(idx, chunk.length),
        })
      }
    })

    detailPages.push({
      id: `page-${assignedPageNum}-${Date.now()}`,
      pageNumber: assignedPageNum,
      sectionTitle: title,
      layout,
      pageMode: 'dynamic',
      items: chunk.map((p, idx) =>
        postToArticleItem(p, {
          span: idx === 0 ? 'lead' : idx === 1 ? 'box' : 'normal',
          colSpan: idx === 0 ? 5 : idx === 1 ? 3 : 2,
          highlightColor: idx === 1 ? (layout === 'editorial' ? 'amber' : 'sky') : 'none',
          includeHighlights: idx === 0,
          hasDropCap: idx === 0,
        })
      ),
    })
  }

  addDetailPage(
    'ক্যাম্পাস ও বিস্তারিত সংবাদ',
    'news',
    (p) =>
      /ক্যাম্পাস|শিক্ষা|একাডেমিক|গবেষণা|প্রশাসন|ছাত্র|বিশ্ববিদ্যালয়|চাকরি|স্কলারশিপ/i.test(
        p.category || ''
      ),
    5000,
    5900
  )

  if (requestedPages >= 4) {
    addDetailPage('জাতীয় ও রাজনীতি', 'news', (p) =>
      /জাতীয়|রাজনীতি|সারাদেশ|আইন|আদালত|পরিবহন|নির্বাচন/i.test(p.category || '')
    )
  }

  if (requestedPages >= 5) {
    if (requestedPages <= 6) {
      addDetailPage(
        'সম্পাদকীয় ও অর্থনীতি',
        'editorial',
        (p) =>
          /সম্পাদক|মতামত|বিশ্লেষণ|অর্থনীতি|বাণিজ্য|আন্তর্জাতিক|বিশ্ব|কলাম|সাক্ষাৎকার/i.test(
            p.category || ''
          ),
        5800,
        6900
      )
    } else {
      addDetailPage(
        'সম্পাদকীয় ও মতামত',
        'editorial',
        (p) => /সম্পাদক|মতামত|বিশ্লেষণ|কলাম|সাক্ষাৎকার|সাহিত্য/i.test(p.category || ''),
        5800,
        6900
      )
      addDetailPage('দেশ-বিদেশ ও অর্থনীতি', 'news', (p) =>
        /অর্থনীতি|বাণিজ্য|আন্তর্জাতিক|বিশ্ব|বিজ্ঞান|প্রযুক্তি|প্রবাস|সোশ্যাল/i.test(
          p.category || ''
        )
      )
    }
  }

  if (requestedPages >= 6) {
    addDetailPage(
      requestedPages <= 6 ? 'খেলা, সংস্কৃতি ও ফিচার' : 'খেলা ও সংস্কৃতি',
      templateId === 'magazine-color' ? 'feature' : 'sports',
      (p) =>
        /খেলা|ক্রীড়া|সংস্কৃতি|বিনোদন|ফিল্ম|ফিচার|বিজ্ঞান|প্রযুক্তি|সাহিত্য|লাইফ|ধর্ম|পরিবেশ/i.test(
          p.category || ''
        )
    )
  }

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
  while (detailPages.length < requestedPages - 2) {
    const chunk = takeByStrictBudget(() => true, 6300, 7300, 3, 9)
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
      sectionTitle = `সংবাদ পরিক্রমা (${toBnDigits(detailPages.length + 2)})`
    }
    usedTitles.add(sectionTitle)

    const assignedPageNum = detailPages.length + 2
    pageBuckets.push(chunk)
    chunk.forEach((p, idx) => {
      if (!postToDetailLoc.has(p.id)) {
        postToDetailLoc.set(p.id, {
          page: assignedPageNum,
          col: estimateColumn(idx, chunk.length),
        })
      }
    })

    detailPages.push({
      id: `page-extra-${assignedPageNum}-${Date.now()}`,
      pageNumber: assignedPageNum,
      sectionTitle,
      layout: 'news',
      pageMode: 'dynamic',
      items: chunk.map((p, idx) =>
        postToArticleItem(p, {
          span: idx === 0 ? 'lead' : idx === 1 ? 'box' : 'normal',
          colSpan: idx === 0 ? 5 : idx === 1 ? 3 : 2,
          highlightColor: idx === 1 ? 'rose' : 'none',
          includeHighlights: idx === 0,
        })
      ),
    })
  }

  const backPosts = takeByStrictBudget(() => true, 6000, 7000, 3, 8)
  const backPageNum = detailPages.length + 2
  pageBuckets.push(backPosts)
  backPosts.forEach((p, idx) => {
    if (!postToDetailLoc.has(p.id)) {
      postToDetailLoc.set(p.id, {
        page: backPageNum,
        col: estimateColumn(idx, backPosts.length),
      })
    }
  })

  detailPages.push({
    id: `page-back-${Date.now()}`,
    pageNumber: backPageNum,
    sectionTitle: 'শেষ পৃষ্ঠা',
    layout: 'back',
    pageMode: 'dynamic',
    items: backPosts.map((p, idx) =>
      postToArticleItem(p, {
        span: idx === 0 ? 'lead' : idx === 1 ? 'box' : 'normal',
        colSpan: idx === 0 ? 5 : idx === 1 ? 3 : 2,
        highlightColor: idx === 1 ? 'emerald' : 'none',
        includeHighlights: idx === 0,
        hasDropCap: idx === 0,
      })
    ),
  })

  const interleaved: Post[] = []
  const seenShowcase = new Set<string>()
  const maxBucketLen = Math.max(0, ...pageBuckets.map((b) => b.length))
  for (let r = 0; r < maxBucketLen; r++) {
    for (const bucket of pageBuckets) {
      const p = bucket[r]
      if (p && !seenShowcase.has(p.id)) {
        seenShowcase.add(p.id)
        interleaved.push(p)
      }
    }
  }

  const withImg = interleaved.filter((p) => Boolean(p.image_url))
  const withoutImg = interleaved.filter((p) => !p.image_url)
  const showcasePool = [...withImg, ...withoutImg]

  const frontShowcase = showcasePool.slice(0, 11)
  const overflowCandidates = showcasePool
    .slice(11)
    .filter((p) => (postToDetailLoc.get(p.id)?.page || 2) > 2)
  const overflowShowcase = (overflowCandidates.length >= 4
    ? overflowCandidates
    : showcasePool.slice(11)
  ).slice(0, 4)

  const toFrontShowcaseItem = (
    p: Post,
    span: EpaperArticleItem['span'],
    colSpan: EpaperArticleItem['colSpan'],
    highlightColor: EpaperHighlightColor = 'none'
  ): EpaperArticleItem => {
    const loc = postToDetailLoc.get(p.id) || { page: 2, col: 1 }
    return postToArticleItem(p, {
      span,
      colSpan,
      highlightColor,
      isHeadlineOnly: true,
      jumpNote: `পৃষ্ঠা ${toBnDigits(loc.page)}, কলাম ${toBnDigits(loc.col)} →`,
      jumpTargetPage: loc.page,
    })
  }

  const frontPage: EpaperPage = {
    id: `page-1-${Date.now()}`,
    pageNumber: 1,
    sectionTitle: 'প্রথম পাতা',
    layout: 'front',
    pageMode: 'dynamic',
    items: frontShowcase.map((p, idx) => {
      if (idx === 0) return toFrontShowcaseItem(p, 'lead', 5)
      if (idx === 1) return toFrontShowcaseItem(p, 'second-lead', 3)
      if (idx === 2) return toFrontShowcaseItem(p, 'box', 3, 'sky')
      return toFrontShowcaseItem(p, 'normal', 2)
    }),
  }

  if (overflowShowcase.length > 0 && detailPages.length > 0) {
    detailPages[0].overflowHeadlineItems = overflowShowcase.map((p) =>
      toFrontShowcaseItem(p, 'normal', 2)
    )
  }

  const allPages = [frontPage, ...detailPages].slice(0, requestedPages)

  const nowIso = new Date().toISOString()
  const defaultEdLabel = options.editionLabel?.trim() || 'ক্যাম্পাস ও জাতীয় সংস্করণ'

  return {
    id: buildEpaperEditionId(frequency, date),
    date,
    frequency,
    editionLabel: defaultEdLabel,
    volumeLabel: options.volumeLabel?.trim() || 'বর্ষ ১ • সংখ্যা ১',
    templateId,
    tagline: 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা',
    pages: allPages.map((pg, idx) => ({ ...pg, pageNumber: idx + 1 })),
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
    defaultTemplateId: 'prothom-alo',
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
