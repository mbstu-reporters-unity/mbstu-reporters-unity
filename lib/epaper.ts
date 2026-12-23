import { getPost, SB_KEY, SB_URL, type Post } from './sb'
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
  | 'jugantor'
  | 'ittefaq'
  | 'amar-desh'
  | 'kaler-kantho'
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

export type EpaperPageMode = 'dynamic' | 'image' | 'custom-grid'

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
  jumpTargetColumn?: number | null
  imageUrl?: string | null
  imageCaption?: string | null
  photoCredit?: string | null
  hasDropCap?: boolean
  span?: 'lead' | 'second-lead' | 'wide' | 'normal' | 'box' | 'anchor'
  colSpan?: 1 | 2 | 3 | 4 | 5 | 6 | 8
  highlightColor?: EpaperHighlightColor

  gridColStart?: number | null
  gridColSpan?: number | null
  gridRowStart?: number | null
  gridRowSpan?: number | null
  imageWidthPct?: number | null
  imageHeightPx?: number | null
  imageFit?: 'cover' | 'contain' | null
  imageAlign?: 'left' | 'center' | 'right' | null
  titleFontSizePx?: number | null
  bodyFontSizePx?: number | null
  creditFontSizePx?: number | null
  titleBgColor?: string | null
  titleTextColor?: string | null
  bodyBgColor?: string | null
  assignedColumnNumber?: number | null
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
  items: EpaperArticleItem[]

  gridColumns?: number
  gridRows?: number
  colWidths?: number[]
  rowHeights?: number[]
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
    nameBn: 'থিম ১: নিউজপ্রিন্ট ক্লাসিক',
    subtitleBn: 'নিউজপ্রিন্ট শেডিং (#FAF9F6), লাল-সবুজ অ্যাক্সেন্ট ও পরিচ্ছন্ন স্কাইবক্স',
    accentHex: '#d91e2b',
    secondaryHex: '#0f766e',
    headerBgHex: '#FAF9F6',
    paperTintHex: '#FAF9F6',
    badgeText: 'থিম ১',
  },
  {
    id: 'jugantor',
    nameBn: 'থিম ২: গাঢ় নেভি ব্রডশিট',
    subtitleBn: 'গাঢ় নেভি-ব্লু ও লাল স্ট্রিপ, গোলাকার কানের বক্স ও নীল টিন্ট',
    accentHex: '#0f172a',
    secondaryHex: '#dc2626',
    headerBgHex: '#f8fafc',
    paperTintHex: '#fcfcfd',
    badgeText: 'থিম ২',
  },
  {
    id: 'ittefaq',
    nameBn: 'থিম ৩: ঐতিহ্যবাহী ডাবল-রুল',
    subtitleBn: 'গভীর নেভি (#002B49) ও সোনালি অ্যাক্সেন্ট, ক্লাসিক ডাবল বর্ডার',
    accentHex: '#002b49',
    secondaryHex: '#b45309',
    headerBgHex: '#faf8f2',
    paperTintHex: '#fbf9f4',
    badgeText: 'থিম ৩',
  },
  {
    id: 'amar-desh',
    nameBn: 'থিম ৪: জাতীয় সবুজ-লাল রিবন',
    subtitleBn: 'সবুজ ও লাল ফিতা রিবন, সুবিন্যস্ত গ্রিড ও পরিচ্ছন্ন ফোলিও',
    accentHex: '#c8102e',
    secondaryHex: '#065f46',
    headerBgHex: '#ffffff',
    paperTintHex: '#ffffff',
    badgeText: 'থিম ৪',
  },
  {
    id: 'kaler-kantho',
    nameBn: 'থিম ৫: রক্তিম লাল ও কালো',
    subtitleBn: 'গাঢ় লাল ও কালো শিরোনাম, বর্ডারড বক্স ও শার্প কলাম লাইন',
    accentHex: '#b91c1c',
    secondaryHex: '#0f172a',
    headerBgHex: '#ffffff',
    paperTintHex: '#fffdf9',
    badgeText: 'থিম ৫',
  },
  {
    id: 'magazine-color',
    nameBn: 'থিম ৬: রঙিন ফিচার ম্যাগাজিন',
    subtitleBn: 'গ্রেডিয়েন্ট ব্যানার, বড় ফটো-গ্রিড ও বিশেষ ফিচার সাজসজ্জা',
    accentHex: '#be185d',
    secondaryHex: '#7c3aed',
    headerBgHex: '#fff1f2',
    paperTintHex: '#fffbfa',
    badgeText: 'থিম ৬',
  },
  {
    id: 'daily-star',
    nameBn: 'থিম ৭: মিনিমাল এডিটোরিয়াল',
    subtitleBn: 'সেরিফ হেডলাইন, পাতলা বর্ডার ও সাদা-কালো প্রিমিয়াম কলাম',
    accentHex: '#111827',
    secondaryHex: '#1d4ed8',
    headerBgHex: '#ffffff',
    paperTintHex: '#fdfcf8',
    badgeText: 'থিম ৭',
  },
]

export const FREQUENCY_LABELS: Record<EpaperFrequency, string> = {
  daily: 'দৈনিক',
  weekly: 'সাপ্তাহিক',
  monthly: 'মাসিক',
}

export const LAYOUT_LABELS: Record<EpaperPageLayout, string> = {
  front: 'প্রথম/দ্বিতীয় পাতা (শিরোনাম ও ছবির সূচি)',
  news: 'সংবাদ পাতা (বিস্তারিত কলাম)',
  editorial: 'সম্পাদকীয় ও মতামত',
  feature: 'ফিচার ও ম্যাগাজিন',
  sports: 'খেলা ও সংস্কৃতি',
  back: 'শেষ পাতা (বিস্তারিত)',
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
    .replace(/<\/div>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/https?:\/\/\S+/g, '')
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

export function detectPhotoCredit(post: Post): string | null {
  const extra = post as unknown as Record<string, unknown>
  const candidateFields = [
    extra.photo_credit,
    extra.image_credit,
    extra.photoCredit,
    extra.imageCredit,
    extra.media_credit,
    extra.credit,
    extra.photo_caption,
    extra.image_caption,
    extra.caption,
  ]

  for (const val of candidateFields) {
    if (typeof val === 'string' && val.trim().length >= 2) {
      const cleanVal = stripHtmlToCleanText(val).trim()
      if (cleanVal) {
        return /^(?:ছবি|ফটো|Photo)\s*[:ঃ]/i.test(cleanVal) ? cleanVal : `ছবি: ${cleanVal}`
      }
    }
  }

  const rawHtml = `${post.body || ''} ${post.summary || ''} ${post.heading || ''}`
  const figMatch = rawHtml.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)
  if (figMatch && figMatch[1]) {
    const cleanFig = stripHtmlToCleanText(figMatch[1]).trim()
    if (cleanFig.length >= 2 && cleanFig.length <= 65) {
      return /^(?:ছবি|ফটো|Photo)\s*[:ঃ]/i.test(cleanFig) ? cleanFig : `ছবি: ${cleanFig}`
    }
  }

  const cleanText = stripHtmlToCleanText(rawHtml)
  const creditMatch = cleanText.match(
    /(?:ছবির ক্রেডিট|ফটো ক্রেডিট|ছবি|ফটো|Photo Credit|Image Credit|Photo|Credit)\s*[:ঃ\-–]\s*([^\n।()]{2,45})/i
  )
  if (creditMatch && creditMatch[1]) {
    const raw = creditMatch[1].trim()
    return /^(?:ছবি|ফটো|Photo)\s*[:ঃ]/i.test(raw) ? raw : `ছবি: ${raw}`
  }

  if (/রয়টার্স|reuters/i.test(cleanText)) return 'ছবি: রয়টার্স'
  if (/এএফপি|afp/i.test(cleanText)) return 'ছবি: এএফপি'
  if (/বাসস|bss/i.test(cleanText)) return 'ছবি: বাসস'
  if (/ফাইল ছবি/i.test(cleanText)) return 'ছবি: ফাইল ছবি'
  if (/সংগৃহীত/i.test(cleanText)) return 'ছবি: সংগৃহীত'

  return null
}

export async function enrichPostsForEpaper(posts: Post[]): Promise<Post[]> {
  const visible = posts
    .filter((p) => !p.hidden)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

  const result = [...visible]
  const needFetchIndices: number[] = []

  for (let i = 0; i < Math.min(result.length, 100); i++) {
    const p = result[i]
    const extra = p as unknown as Record<string, unknown>
    const bodyLen = stripHtmlToCleanText(p.body).length
    const hasCredit = Boolean(extra.photo_credit || extra.image_credit || extra.image_caption)
    if (bodyLen < 80 || (!hasCredit && p.image_url && bodyLen < 160)) {
      needFetchIndices.push(i)
    }
  }

  const BATCH = 10
  for (let b = 0; b < needFetchIndices.length; b += BATCH) {
    const chunk = needFetchIndices.slice(b, b + BATCH)
    await Promise.all(
      chunk.map(async (idx) => {
        try {
          const full = await getPost(result[idx].id)
          if (full) {
            result[idx] = { ...result[idx], ...full }
          }
        } catch {}
      })
    )
  }

  return result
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

export function postToEpaperArticleItem(
  post: Post,
  options: {
    span?: EpaperArticleItem['span']
    colSpan?: EpaperArticleItem['colSpan']
    highlightColor?: EpaperHighlightColor
    includeHighlights?: boolean
    jumpNote?: string | null
    jumpTargetPage?: number | null
    jumpTargetColumn?: number | null
    kicker?: string | null
    customBody?: string | null
    isHeadlineOnly?: boolean
    hasDropCap?: boolean
    omitImage?: boolean
    assignedColumnNumber?: number | null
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

  let formattedAuthor = post.author?.trim() || 'নিজস্ব প্রতিবেদক'
  if (!formattedAuthor.startsWith('■')) {
    formattedAuthor = `■ ${formattedAuthor}`
  }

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

  const assignedPhotoCredit = post.image_url ? detectPhotoCredit(post) : null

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
    jumpTargetColumn: options.jumpTargetColumn ?? null,
    imageUrl: options.omitImage ? null : post.image_url || null,
    imageCaption: null,
    photoCredit: assignedPhotoCredit,
    span: options.span || 'normal',
    colSpan: options.colSpan,
    highlightColor: dynamicHighlightColor,
    assignedColumnNumber: options.assignedColumnNumber ?? null,
  }
}

/**
 * ২ডি অকুপেন্সি গ্রিড ব্যবহার করে কাস্টম গ্রিডের কার্ডগুলোকে ওভারল্যাপ ও ফাঁকা ছাড়া বসায়
 */
export function packItemsIntoGrid(
  items: EpaperArticleItem[],
  cols = 8
): { items: EpaperArticleItem[]; rowsUsed: number } {
  const safeCols = Math.max(2, Math.min(12, cols))
  const occupied: boolean[][] = []

  const isFree = (r: number, c: number, cs: number, rs: number): boolean => {
    if (c + cs - 1 > safeCols) return false
    for (let rr = r; rr < r + rs; rr++) {
      const rowArr = occupied[rr] || []
      for (let cc = c; cc < c + cs; cc++) {
        if (rowArr[cc]) return false
      }
    }
    return true
  }

  const mark = (r: number, c: number, cs: number, rs: number) => {
    for (let rr = r; rr < r + rs; rr++) {
      if (!occupied[rr]) occupied[rr] = []
      for (let cc = c; cc < c + cs; cc++) {
        occupied[rr][cc] = true
      }
    }
  }

  let maxRow = 1
  const placed: EpaperArticleItem[] = items.map((it, idx) => {
    const isLead = idx === 0 || it.span === 'lead'
    const wantedColSpan = Math.max(
      1,
      Math.min(
        safeCols,
        it.gridColSpan || (isLead ? Math.max(2, Math.ceil(safeCols / 2)) : Math.max(1, Math.floor(safeCols / 4) || 2))
      )
    )
    const wantedRowSpan = Math.max(1, Math.min(4, it.gridRowSpan || (isLead ? 2 : 1)))

    let placedRow = 1
    let placedCol = 1
    let found = false

    for (let r = 1; r <= 30 && !found; r++) {
      for (let c = 1; c <= safeCols - wantedColSpan + 1; c++) {
        if (isFree(r, c, wantedColSpan, wantedRowSpan)) {
          placedRow = r
          placedCol = c
          found = true
          break
        }
      }
    }

    mark(placedRow, placedCol, wantedColSpan, wantedRowSpan)
    maxRow = Math.max(maxRow, placedRow + wantedRowSpan - 1)

    return {
      ...it,
      gridColStart: placedCol,
      gridColSpan: wantedColSpan,
      gridRowStart: placedRow,
      gridRowSpan: wantedRowSpan,
      imageWidthPct: it.imageWidthPct || 100,
      imageHeightPx: it.imageHeightPx || (isLead ? 210 : 120),
      imageFit: it.imageFit || 'cover',
      imageAlign: it.imageAlign || 'center',
      titleFontSizePx: it.titleFontSizePx || (isLead ? 24 : 15),
      bodyFontSizePx: it.bodyFontSizePx || 11,
      creditFontSizePx: it.creditFontSizePx || 8.5,
      assignedColumnNumber: placedCol,
    }
  })

  // কোনো সারির ডান পাশে খালি কলাম পড়ে থাকলে সেই সারির শেষ কার্ডটি প্রসারিত করে ফাঁকা বন্ধ করা
  for (let r = 1; r <= maxRow; r++) {
    const rowItems = placed
      .filter((it) => {
        const rs = it.gridRowStart || 1
        const rspan = it.gridRowSpan || 1
        return r >= rs && r < rs + rspan
      })
      .sort((a, b) => (a.gridColStart || 1) - (b.gridColStart || 1))

    if (rowItems.length === 0) continue
    const last = rowItems[rowItems.length - 1]
    const lastStart = last.gridColStart || 1
    const lastSpan = last.gridColSpan || 1
    const lastEnd = lastStart + lastSpan - 1

    if (lastEnd < safeCols) {
      let canExpandTo = safeCols
      const lRowStart = last.gridRowStart || 1
      const lRowSpan = last.gridRowSpan || 1
      for (let c = lastEnd + 1; c <= safeCols; c++) {
        let blocked = false
        for (let rr = lRowStart; rr < lRowStart + lRowSpan; rr++) {
          if (occupied[rr]?.[c]) {
            blocked = true
            break
          }
        }
        if (blocked) {
          canExpandTo = c - 1
          break
        }
      }
      if (canExpandTo > lastEnd) {
        const newSpan = canExpandTo - lastStart + 1
        mark(lRowStart, lastEnd + 1, newSpan - lastSpan, lRowSpan)
        last.gridColSpan = newSpan
      }
    }
  }

  return { items: placed, rowsUsed: Math.max(1, maxRow) }
}

function computePageColumnForItem(pg: EpaperPage, itemIdx: number): number {
  const item = pg.items[itemIdx]
  if (!item) return 1

  if (pg.pageMode === 'custom-grid' && item.gridColStart && item.gridColStart > 0) {
    return item.gridColStart
  }

  if (pg.layout === 'front' || pg.items.every((it) => Boolean(it.isHeadlineOnly))) {
    if (item.span === 'lead') return 1
    if (item.span === 'second-lead' || item.span === 'box') return 6
    const regIndex = pg.items
      .filter((it) => it.span !== 'lead' && it.span !== 'second-lead' && it.span !== 'box')
      .findIndex((it) => it.id === item.id)
    if (regIndex >= 0) return (regIndex % 4) * 2 + 1
    return 1
  }

  if (item.span === 'lead') return 1
  if (item.span === 'second-lead' || item.span === 'box') return 6

  const regularItems = pg.items.filter(
    (it) => it.span !== 'lead' && it.span !== 'second-lead' && it.span !== 'box'
  )
  const regIdx = regularItems.findIndex((it) => it.id === item.id)
  if (regIdx < 0) return 1

  const colCount = pg.layout === 'editorial' ? 2 : Math.min(4, Math.max(1, regularItems.length))
  const colIdx = Math.min(colCount - 1, Math.floor((regIdx / Math.max(1, regularItems.length)) * colCount))
  return colIdx + 1
}

export function recalculateEditionReferences(edition: EpaperEdition): EpaperEdition {
  const normalizedPages: EpaperPage[] = edition.pages.map((pg, idx) => ({
    ...pg,
    pageNumber: idx + 1,
    items: pg.items.map((it, itemIdx) => ({
      ...it,
      assignedColumnNumber: computePageColumnForItem(pg, itemIdx),
    })),
  }))

  const detailLocMap = new Map<string, { page: number; col: number }>()
  for (const pg of normalizedPages) {
    const isIndexShowcase = pg.pageNumber <= 2 && pg.items.every((it) => Boolean(it.isHeadlineOnly))
    if (isIndexShowcase) continue

    for (const it of pg.items) {
      if (it.postId && !detailLocMap.has(it.postId)) {
        detailLocMap.set(it.postId, {
          page: pg.pageNumber,
          col: it.assignedColumnNumber || 1,
        })
      }
    }
  }

  const syncedPages = normalizedPages.map((pg) => {
    const updatedItems = pg.items.map((it) => {
      if (it.postId && it.isHeadlineOnly) {
        const loc = detailLocMap.get(it.postId)
        if (loc) {
          return {
            ...it,
            jumpTargetPage: loc.page,
            jumpTargetColumn: loc.col,
            jumpNote: `বিস্তারিত: পৃষ্ঠা ${toBnDigits(loc.page)}, কলাম ${toBnDigits(loc.col)} →`,
          }
        }
      }
      return it
    })
    return { ...pg, items: updatedItems }
  })

  return {
    ...edition,
    pages: syncedPages,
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
  const windowDays = frequency === 'daily' ? 2 : frequency === 'weekly' ? 7 : 30
  const minMs = targetMs - windowDays * 86400 * 1000

  const visible = allPosts
    .filter((p) => !p.hidden)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

  const inWindow = visible.filter((p) => {
    const t = Date.parse(p.created_at)
    return !isNaN(t) && t <= targetMs && t >= minMs
  })

  let pool: Post[] = []
  if (frequency === 'daily') {
    pool = inWindow.length >= 12 ? inWindow : visible.slice(0, 26)
  } else if (frequency === 'weekly') {
    pool = inWindow.length >= 10 ? inWindow : visible.slice(0, 45)
  } else {
    pool = inWindow.length >= 12 ? inWindow : visible.slice(0, 120)
  }

  const explicitMax = options.maxPages
  const autoDetailCap =
    frequency === 'monthly'
      ? Math.max(3, Math.min(22, Math.ceil(pool.length / 6)))
      : frequency === 'weekly'
        ? Math.max(2, Math.min(14, Math.ceil(pool.length / 6)))
        : Math.max(2, Math.min(6, Math.ceil(pool.length / 6)))

  const maxTotalPages =
    explicitMax && explicitMax > 0
      ? Math.max(3, Math.min(24, explicitMax))
      : 2 + autoDetailCap

  const detailPages: EpaperPage[] = []
  const usedIds = new Set<string>()
  const usedTitles = new Set<string>()
  const postToDetailLoc = new Map<string, { page: number; col: number }>()

  const getCost = (p: Post) =>
    stripHtmlToCleanText(p.body || p.summary || p.heading || '').length + (p.image_url ? 240 : 0)

  const takeByStrictBudget = (
    predicate: (p: Post) => boolean,
    targetBudget: number,
    hardCapBudget: number,
    minCount: number,
    maxCount: number,
    allowReuseFallback = false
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

    if (allowReuseFallback && chosen.length < minCount && pool.length > 0) {
      for (const p of pool) {
        if (chosen.some((c) => c.id === p.id)) continue
        const cost = getCost(p)
        if (chosen.length >= 2 && chars + cost > hardCapBudget) continue
        chosen.push(p)
        chars += cost
        if (chosen.length >= minCount) break
      }
    }

    return chosen
  }

  const estimateDetailColumn = (idx: number, totalCount: number): number => {
    if (idx === 0) return 1
    if (idx === 1 || idx === 2) return 6
    const flowCount = Math.max(1, totalCount - 3)
    const flowIdx = idx - 3
    const cols = Math.min(4, flowCount)
    return Math.min(cols, Math.floor((flowIdx / flowCount) * cols) + 1)
  }

  const addDetailPage = (
    title: string,
    layout: EpaperPageLayout,
    predicate: (p: Post) => boolean,
    targetBudget = 6500,
    hardCapBudget = 7600
  ) => {
    if (detailPages.length >= maxTotalPages - 2) return
    const remainingCount = pool.filter((p) => !usedIds.has(p.id)).length
    // যদি খুব কম পোস্ট বাকি থাকে, তবে খালি পাতা না বানিয়ে আগের পাতায় না নিয়ে অন্তত ৩টি নিশ্চিত করলে তবেই নতুন পাতা বানানো
    if (detailPages.length >= 1 && remainingCount < 3) return

    const chunk = takeByStrictBudget(predicate, targetBudget, hardCapBudget, 4, 9, false)
    if (chunk.length === 0) return

    const assignedPageNum = detailPages.length + 3
    usedTitles.add(title)

    chunk.forEach((p, idx) => {
      if (!postToDetailLoc.has(p.id)) {
        postToDetailLoc.set(p.id, {
          page: assignedPageNum,
          col: estimateDetailColumn(idx, chunk.length),
        })
      }
    })

    detailPages.push({
      id: `page-${assignedPageNum}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      pageNumber: assignedPageNum,
      sectionTitle: title,
      layout,
      pageMode: 'dynamic',
      items: chunk.map((p, idx) => {
        const col = estimateDetailColumn(idx, chunk.length)
        return postToEpaperArticleItem(p, {
          span: idx === 0 ? 'lead' : idx === 1 ? 'second-lead' : idx === 2 ? 'box' : 'normal',
          colSpan: idx === 0 ? 5 : idx === 1 || idx === 2 ? 3 : 2,
          highlightColor: idx === 2 ? (layout === 'editorial' ? 'amber' : 'sky') : 'none',
          includeHighlights: idx === 0,
          isHeadlineOnly: false,
          assignedColumnNumber: col,
        })
      }),
    })
  }

  addDetailPage(
    'ক্যাম্পাস ও বিস্তারিত সংবাদ',
    'news',
    (p) =>
      /ক্যাম্পাস|শিক্ষা|একাডেমিক|গবেষণা|প্রশাসন|ছাত্র|বিশ্ববিদ্যালয়|চাকরি|স্কলারশিপ/i.test(
        p.category || ''
      ),
    6400,
    7500
  )

  if (maxTotalPages >= 4) {
    addDetailPage('জাতীয় ও রাজনীতি', 'news', (p) =>
      /জাতীয়|রাজনীতি|সারাদেশ|আইন|আদালত|পরিবহন|নির্বাচন/i.test(p.category || '')
    )
  }

  if (maxTotalPages >= 5) {
    addDetailPage(
      'সম্পাদকীয় ও মতামত',
      'editorial',
      (p) =>
        /সম্পাদক|মতামত|বিশ্লেষণ|অর্থনীতি|বাণিজ্য|আন্তর্জাতিক|বিশ্ব|কলাম|সাক্ষাৎকার/i.test(
          p.category || ''
        ),
      6200,
      7400
    )
  }

  if (maxTotalPages >= 6) {
    addDetailPage(
      'খেলা, সংস্কৃতি ও ফিচার',
      templateId === 'magazine-color' ? 'feature' : 'sports',
      (p) =>
        /খেলা|ক্রীড়া|সংস্কৃতি|বিনোদন|ফিল্ম|ফিচার|বিজ্ঞান|প্রযুক্তি|সাহিত্য|লাইফ|ধর্ম|পরিবেশ/i.test(
          p.category || ''
        )
    )
  }

  const extraSectionTitles = [
    'বাংলার মুখ / সারাদেশ',
    'বিশেষ প্রতিবেদন',
    'ক্যাম্পাস পরিক্রমা',
    'দেশ-বিদেশ ও অর্থনীতি',
    'তথ্য ও প্রযুক্তি',
    'সাহিত্য ও জীবন',
    'অনুসন্ধানী সংবাদ',
    'নগর মহানগর',
    'শিল্প ও বাণিজ্য',
    'শিক্ষা ও গবেষণা',
    'সংবাদ পরিক্রমা',
  ]
  let cIdx = 0
  while (detailPages.length < maxTotalPages - 2) {
    const remainingCount = pool.filter((p) => !usedIds.has(p.id)).length
    if (remainingCount < 3 && detailPages.length >= 1) break

    const chunk = takeByStrictBudget(
      () => true,
      6400,
      7500,
      4,
      9,
      detailPages.length === 0
    )
    if (chunk.length === 0) break

    let sectionTitle = ''
    while (cIdx < extraSectionTitles.length) {
      const candidate = extraSectionTitles[cIdx++]
      if (!usedTitles.has(candidate)) {
        sectionTitle = candidate
        break
      }
    }
    if (!sectionTitle) {
      sectionTitle = `সংবাদ পরিক্রমা (${toBnDigits(detailPages.length + 3)})`
    }
    usedTitles.add(sectionTitle)

    const assignedPageNum = detailPages.length + 3
    chunk.forEach((p, idx) => {
      if (!postToDetailLoc.has(p.id)) {
        postToDetailLoc.set(p.id, {
          page: assignedPageNum,
          col: estimateDetailColumn(idx, chunk.length),
        })
      }
    })

    detailPages.push({
      id: `page-detail-${assignedPageNum}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      pageNumber: assignedPageNum,
      sectionTitle,
      layout: 'news',
      pageMode: 'dynamic',
      items: chunk.map((p, idx) => {
        const col = estimateDetailColumn(idx, chunk.length)
        return postToEpaperArticleItem(p, {
          span: idx === 0 ? 'lead' : idx === 1 ? 'second-lead' : idx === 2 ? 'box' : 'normal',
          colSpan: idx === 0 ? 5 : idx === 1 || idx === 2 ? 3 : 2,
          highlightColor: idx === 2 ? 'rose' : 'none',
          includeHighlights: idx === 0,
          isHeadlineOnly: false,
          assignedColumnNumber: col,
        })
      }),
    })
  }

  // যদি ১-২টি বাড়তি পোস্ট অবশিষ্ট থাকে, শেষ বিস্তারিত পাতায় জুড়ে দেওয়া যাতে কোনো সংবাদ বাদ না যায়
  const leftover = pool.filter((p) => !usedIds.has(p.id))
  if (leftover.length > 0 && leftover.length < 3 && detailPages.length > 0) {
    const lastPg = detailPages[detailPages.length - 1]
    leftover.forEach((p) => {
      usedIds.add(p.id)
      const col = Math.min(4, (lastPg.items.length % 4) + 1)
      postToDetailLoc.set(p.id, { page: lastPg.pageNumber, col })
      lastPg.items.push(
        postToEpaperArticleItem(p, {
          span: 'normal',
          colSpan: 2,
          isHeadlineOnly: false,
          assignedColumnNumber: col,
        })
      )
    })
  }

  if (detailPages.length === 0 && pool.length > 0) {
    const fallbackChunk = pool.slice(0, 6)
    fallbackChunk.forEach((p, idx) => {
      postToDetailLoc.set(p.id, {
        page: 3,
        col: estimateDetailColumn(idx, fallbackChunk.length),
      })
    })
    detailPages.push({
      id: `page-detail-3-${Date.now()}`,
      pageNumber: 3,
      sectionTitle: 'বিস্তারিত সংবাদ',
      layout: 'news',
      pageMode: 'dynamic',
      items: fallbackChunk.map((p, idx) =>
        postToEpaperArticleItem(p, {
          span: idx === 0 ? 'lead' : idx === 1 ? 'second-lead' : 'normal',
          colSpan: idx === 0 ? 5 : idx === 1 ? 3 : 2,
          includeHighlights: idx === 0,
          isHeadlineOnly: false,
          assignedColumnNumber: estimateDetailColumn(idx, fallbackChunk.length),
        })
      ),
    })
  }

  if (detailPages.length > 1) {
    const lastIdx = detailPages.length - 1
    detailPages[lastIdx] = {
      ...detailPages[lastIdx],
      layout: 'back',
      sectionTitle:
        detailPages[lastIdx].sectionTitle === 'সংবাদ পরিক্রমা'
          ? 'শেষ পৃষ্ঠা (বিস্তারিত)'
          : detailPages[lastIdx].sectionTitle,
    }
  }

  // ==================== পাতা ১ ও পাতা ২: শুধু ছবি, ক্রেডিট, ক্যাটাগরি, শিরোনাম ও পৃষ্ঠা/কলাম সূচি ====================
  // ১ লিড + ২টি ডান কলাম + ৮টি নিচের কলাম = ১১টি (কোনো সারিতে ফাঁকা ঘর ছাড়াই পূর্ণ হয়)
  const detailedPool = pool.filter((p) => postToDetailLoc.has(p.id))
  const visualSource = detailedPool.length >= 4 ? detailedPool : pool

  const latestLead = visualSource[0]
  const restPool = visualSource.slice(1)
  const restWithImg = restPool.filter((p) => Boolean(p.image_url))
  const restWithoutImg = restPool.filter((p) => !p.image_url)
  const orderedVisualRest = [...restWithImg, ...restWithoutImg]

  // ডুপ্লিকেট এড়িয়ে প্রথম ও দ্বিতীয় পেজ ভাগ করা
  const p1Count = visualSource.length >= 16 ? 11 : Math.max(5, Math.ceil(visualSource.length / 2))
  const page1Posts = latestLead
    ? [latestLead, ...orderedVisualRest.slice(0, p1Count - 1)]
    : orderedVisualRest.slice(0, p1Count)

  const page1Ids = new Set(page1Posts.map((p) => p.id))
  const remainingForPage2 = orderedVisualRest.filter((p) => !page1Ids.has(p.id))

  const page2Posts =
    remainingForPage2.length >= 4
      ? remainingForPage2.slice(0, 11)
      : [...remainingForPage2, ...orderedVisualRest].slice(0, Math.min(7, visualSource.length))

  const toVisualShowcaseItem = (
    p: Post,
    span: EpaperArticleItem['span'],
    colSpan: EpaperArticleItem['colSpan'],
    highlightColor: EpaperHighlightColor = 'none'
  ): EpaperArticleItem => {
    const loc = postToDetailLoc.get(p.id) || { page: 3, col: 1 }
    return postToEpaperArticleItem(p, {
      span,
      colSpan,
      highlightColor,
      isHeadlineOnly: true,
      jumpTargetPage: loc.page,
      jumpTargetColumn: loc.col,
      jumpNote: `বিস্তারিত: পৃষ্ঠা ${toBnDigits(loc.page)}, কলাম ${toBnDigits(loc.col)} →`,
    })
  }

  // ডান কলামে ২টি কার্ড (second-lead + ১টি box), যাতে লিডের সমান উচ্চতা থাকে এবং নিচে সাদা ফাঁকা না থাকে
  const frontPage1: EpaperPage = {
    id: `page-1-${Date.now()}`,
    pageNumber: 1,
    sectionTitle: 'প্রথম পাতা',
    layout: 'front',
    pageMode: 'dynamic',
    items: page1Posts.map((p, idx) => {
      if (idx === 0) return toVisualShowcaseItem(p, 'lead', 5)
      if (idx === 1) return toVisualShowcaseItem(p, 'second-lead', 3)
      if (idx === 2) return toVisualShowcaseItem(p, 'box', 3, 'sky')
      return toVisualShowcaseItem(p, 'normal', 2)
    }),
  }

  const frontPage2: EpaperPage = {
    id: `page-2-${Date.now() + 1}`,
    pageNumber: 2,
    sectionTitle: 'দ্বিতীয় পাতা (সংবাদ সূচি)',
    layout: 'front',
    pageMode: 'dynamic',
    items: page2Posts.map((p, idx) => {
      if (idx === 0) return toVisualShowcaseItem(p, 'lead', 5)
      if (idx === 1) return toVisualShowcaseItem(p, 'second-lead', 3)
      if (idx === 2) return toVisualShowcaseItem(p, 'box', 3, 'emerald')
      return toVisualShowcaseItem(p, 'normal', 2)
    }),
  }

  const allPages = [frontPage1, frontPage2, ...detailPages]

  const nowIso = new Date().toISOString()
  const defaultEdLabel =
    options.editionLabel?.trim() ||
    (frequency === 'daily'
      ? 'দৈনিক সংস্করণ'
      : frequency === 'weekly'
        ? 'সাপ্তাহিক সংখ্যা (৭ দিন)'
        : 'মাসিক সংখ্যা (৩০ দিন)')

  const rawEdition: EpaperEdition = {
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

  return recalculateEditionReferences(rawEdition)
}

/* ==================== Supabase epaper_editions & app_config Sync ==================== */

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
  await fetch(`${SB_URL}/rest/v1/app_config`, {
    method: 'POST',
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ key, value: JSON.stringify(valueObj) }),
  }).catch(() => {})
}

export async function getEpaperDefaultSettings(): Promise<EpaperDefaultSettings> {
  return await readAppConfigValue<EpaperDefaultSettings>(KEY_EPAPER_DEFAULTS, {
    defaultTemplateId: 'prothom-alo',
    defaultMaxPages: 0,
  })
}

export async function saveEpaperDefaultSettings(
  token: string,
  settings: EpaperDefaultSettings
): Promise<void> {
  await writeAppConfigValue(token, KEY_EPAPER_DEFAULTS, settings)
}

export async function getEpaperIndex(includeDrafts = false): Promise<EpaperIndexEntry[]> {
  const configRows = await readAppConfigValue<EpaperIndexEntry[]>(KEY_EPAPER_INDEX, [])
  const configMap = new Map<string, EpaperIndexEntry>()
  if (Array.isArray(configRows)) {
    for (const item of configRows) {
      configMap.set(item.id, item)
    }
  }

  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/epaper_editions?select=id,date,edition_name,page_count,created_at&order=date.desc`,
      { headers: { apikey: SB_KEY }, cache: 'no-store' }
    )
    if (res.ok) {
      const rows: any[] = await res.json()
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((r) => {
          const meta = configMap.get(r.id)
          return {
            id: r.id,
            date: r.date,
            frequency: r.id.startsWith('weekly')
              ? 'weekly'
              : r.id.startsWith('monthly')
                ? 'monthly'
                : 'daily',
            editionLabel: r.edition_name || meta?.editionLabel || 'দৈনিক সংস্করণ',
            templateId: meta?.templateId || 'prothom-alo',
            pageCount: r.page_count || meta?.pageCount || 6,
            isPublished: meta?.isPublished ?? true,
            updatedAt: r.created_at,
          }
        })
      }
    }
  } catch {}

  if (!Array.isArray(configRows)) return []
  const filtered = includeDrafts ? configRows : configRows.filter((r) => r.isPublished !== false)
  return filtered.sort((a, b) => b.date.localeCompare(a.date))
}

export async function getEpaperEdition(id: string): Promise<EpaperEdition | null> {
  if (!id) return null

  const backup = await readAppConfigValue<EpaperEdition | null>(`${KEY_EPAPER_PREFIX}${id}`, null)

  try {
    const res = await fetch(
      `${SB_URL}/rest/v1/epaper_editions?select=*&id=eq.${encodeURIComponent(id)}`,
      { headers: { apikey: SB_KEY }, cache: 'no-store' }
    )
    if (res.ok) {
      const rows: any[] = await res.json()
      if (rows && rows.length > 0 && rows[0].pages) {
        const r = rows[0]
        const rawPages = typeof r.pages === 'string' ? JSON.parse(r.pages) : r.pages
        return {
          id: r.id,
          date: r.date,
          frequency: r.id.startsWith('weekly')
            ? 'weekly'
            : r.id.startsWith('monthly')
              ? 'monthly'
              : 'daily',
          editionLabel: r.edition_name || backup?.editionLabel || 'দৈনিক সংস্করণ',
          volumeLabel: backup?.volumeLabel || 'বর্ষ ১ • সংখ্যা ১',
          templateId: r.template_id || backup?.templateId || 'prothom-alo',
          tagline: backup?.tagline || 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা',
          pages: rawPages,
          isPublished: true,
          createdAt: r.created_at || new Date().toISOString(),
          updatedAt: r.created_at || new Date().toISOString(),
        }
      }
    }
  } catch {}

  return backup
}

export async function saveEpaperEdition(token: string, edition: EpaperEdition): Promise<EpaperEdition> {
  const resolvedId = buildEpaperEditionId(edition.frequency, edition.date)
  const synced = recalculateEditionReferences({
    ...edition,
    id: resolvedId,
    updatedAt: new Date().toISOString(),
  })

  try {
    await fetch(`${SB_URL}/rest/v1/epaper_editions`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        id: synced.id,
        date: synced.date,
        edition_name: synced.editionLabel,
        page_count: synced.pages.length,
        pages: synced.pages,
      }),
    })
  } catch {}

  await writeAppConfigValue(token, `${KEY_EPAPER_PREFIX}${synced.id}`, synced)

  const currentIdx = await getEpaperIndex(true)
  const entry: EpaperIndexEntry = {
    id: synced.id,
    date: synced.date,
    frequency: synced.frequency,
    editionLabel: synced.editionLabel,
    templateId: synced.templateId,
    pageCount: synced.pages.length,
    isPublished: synced.isPublished,
    updatedAt: synced.updatedAt,
  }

  const nextIdx = [entry, ...currentIdx.filter((item) => item.id !== synced.id)].sort((a, b) =>
    b.date.localeCompare(a.date)
  )
  await writeAppConfigValue(token, KEY_EPAPER_INDEX, nextIdx)
  return synced
}

export async function deleteEpaperEdition(token: string, id: string): Promise<void> {
  await fetch(
    `${SB_URL}/rest/v1/epaper_editions?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${token}`,
      },
    }
  ).catch(() => {})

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
