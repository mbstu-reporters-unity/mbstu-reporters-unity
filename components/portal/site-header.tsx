'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Download,
  Feather,
  FileCheck2,
  FileText,
  Film,
  Flag,
  Globe,
  Globe2,
  GraduationCap,
  Hash,
  Headphones,
  History,
  Home,
  Info,
  Landmark,
  LayoutGrid,
  Link2,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Newspaper,
  Phone,
  Play,
  Scale,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  User,
  UserCheck,
  UserPlus,
  Users,
  Vote,
  X,
} from 'lucide-react'
import { getCampusClubs, type ClubItem } from '@/lib/clubs'
import { getVisibleCategoryNames } from '@/lib/categories'
import { getFacultiesWithDepartments, type FacultyWithDepartments } from '@/lib/faculties'
import { getCommunityPages, type CommunityPage } from '@/lib/pages'
import { getUniversityAssociations, type UniversityAssociation } from '@/lib/associations'
import { getSocialSites, type SocialSite } from '@/lib/social-sites'
import {
  DEFAULT_EMERGENCY_SERVICES,
  getEmergencyServices,
  normalizeImageInputUrl,
  type EmergencyServiceItem,
} from '@/lib/emergency'
import { ADMIN_CATEGORIES, DEFAULT_OFFICES } from '@/lib/administration'
import {
  SB_URL,
  SB_KEY,
  getMe,
  isTokenExpired,
  refreshSession,
  type Profile,
} from '@/lib/sb'
import { Logo } from './logo'
import { useLang } from '@/lib/i18n'
import { DrillDownMenu, type MenuItem } from './drill-down-menu'
import { useSiteSettings } from './site-settings-context'
import { DEFAULT_SITE_SETTINGS, normalizeUniversityLogoUrl } from '@/lib/site-settings'
import { BookmarksDialog } from './bookmarks-dialog'
import { TipSubmissionDialog } from './tip-submission-dialog'
import { useBookmarks } from '@/lib/bookmarks'

const HEADER_CACHE_KEY = 'mbstu_header_cache_v9'
const HEADER_CACHE_TTL = 3 * 60 * 1000
const ME_CACHE_TTL = 60 * 1000

type HeaderCachePayload = {
  ts: number
  univLogo: string
  univLink: string
  univText: string
  clubsList: ClubItem[]
  categoriesList: string[]
  facultiesList: FacultyWithDepartments[]
  communityPagesList: CommunityPage[]
  associationsList: UniversityAssociation[]
  socialSitesList: SocialSite[]
  emergencyList: EmergencyServiceItem[]
}

type NavSubItem = {
  id: string
  label: string
  href: string
  active?: boolean
}

type NavGroup = {
  id: string
  label: string
  accentClass?: string
  items: NavSubItem[]
}

let memHeaderCache: HeaderCachePayload | null = null
let memHeaderPromise: Promise<HeaderCachePayload> | null = null
let memMeCache: { token: string; ts: number; profile: Profile | null } | null = null

function safeDecodePath(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function classifyHeaderCategory(name: string): 'campus' | 'opinion' | 'calendar' | 'news' {
  const n = name.trim()
  if (
    n.includes('নামাজ') ||
    n.includes('সেহরি') ||
    n.includes('ইফতার') ||
    n.includes('রমজান') ||
    n.includes('ক্যালেন্ডার')
  ) {
    return 'calendar'
  }
  if (
    n.includes('মতামত') ||
    n.includes('সম্পাদকীয়') ||
    n.includes('বিশ্লেষণ') ||
    n.includes('সাক্ষাৎকার') ||
    n.includes('ফ্যাক্ট') ||
    n.includes('ফিচার') ||
    n.includes('সাহিত্য') ||
    n.includes('ফিল্ম')
  ) {
    return 'opinion'
  }
  if (
    n.includes('ক্যাম্পাস') ||
    n.includes('একাডেমিক') ||
    n.includes('গবেষণা') ||
    n.includes('প্রশাসন') ||
    n.includes('শিক্ষার্থী') ||
    n.includes('শিক্ষা') ||
    n.includes('চাকরি') ||
    n.includes('স্কলারশিপ') ||
    n.includes('অনুষ্ঠান') ||
    n.includes('ক্লাব')
  ) {
    return 'campus'
  }
  return 'news'
}

async function fetchHeaderData(): Promise<HeaderCachePayload> {
  if (memHeaderPromise) return memHeaderPromise

  memHeaderPromise = (async () => {
    let univLogo = DEFAULT_SITE_SETTINGS.branding.univLogoUrl
    let univLink = 'https://mbstu.ac.bd'
    let univText = ''

    const [cfgRows, clubs, categories, faculties, pages, associations, socialSites, emergencyServices] =
      await Promise.all([
        fetch(
          `${SB_URL}/rest/v1/app_config?select=key,value&key=in.(univ_logo_url,univ_link_url,univ_text)`,
          { headers: { apikey: SB_KEY }, cache: 'no-store' }
        )
          .then((res) => (res.ok ? res.json() : []))
          .catch(() => []),
        getCampusClubs().catch(() => []),
        getVisibleCategoryNames().catch(() => []),
        getFacultiesWithDepartments().catch(() => []),
        getCommunityPages().catch(() => []),
        getUniversityAssociations().catch(() => []),
        getSocialSites().catch(() => []),
        getEmergencyServices().catch(() => DEFAULT_EMERGENCY_SERVICES),
      ])

    if (Array.isArray(cfgRows)) {
      cfgRows.forEach((r: { key?: string; value?: string }) => {
        if (r.key === 'univ_logo_url' && r.value) univLogo = normalizeUniversityLogoUrl(r.value)
        if (r.key === 'univ_link_url' && r.value) univLink = r.value
        if (r.key === 'univ_text') univText = r.value || ''
      })
    }

    const payload: HeaderCachePayload = {
      ts: Date.now(),
      univLogo,
      univLink,
      univText,
      clubsList: (clubs || []).filter((c) => c.is_active !== false),
      categoriesList: categories || [],
      facultiesList: faculties || [],
      communityPagesList: (pages || []).filter((p) => p.is_active !== false),
      associationsList: (associations || []).filter((a) => a.is_active !== false),
      socialSitesList: (socialSites || []).filter((s) => s.is_active !== false),
      emergencyList: (emergencyServices || [])
        .filter((e) => e.is_active !== false)
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
    }

    memHeaderCache = payload
    try {
      localStorage.setItem(HEADER_CACHE_KEY, JSON.stringify(payload))
    } catch {}
    return payload
  })().finally(() => {
    memHeaderPromise = null
  })

  return memHeaderPromise
}

export function SiteHeader() {
  const pathname = usePathname() || '/'
  const decodedPathname = safeDecodePath(pathname)
  const settings = useSiteSettings()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [bookmarksOpen, setBookmarksOpen] = useState(false)
  const [tipOpen, setTipOpen] = useState(false)
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null)
  const { count: bookmarkCount } = useBookmarks()
  const navContainerRef = useRef<HTMLElement>(null)
  const navScrollRef = useRef<HTMLDivElement>(null)
  const subNavScrollRef = useRef<HTMLDivElement>(null)
  const [canScrollNavRight, setCanScrollNavRight] = useState(false)
  const [canScrollSubNavRight, setCanScrollSubNavRight] = useState(false)
  const [openGroupId, setOpenGroupId] = useState<string | null>(null)

  const [clubsList, setClubsList] = useState<ClubItem[]>([])
  const [categoriesList, setCategoriesList] = useState<string[]>([])
  const [facultiesList, setFacultiesList] = useState<FacultyWithDepartments[]>([])
  const [communityPagesList, setCommunityPagesList] = useState<CommunityPage[]>([])
  const [associationsList, setAssociationsList] = useState<UniversityAssociation[]>([])
  const [socialSitesList, setSocialSitesList] = useState<SocialSite[]>([])
  const [emergencyList, setEmergencyList] = useState<EmergencyServiceItem[]>(DEFAULT_EMERGENCY_SERVICES)

  const { lang, pick } = useLang()

  const [univLogo, setUnivLogo] = useState(DEFAULT_SITE_SETTINGS.branding.univLogoUrl)
  const [univLink, setUnivLink] = useState('https://mbstu.ac.bd')
  const [univText, setUnivText] = useState('')

  const [me, setMe] = useState<Profile | null>(null)

  useEffect(() => {
    let alive = true

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      if (alive) setInstallPromptEvent(e)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)

    const applyHeaderData = (d: HeaderCachePayload) => {
      if (!alive) return
      setUnivLogo(normalizeUniversityLogoUrl(d.univLogo))
      setUnivLink(d.univLink)
      setUnivText(d.univText)
      setClubsList(d.clubsList)
      setCategoriesList(d.categoriesList)
      setFacultiesList(d.facultiesList)
      setCommunityPagesList(d.communityPagesList)
      setAssociationsList(d.associationsList)
      setSocialSitesList(d.socialSitesList)
      if (Array.isArray(d.emergencyList)) {
        setEmergencyList(d.emergencyList)
      }
    }

    let isFreshCache = false
    if (memHeaderCache) {
      applyHeaderData(memHeaderCache)
      if (Date.now() - memHeaderCache.ts < HEADER_CACHE_TTL) {
        isFreshCache = true
      }
    } else {
      try {
        const raw = localStorage.getItem(HEADER_CACHE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as HeaderCachePayload
          if (parsed?.ts) {
            memHeaderCache = parsed
            applyHeaderData(parsed)
            if (Date.now() - parsed.ts < HEADER_CACHE_TTL) {
              isFreshCache = true
            }
          }
        }
      } catch {}
    }

    if (!isFreshCache && (typeof navigator === 'undefined' || navigator.onLine)) {
      fetchHeaderData().then(applyHeaderData).catch(() => {})
    }

    const onEmergencyUpdated = () => {
      getEmergencyServices()
        .then((rows) => {
          if (!alive) return
          const active = rows
            .filter((e) => e.is_active !== false)
            .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
          setEmergencyList(active)
          if (memHeaderCache) {
            memHeaderCache = { ...memHeaderCache, emergencyList: active }
            try {
              localStorage.setItem(HEADER_CACHE_KEY, JSON.stringify(memHeaderCache))
            } catch {}
          }
        })
        .catch(() => {})
    }
    window.addEventListener('mbstu-emergency-updated', onEmergencyUpdated)

    ;(async () => {
      try {
        let t = localStorage.getItem('mbstu_admin_token') || ''
        if (!t) return
        if (isTokenExpired(t)) {
          const fresh = await refreshSession()
          if (!fresh) return
          t = fresh
        }
        if (memMeCache && memMeCache.token === t && Date.now() - memMeCache.ts < ME_CACHE_TTL) {
          if (alive && memMeCache.profile) setMe(memMeCache.profile)
          return
        }
        const profile = await getMe(t).catch(() => null)
        memMeCache = { token: t, ts: Date.now(), profile }
        if (alive && profile) setMe(profile)
      } catch {}
    })()

    return () => {
      alive = false
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('mbstu-emergency-updated', onEmergencyUpdated)
    }
  }, [])

  const updateNavScrollHint = useCallback(() => {
    const el = navScrollRef.current
    if (!el) return
    setCanScrollNavRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }, [])

  const updateSubNavScrollHint = useCallback(() => {
    const el = subNavScrollRef.current
    if (!el) {
      setCanScrollSubNavRight(false)
      return
    }
    setCanScrollSubNavRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }, [])

  useEffect(() => {
    updateNavScrollHint()
    updateSubNavScrollHint()
    window.addEventListener('resize', updateNavScrollHint)
    window.addEventListener('resize', updateSubNavScrollHint)
    return () => {
      window.removeEventListener('resize', updateNavScrollHint)
      window.removeEventListener('resize', updateSubNavScrollHint)
    }
  }, [categoriesList, lang, openGroupId, updateNavScrollHint, updateSubNavScrollHint])

  useEffect(() => {
    setOpenGroupId(null)
  }, [pathname])

  useEffect(() => {
    if (!openGroupId) return
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setOpenGroupId(null)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenGroupId(null)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [openGroupId])

  const handleInstallApp = useCallback(async () => {
    if (!installPromptEvent) return
    try {
      installPromptEvent.prompt()
      await installPromptEvent.userChoice.catch(() => {})
    } catch {}
    setInstallPromptEvent(null)
  }, [installPromptEvent])

  const handleLogout = useCallback(() => {
    try {
      localStorage.removeItem('mbstu_admin_token')
      localStorage.removeItem('mbstu_admin_refresh_token')
    } catch {}
    memMeCache = null
    setMe(null)
  }, [])

  const openClubWindow = useCallback((clubId: string) => {
    if (typeof window !== 'undefined' && window.location.pathname === '/clubs') {
      const url = new URL(window.location.href)
      url.searchParams.set('club', clubId)
      window.history.pushState({}, '', url.toString())
      window.dispatchEvent(new CustomEvent('open-club-modal', { detail: clubId }))
      return
    }
    router.push(`/clubs?club=${encodeURIComponent(clubId)}`)
  }, [router])

  const closeOverlays = useCallback(() => {
    setMenuOpen(false)
    setBookmarksOpen(false)
    setTipOpen(false)
    setOpenGroupId(null)
  }, [])

  const activeUnivLogo = settings.branding.univLogoUrl || univLogo
  const activeUnivLink = settings.branding.univLinkUrl || univLink || 'https://mbstu.ac.bd'
  const activeUnivText = settings.branding.univText !== undefined ? settings.branding.univText : univText

  const menuItems = useMemo<MenuItem[]>(() => {
    const ctrlMap = new Map(settings.menu.items.map((c) => [c.id, c]))
    const isVisible = (id: string) => ctrlMap.get(id)?.visible !== false
    const getLabel = (id: string, fallbackBn: string, fallbackEn: string) => {
      const found = ctrlMap.get(id)
      if (!found) return pick(fallbackBn, fallbackEn)
      return pick(found.labelBn || fallbackBn, found.labelEn || fallbackEn)
    }

    const customByPlacement = (
      placement: 'root' | 'university' | 'news-media' | 'community-clubs' | 'council-about'
    ): MenuItem[] =>
      settings.menu.customLinks
        .filter((cl) => cl.visible && cl.placement === placement && (cl.labelBn.trim() || cl.labelEn.trim()) && cl.href.trim())
        .map((cl) => ({
          id: cl.id,
          label: pick(cl.labelBn || cl.labelEn, cl.labelEn || cl.labelBn),
          icon: Link2,
          iconClass: 'bg-cyan-600/80 text-white',
          href: cl.href.trim(),
          external: cl.external || /^https?:\/\//i.test(cl.href.trim()),
        }))

    const calendarChildren: MenuItem[] = [
      {
        id: 'cal-home',
        label: pick('আজকের সময়সূচি ও ড্যাশবোর্ড', 'Today & Dashboard'),
        icon: CalendarDays,
        iconClass: 'bg-emerald-600 text-white',
        href: '/calendar?tab=home',
      },
      {
        id: 'cal-mbstu',
        label: pick('মাভাবিপ্রবি ক্যালেন্ডার (২০২৬–২৭+)', 'MBSTU Calendar (2026–27+)'),
        icon: GraduationCap,
        iconClass: 'bg-teal-600 text-white',
        href: '/calendar?tab=mbstu',
      },
      {
        id: 'cal-namaz',
        label: pick('নামাজের চিরস্থায়ী সময়সূচি', 'Permanent Namaz Schedule'),
        icon: Clock,
        iconClass: 'bg-emerald-700 text-white',
        href: '/calendar?tab=namaz',
      },
      {
        id: 'cal-ramadan',
        label: pick('রমজান ক্যালেন্ডার ও দোয়া', 'Ramadan Calendar & Duas'),
        icon: Moon,
        iconClass: 'bg-amber-600 text-white',
        href: '/calendar?tab=ramadan',
      },
      {
        id: 'cal-hijri',
        label: pick('হিজরি ও বাংলা ক্যালেন্ডার', 'Hijri & Bengali Calendar'),
        icon: Sparkles,
        iconClass: 'bg-cyan-600 text-white',
        href: '/calendar?tab=hijri',
      },
      {
        id: 'cal-days',
        label: pick('জাতীয় ও বিশেষ দিবস', 'National & Special Days'),
        icon: Flag,
        iconClass: 'bg-rose-600 text-white',
        href: '/calendar?tab=days',
      },
      {
        id: 'cal-qibla',
        label: pick('কিবলা কম্পাস', 'Qibla Compass'),
        icon: Compass,
        iconClass: 'bg-emerald-600 text-white',
        href: '/calendar?tab=qibla',
      },
      {
        id: 'cal-tasbih',
        label: pick('ডিজিটাল তাসবিহ', 'Digital Tasbih'),
        icon: Star,
        iconClass: 'bg-amber-500 text-white',
        href: '/calendar?tab=tasbih',
      },
      {
        id: 'cal-tracker',
        label: pick('নামাজ ট্র্যাকার ও কাজা', 'Namaz Tracker & Qaza'),
        icon: CheckCircle2,
        iconClass: 'bg-lime-600 text-white',
        href: '/calendar?tab=tracker',
      },
    ]

    const adminChildren: MenuItem[] = [
      {
        id: 'admin-all',
        label: pick('বিশ্ববিদ্যালয়ের কর্মকর্তা তালিকা', 'University Personnel Directory'),
        sublabel: pick('পূর্ণাঙ্গ তালিকা দেখুন', 'View the full directory'),
        icon: UserCheck,
        iconClass: 'bg-cyan-600/80 text-white',
        href: '/administration',
      },
      ...ADMIN_CATEGORIES.map((cat, idx) => ({
        id: `admin-cat-${idx}`,
        label: cat,
        icon: Landmark,
        iconClass: 'bg-blue-600/80 text-white',
        children: [
          {
            id: `admin-cat-view-${idx}`,
            label: pick('এই স্তরের কর্মকর্তাবৃন্দ', 'Officers in this category'),
            icon: Users,
            iconClass: 'bg-cyan-600/70 text-white',
            href: `/administration?cat=${encodeURIComponent(cat)}`,
          },
          ...(DEFAULT_OFFICES[cat] || []).map((office, oIdx) => ({
            id: `admin-office-${idx}-${oIdx}`,
            label: office,
            icon: Briefcase,
            iconClass: 'bg-white/10 text-cyan-300',
            href: `/administration?cat=${encodeURIComponent(cat)}&office=${encodeURIComponent(office)}`,
          })),
        ],
      })),
    ]

    const facultyChildren: MenuItem[] = facultiesList.map((fac) => ({
      id: `fac-${fac.id}`,
      label: fac.name,
      sublabel: fac.name_en || undefined,
      badge: fac.departments.length ? `${fac.departments.length}` : undefined,
      icon: Landmark,
      iconClass: 'bg-teal-600/80 text-white',
      children: fac.departments.map((dept) => ({
        id: `dept-${dept.id}`,
        label: dept.name,
        sublabel: dept.name_en || undefined,
        badge: dept.code || undefined,
        icon: BookOpen,
        iconClass: 'bg-white/10 text-cyan-300',
        href: `/department/${dept.id}`,
      })),
    }))

    const socialSiteChildren: MenuItem[] = [
      {
        id: 'social-all',
        label: pick('সামাজিক যোগাযোগমাধ্যম ও গ্রুপসমূহ', 'Social Media and Groups'),
        icon: Globe,
        iconClass: 'bg-emerald-600/80 text-white',
        href: '/social-sites',
      },
      ...socialSitesList.map((site) => {
        const extLink = site.fb_url || site.website_url || site.yt_url || null
        return {
          id: `social-${site.id}`,
          label: site.name,
          sublabel: site.category || site.name_en || undefined,
          icon: Globe2,
          iconClass: 'bg-white/10 text-emerald-300',
          href: extLink || `/social-sites#site-${site.id}`,
          external: Boolean(extLink && /^https?:\/\//i.test(extLink)),
        }
      }),
    ]

    const categoryChildren: MenuItem[] = categoriesList.map((cat) => ({
      id: `news-cat-${cat}`,
      label: cat,
      icon: Hash,
      iconClass: 'bg-white/10 text-cyan-300',
      href: `/category/${encodeURIComponent(cat)}`,
    }))

    const allCategoryDrawerChildren: MenuItem[] = [
      {
        id: 'all-categories-page',
        label: pick('সব ক্যাটাগরি একসাথে দেখুন', 'View All Categories Page'),
        icon: LayoutGrid,
        iconClass: 'bg-rose-600 text-white',
        href: '/categories',
      },
      ...categoryChildren,
    ]

    const clubChildren: MenuItem[] = [
      {
        id: 'clubs-section',
        label: pick('ক্যাম্পাস ক্লাবসমূহ দেখুন', 'View Campus Clubs'),
        icon: Sparkles,
        iconClass: 'bg-orange-500 text-white',
        href: '/clubs',
      },
      ...clubsList.map((club) => ({
        id: `club-${club.id}`,
        label: club.name_bn || club.name,
        sublabel: club.tag || undefined,
        icon: Star,
        iconClass: 'bg-white/10 text-amber-300',
        onSelect: () => openClubWindow(club.id),
      })),
    ]

    const pageChildren: MenuItem[] = [
      {
        id: 'pages-section',
        label: pick('কমিউনিটি পেজসমূহ দেখুন', 'View Community Pages'),
        icon: LayoutGrid,
        iconClass: 'bg-violet-600 text-white',
        href: '/community',
      },
      ...communityPagesList.map((cp) => ({
        id: `page-${cp.id}`,
        label: cp.name,
        sublabel: cp.category || `/p/${cp.slug}`,
        verified: Boolean(cp.is_verified),
        icon: FileText,
        iconClass: 'bg-white/10 text-violet-300',
        href: `/p/${cp.slug}`,
      })),
    ]

    const associationChildren: MenuItem[] = [
      {
        id: 'assoc-all',
        label: pick('সাংবাদিক সমিতিসমূহ দেখুন', 'View Journalists’ Associations'),
        icon: Newspaper,
        iconClass: 'bg-indigo-600 text-white',
        href: '/associations',
      },
      ...associationsList.map((assoc) => {
        const extLink = assoc.website_url || assoc.fb_url || assoc.yt_url || null
        return {
          id: `assoc-${assoc.id}`,
          label: assoc.name,
          sublabel: assoc.university_name || undefined,
          icon: Building2,
          iconClass: 'bg-white/10 text-indigo-300',
          href: extLink || '/associations',
          external: Boolean(extLink && /^https?:\/\//i.test(extLink)),
        }
      }),
    ]

    const emergencyChildren: MenuItem[] = [
      {
        id: 'emergency-all',
        label: pick('সব জরুরি সেবা দেখুন', 'View All Emergency Services'),
        sublabel: pick('কল, ইমেইল ও বিস্তারিত তথ্য', 'Call, email & details'),
        icon: ShieldAlert,
        iconClass: 'bg-rose-600 text-white',
        href: '/emergency',
      },
      ...emergencyList.map((em) => ({
        id: `em-${em.id}`,
        label: pick(em.titleBn, em.titleEn || em.titleBn),
        sublabel: em.phone || em.category || undefined,
        icon: Phone,
        iconClass: 'bg-white/10 text-rose-500',
        imageUrl: em.photo_url ? normalizeImageInputUrl(em.photo_url) : null,
        emoji: !em.photo_url ? em.icon_or_emoji || '🏥' : null,
        href: `/emergency#service-${em.id}`,
      })),
    ]

    const univChildren: MenuItem[] = [
      {
        id: 'univ-website',
        label: pick('মাভাবিপ্রবি অফিশিয়াল ওয়েবসাইট', 'MBSTU Official Website'),
        icon: Globe,
        imageUrl: activeUnivLogo,
        href: activeUnivLink,
        external: true,
      },
      ...(isVisible('univ-admin') ? [{ id: 'univ-admin', label: getLabel('univ-admin', 'প্রশাসন ও দপ্তর', 'Administration'), icon: Landmark, iconClass: 'bg-cyan-600/80 text-white', children: adminChildren }] : []),
      ...(isVisible('univ-faculties') ? [{ id: 'univ-faculties', label: getLabel('univ-faculties', 'অনুষদ ও বিভাগ', 'Faculties & Depts'), badge: facultiesList.length ? `${facultiesList.length}` : undefined, icon: GraduationCap, iconClass: 'bg-teal-600 text-white', children: facultyChildren }] : []),
      ...(isVisible('univ-social') ? [{ id: 'univ-social', label: getLabel('univ-social', 'সোশ্যাল সাইট', 'Social Sites'), badge: socialSitesList.length ? `${socialSitesList.length}` : undefined, icon: Globe2, iconClass: 'bg-emerald-600 text-white', children: socialSiteChildren }] : []),
      ...customByPlacement('university'),
    ]

    const newsChildren: MenuItem[] = [
      { id: 'news-epaper', label: pick('ই-পেপার (ডিজিটাল পত্রিকা)', 'E-Paper'), icon: Newspaper, iconClass: 'bg-rose-600 text-white', href: '/epaper' },
      ...(isVisible('news-campus') ? [{ id: 'news-campus', label: getLabel('news-campus', 'ক্যাম্পাস সংবাদ', 'Campus News'), icon: Newspaper, iconClass: 'bg-amber-500/80 text-white', href: '/news' }] : []),
      ...(isVisible('official-posts') ? [{ id: 'news-official-posts', label: getLabel('official-posts', 'দাপ্তরিক পোস্ট / Official post', 'Official Post'), icon: FileCheck2, iconClass: 'bg-cyan-700 text-white', href: '/official-posts' }] : []),
      ...(isVisible('news-notices') ? [{ id: 'news-notices', label: getLabel('news-notices', 'ডিজিটাল নোটিশ', 'Digital Notices'), icon: Bell, iconClass: 'bg-emerald-600 text-white', href: '/notices' }] : []),
      ...(isVisible('news-gallery') ? [{ id: 'news-gallery', label: getLabel('news-gallery', 'ফটো ও ভিডিও গ্যালারি', 'Photo & Video Gallery'), icon: Camera, iconClass: 'bg-cyan-600 text-white', href: '/gallery' }] : []),
      ...(isVisible('news-timeline') ? [{ id: 'news-timeline', label: getLabel('news-timeline', 'ক্যাম্পাস টাইমলাইন', 'Campus Timeline'), icon: Clock, iconClass: 'bg-purple-600 text-white', href: '/timeline' }] : []),
      ...(isVisible('news-factcheck') ? [{ id: 'news-factcheck', label: getLabel('news-factcheck', 'ফ্যাক্ট-চেক ডেস্ক', 'Fact-Check Desk'), icon: ShieldAlert, iconClass: 'bg-rose-600 text-white', href: '/fact-check' }] : []),
      ...(isVisible('news-publications') ? [{ id: 'news-publications', label: getLabel('news-publications', 'প্রকাশনা ও সংরক্ষণাগার', 'Publications & Archive'), icon: BookOpen, iconClass: 'bg-indigo-600 text-white', href: '/publications' }] : []),
      ...(isVisible('news-reels') ? [{ id: 'news-reels', label: getLabel('news-reels', 'রিলস ও ভিডিও হাব', 'Reels & Video Hub'), badge: 'LIVE', icon: Film, iconClass: 'bg-rose-600 text-white', href: '/reels' }] : []),
      ...(isVisible('news-stories') ? [{ id: 'news-stories', label: getLabel('news-stories', 'ক্যাম্পাস স্টোরিজ', 'Campus Stories'), icon: Sparkles, iconClass: 'bg-fuchsia-600 text-white', href: '/stories' }] : []),
      ...(isVisible('news-polls') ? [{ id: 'news-polls', label: getLabel('news-polls', 'ক্যাম্পাস জরিপ', 'Campus Polls'), icon: Vote, iconClass: 'bg-cyan-600 text-white', href: '/polls' }] : []),
      { id: 'news-podcast', label: pick('পডকাস্ট ও ভিডিও সিরিজ', 'Podcast & Video Series'), icon: Headphones, iconClass: 'bg-purple-600 text-white', href: '/podcast' },
      { id: 'news-categories', label: pick('সংবাদের ক্যাটাগরি', 'News Categories'), badge: categoriesList.length ? `${categoriesList.length}` : undefined, icon: Tag, iconClass: 'bg-blue-600 text-white', children: categoryChildren },
      ...customByPlacement('news-media'),
    ]

    const commChildren: MenuItem[] = [
      ...(isVisible('comm-clubs') ? [{ id: 'comm-clubs', label: getLabel('comm-clubs', 'ক্যাম্পাস ক্লাবসমূহ', 'Campus Clubs'), badge: clubsList.length ? `${clubsList.length}` : undefined, icon: Star, iconClass: 'bg-orange-500 text-white', children: clubChildren }] : []),
      ...(isVisible('comm-pages') ? [{ id: 'comm-pages', label: getLabel('comm-pages', 'ক্যাম্পাস পেজসমূহ', 'Campus Pages'), badge: communityPagesList.length ? `${communityPagesList.length}` : undefined, icon: FileText, iconClass: 'bg-violet-600 text-white', children: pageChildren }] : []),
      ...(isVisible('comm-student') ? [{ id: 'comm-student', label: getLabel('comm-student', 'শিক্ষার্থী বিভাগ', 'Student Contributions'), icon: BookOpen, iconClass: 'bg-sky-500 text-white', href: '/student-corner' }] : []),
      ...(isVisible('comm-associations') ? [{ id: 'comm-associations', label: getLabel('comm-associations', 'অন্যান্য সাংবাদিক সমিতি', 'Associations'), badge: associationsList.length ? `${associationsList.length}` : undefined, icon: ShieldCheck, iconClass: 'bg-indigo-600 text-white', children: associationChildren }] : []),
      ...customByPlacement('community-clubs'),
    ]

    const educationChildren: MenuItem[] = [
      { id: 'res-center', label: pick('তথ্য-উপকরণ', 'Resources'), icon: BookOpen, iconClass: 'bg-cyan-600 text-white', href: '/resources' },
      { id: 'res-opp', label: pick('কর্মশালা ও শিক্ষানবিশি', 'Workshops and Internships'), icon: Briefcase, iconClass: 'bg-purple-600 text-white', href: '/opportunities' },
      { id: 'res-alumni', label: pick('অ্যালামনাই নেটওয়ার্ক', 'Alumni Network'), icon: Users, iconClass: 'bg-amber-600 text-white', href: '/alumni' },
      { id: 'res-events', label: pick('অনুষ্ঠানসূচি', 'Events Calendar'), icon: CalendarDays, iconClass: 'bg-rose-600 text-white', href: '/events' },
    ]

    const aboutChildren: MenuItem[] = [
      ...(isVisible('about-unity') ? [{ id: 'about-unity', label: getLabel('about-unity', 'সংগঠন পরিচিতি', 'About the Organisation'), icon: Info, iconClass: 'bg-amber-600 text-white', href: '/about' }] : []),
      ...(isVisible('about-leadership') ? [{ id: 'about-leadership', label: getLabel('about-leadership', 'কার্যনির্বাহী পরিষদ', 'Executive Council'), icon: Users, iconClass: 'bg-teal-700 text-white', href: '/committee' }] : []),
      ...(isVisible('about-advisors') ? [{ id: 'about-advisors', label: getLabel('about-advisors', 'উপদেষ্টা পরিষদ', 'Advisory Council'), icon: ShieldCheck, iconClass: 'bg-purple-600 text-white', href: '/advisors' }] : []),
      ...(isVisible('about-members') ? [{ id: 'about-members', label: getLabel('about-members', 'সদস্য তালিকা', 'Member Directory'), icon: UserCheck, iconClass: 'bg-cyan-600 text-white', href: '/members' }] : []),
      ...(isVisible('about-constitution') ? [{ id: 'about-constitution', label: getLabel('about-constitution', 'গঠনতন্ত্র ও আচরণবিধি', 'Constitution & Ethics'), icon: Scale, iconClass: 'bg-blue-600 text-white', href: '/constitution' }] : []),
      ...(isVisible('about-archive') ? [{ id: 'about-archive', label: getLabel('about-archive', 'প্রাক্তন কমিটি আর্কাইভ', 'Past Committee Archive'), icon: History, iconClass: 'bg-rose-600 text-white', href: '/committee' }] : []),
      ...(isVisible('about-council') ? [{ id: 'about-council', label: getLabel('about-council', 'পরিচালনা পর্ষদ', 'Council'), icon: ShieldCheck, iconClass: 'bg-emerald-600 text-white', href: '/council' }] : []),
      ...(isVisible('about-contact') ? [{ id: 'about-contact', label: getLabel('about-contact', 'যোগাযোগ ও অভিযোগ বিভাগ', 'Contact and Grievances'), icon: Mail, iconClass: 'bg-pink-600 text-white', href: '/contact' }] : []),
      ...(isVisible('about-policies') ? [{ id: 'about-policies', label: getLabel('about-policies', 'নীতি ও স্বচ্ছতা', 'Policies & Transparency'), icon: ShieldCheck, iconClass: 'bg-emerald-600 text-white', href: '/policies' }] : []),
      ...customByPlacement('council-about'),
    ]

    const authItems: MenuItem[] = me
      ? [
          { id: 'my-profile', label: pick('আমার প্রোফাইল ও প্রেস কার্ড', 'My Profile & Press Card'), sublabel: me.full_name, icon: User, iconClass: 'bg-pink-600 text-white', href: `/u/${me.id}` },
          { id: 'my-dashboard', label: pick('ড্যাশবোর্ড', 'Dashboard'), icon: Settings, iconClass: 'bg-emerald-600 text-white', href: '/admin' },
          { id: 'my-logout', label: pick('লগআউট', 'Log Out'), icon: LogOut, iconClass: 'bg-rose-600/80 text-white', onSelect: handleLogout },
        ]
      : [
          { id: 'login-register', label: pick('লগইন / নিবন্ধন', 'Log In / Register'), icon: Lock, iconClass: 'bg-blue-600 text-white', href: '/admin' },
        ]

    return [
      ...(isVisible('home') ? [{ id: 'home', label: getLabel('home', 'হোম', 'Home'), icon: Home, iconClass: 'bg-blue-600 text-white', href: '/' }] : []),
      {
        id: 'epaper-main',
        label: pick('ই-পেপার', 'E-Paper'),
        sublabel: pick('দৈনিক, সাপ্তাহিক ও মাসিক সংস্করণ', 'Daily, Weekly & Monthly Editions'),
        badge: 'NEW',
        icon: Newspaper,
        iconClass: 'bg-rose-600 text-white',
        href: '/epaper',
      },
      {
        id: 'digital-calendar',
        label: pick('ডিজিটাল ক্যালেন্ডার ও সময়সূচি', 'Digital Calendar & Schedule'),
        sublabel: pick('ক্যালেন্ডার, নামাজ, রমজান, হিজরি, দিবস, কিবলা', 'MBSTU Calendar, Namaz, Ramadan, Hijri'),
        icon: CalendarDays,
        iconClass: 'bg-emerald-600 text-white',
        children: calendarChildren,
      },
      {
        id: 'all-newspapers',
        label: pick('সকল নিউজপেপার', 'All Newspapers'),
        sublabel: pick('বাংলা, ইংরেজি, আঞ্চলিক ও টিভি মিডিয়া', 'Bangla, English, Local & Media'),
        icon: Newspaper,
        iconClass: 'bg-teal-600 text-white',
        href: '/newspapers',
      },
      {
        id: 'tangail-newspapers',
        label: pick('টাঙ্গাইল নিউজপেপার', 'Tangail Newspapers'),
        sublabel: pick('টাঙ্গাইলের ২৯টি দৈনিক, সাপ্তাহিক ও মাসিক পত্রিকা', 'Daily, Weekly & Monthly in Tangail'),
        icon: Newspaper,
        iconClass: 'bg-cyan-700 text-white',
        href: '/tangail-newspapers',
      },
      {
        id: 'all-categories',
        label: pick('সকল ক্যাটাগরি', 'All Categories'),
        badge: categoriesList.length ? `${categoriesList.length}` : undefined,
        icon: LayoutGrid,
        iconClass: 'bg-rose-600 text-white',
        children: categoryChildren.length > 0 ? allCategoryDrawerChildren : undefined,
        href: categoryChildren.length > 0 ? undefined : '/categories',
      },
      ...(isVisible('official-posts') ? [{ id: 'official-posts', label: getLabel('official-posts', 'দাপ্তরিক পোস্ট / Official post', 'Official Post'), icon: FileCheck2, iconClass: 'bg-cyan-700 text-white', href: '/official-posts' }] : []),
      { id: 'epaper-publications', label: pick('প্রকাশনা ও সংরক্ষণাগার', 'Publications & Archive'), icon: BookOpen, iconClass: 'bg-emerald-600 text-white', href: '/publications' },
      { id: 'global-search', label: pick('সংবাদ অনুসন্ধান', 'Search News'), icon: Search, iconClass: 'bg-cyan-600 text-white', href: '/search' },
      {
        id: 'saved-bookmarks',
        label: pick('সংরক্ষিত সংবাদ', 'Saved Articles'),
        badge: bookmarkCount > 0 ? `${bookmarkCount}` : undefined,
        icon: Bookmark,
        iconClass: 'bg-amber-600 text-white',
        onSelect: () => setBookmarksOpen(true),
      },
      { id: 'submit-campus-tip', label: pick('সংবাদ-তথ্য পাঠান', 'Submit a News Tip'), icon: Send, iconClass: 'bg-rose-600 text-white', onSelect: () => setTipOpen(true) },
      { id: 'membership-apply', label: pick('সদস্যপদের আবেদন', 'Apply for Membership'), icon: UserPlus, iconClass: 'bg-teal-600 text-white', href: '/apply' },
      ...(isVisible('editorial') ? [{ id: 'editorial', label: getLabel('editorial', 'সম্পাদকীয় ও মতামত', 'Editorial & Opinion'), icon: Feather, iconClass: 'bg-indigo-600 text-white', href: '/editorial' }] : []),
      ...(isVisible('university') && univChildren.length > 0 ? [{ id: 'university', label: getLabel('university', 'বিশ্ববিদ্যালয়', 'University'), icon: Building2, iconClass: 'bg-cyan-600 text-white', children: univChildren }] : []),
      ...(isVisible('news-media') && newsChildren.length > 0 ? [{ id: 'news-media', label: getLabel('news-media', 'সংবাদ ও মিডিয়া', 'News & Media'), icon: Newspaper, iconClass: 'bg-amber-500 text-white', children: newsChildren }] : []),
      { id: 'menu-education', label: pick('শিক্ষা ও রিসোর্স', 'Education & Resources'), icon: BookOpen, iconClass: 'bg-emerald-600 text-white', children: educationChildren },
      ...(isVisible('community-clubs') && commChildren.length > 0 ? [{ id: 'community-clubs', label: getLabel('community-clubs', 'কমিউনিটি ও ক্লাব', 'Community & Clubs'), icon: Star, iconClass: 'bg-orange-500 text-white', children: commChildren }] : []),
      ...(isVisible('council-about') && aboutChildren.length > 0 ? [{ id: 'council-about', label: getLabel('council-about', 'পরিষদ ও পরিচিতি', 'Council & About'), icon: Users, iconClass: 'bg-teal-600 text-white', children: aboutChildren }] : []),
      ...customByPlacement('root'),
      ...(isVisible('emergency-services') ? [{ id: 'emergency-services', label: getLabel('emergency-services', 'জরুরি সেবা', 'Emergency Services'), badge: emergencyList.length ? `${emergencyList.length}` : undefined, icon: ShieldAlert, iconClass: 'bg-rose-600 text-white', children: emergencyChildren }] : []),
      ...(installPromptEvent
        ? [{ id: 'install-pwa-app', label: pick('অ্যাপ ইনস্টল করুন', 'Install App'), sublabel: pick('হোম স্ক্রিনে শর্টকাট যোগ করুন', 'Add shortcut to home screen'), icon: Download, iconClass: 'bg-cyan-700 text-white', onSelect: () => { void handleInstallApp() } }]
        : []),
      ...authItems,
    ]
  }, [
    settings.menu,
    me,
    pick,
    facultiesList,
    socialSitesList,
    categoriesList,
    clubsList,
    communityPagesList,
    associationsList,
    emergencyList,
    bookmarkCount,
    installPromptEvent,
    activeUnivLogo,
    activeUnivLink,
    openClubWindow,
    handleInstallApp,
    handleLogout,
  ])

  const userBanner = me
    ? {
        name: me.full_name,
        subtitle: me.role === 'admin' ? pick('প্রধান অ্যাডমিন', 'Chief Admin') : pick('আমার ড্যাশবোর্ড ও প্রোফাইল', 'My Dashboard & Profile'),
        avatarUrl: me.avatar_url || null,
        href: `/u/${me.id}`,
      }
    : null

  const categoryNavigation = useMemo(
    () =>
      Array.from(
        new Set(
          categoriesList
            .map((c) => c.trim())
            .filter((c) => Boolean(c) && c !== 'দাপ্তরিক পোস্ট')
        )
      ),
    [categoriesList]
  )

  const navGroups = useMemo<NavGroup[]>(() => {
    const ctrlMap = new Map(settings.menu.items.map((c) => [c.id, c]))
    const isVisible = (id: string) => ctrlMap.get(id)?.visible !== false
    const getLabel = (id: string, fallbackBn: string, fallbackEn: string) => {
      const found = ctrlMap.get(id)
      if (!found) return pick(fallbackBn, fallbackEn)
      return pick(found.labelBn || fallbackBn, found.labelEn || fallbackEn)
    }

    const newsCats: NavSubItem[] = []
    const campusCats: NavSubItem[] = []
    const opinionCats: NavSubItem[] = []
    const calendarCats: NavSubItem[] = []

    categoryNavigation.forEach((cat) => {
      const encodedHref = `/category/${encodeURIComponent(cat)}`
      const active = pathname === encodedHref || decodedPathname === `/category/${cat}`
      const item: NavSubItem = { id: `cat-${cat}`, label: cat, href: encodedHref, active }
      const bucket = classifyHeaderCategory(cat)
      if (bucket === 'campus') campusCats.push(item)
      else if (bucket === 'opinion') opinionCats.push(item)
      else if (bucket === 'calendar') calendarCats.push(item)
      else newsCats.push(item)
    })

    const groups: NavGroup[] = [
      {
        id: 'group-news',
        label: pick('সংবাদ বিভাগ', 'News Sections'),
        items: [
          {
            id: 'all-cats-link',
            label: pick('সব ক্যাটাগরি', 'All Categories'),
            href: '/categories',
            active: pathname === '/categories',
          },
          ...newsCats,
        ],
      },
      {
        id: 'group-campus',
        label: pick('ক্যাম্পাস', 'Campus'),
        items: [
          ...(isVisible('news-campus')
            ? [
                {
                  id: 'campus-all-news',
                  label: getLabel('news-campus', 'ক্যাম্পাস সংবাদ', 'Campus News'),
                  href: '/news',
                  active: pathname === '/news',
                },
              ]
            : []),
          ...(isVisible('official-posts')
            ? [
                {
                  id: 'campus-official-posts',
                  label: getLabel('official-posts', 'দাপ্তরিক পোস্ট / Official post', 'Official Post'),
                  href: '/official-posts',
                  active: pathname === '/official-posts',
                },
              ]
            : []),
          ...campusCats,
          ...(isVisible('comm-clubs')
            ? [
                {
                  id: 'campus-clubs',
                  label: getLabel('comm-clubs', 'ক্যাম্পাস ক্লাবসমূহ', 'Campus Clubs'),
                  href: '/clubs',
                  active: pathname === '/clubs',
                },
              ]
            : []),
          ...(isVisible('comm-pages')
            ? [
                {
                  id: 'campus-pages',
                  label: getLabel('comm-pages', 'ক্যাম্পাস পেজসমূহ', 'Campus Pages'),
                  href: '/community',
                  active: pathname === '/community',
                },
              ]
            : []),
          ...(isVisible('comm-student')
            ? [
                {
                  id: 'campus-student-corner',
                  label: getLabel('comm-student', 'শিক্ষার্থী বিভাগ', 'Student Corner'),
                  href: '/student-corner',
                  active: pathname === '/student-corner',
                },
              ]
            : []),
          ...(isVisible('univ-admin')
            ? [
                {
                  id: 'campus-admin',
                  label: getLabel('univ-admin', 'প্রশাসন ও দপ্তর', 'Administration'),
                  href: '/administration',
                  active: pathname === '/administration',
                },
              ]
            : []),
        ],
      },
      {
        id: 'group-opinion',
        label: pick('মতামত ও ফিচার', 'Opinion & Feature'),
        items: [
          ...(isVisible('editorial')
            ? [
                {
                  id: 'opinion-editorial',
                  label: getLabel('editorial', 'সম্পাদকীয় ও মতামত', 'Editorial & Opinion'),
                  href: '/editorial',
                  active: pathname === '/editorial',
                },
              ]
            : []),
          ...opinionCats,
          ...(isVisible('news-factcheck')
            ? [
                {
                  id: 'opinion-factcheck',
                  label: getLabel('news-factcheck', 'ফ্যাক্ট-চেক ডেস্ক', 'Fact-Check'),
                  href: '/fact-check',
                  active: pathname === '/fact-check',
                },
              ]
            : []),
          ...(isVisible('news-timeline')
            ? [
                {
                  id: 'opinion-timeline',
                  label: getLabel('news-timeline', 'ক্যাম্পাস টাইমলাইন', 'Timeline'),
                  href: '/timeline',
                  active: pathname === '/timeline',
                },
              ]
            : []),
          ...(isVisible('news-gallery')
            ? [
                {
                  id: 'opinion-gallery',
                  label: getLabel('news-gallery', 'ফটো ও ভিডিও গ্যালারি', 'Gallery'),
                  href: '/gallery',
                  active: pathname === '/gallery',
                },
              ]
            : []),
        ],
      },
      {
        id: 'group-notices',
        label: pick('নোটিশ', 'Notices'),
        items: [
          ...(isVisible('news-notices')
            ? [
                {
                  id: 'notices-board',
                  label: getLabel('news-notices', 'ডিজিটাল নোটিশ বোর্ড', 'Digital Notices'),
                  href: '/notices',
                  active: pathname === '/notices',
                },
              ]
            : []),
          ...(isVisible('official-posts')
            ? [
                {
                  id: 'notices-official',
                  label: getLabel('official-posts', 'দাপ্তরিক পোস্ট / Official post', 'Official Post'),
                  href: '/official-posts',
                  active: pathname === '/official-posts',
                },
              ]
            : []),
          {
            id: 'notices-events',
            label: pick('অনুষ্ঠানসূচি', 'Events'),
            href: '/events',
            active: pathname === '/events',
          },
          {
            id: 'notices-opportunities',
            label: pick('কর্মশালা ও শিক্ষানবিশি', 'Workshops & Internships'),
            href: '/opportunities',
            active: pathname === '/opportunities',
          },
          ...(isVisible('news-polls')
            ? [
                {
                  id: 'notices-polls',
                  label: getLabel('news-polls', 'ক্যাম্পাস জরিপ', 'Campus Polls'),
                  href: '/polls',
                  active: pathname === '/polls',
                },
              ]
            : []),
        ],
      },
      {
        id: 'group-papers',
        label: pick('পত্রিকা ও প্রকাশনা', 'Press & Archive'),
        accentClass: 'text-[var(--theme-brand)]',
        items: [
          {
            id: 'papers-epaper-live',
            label: pick('ই-পেপার', 'E-Paper'),
            href: '/epaper',
            active: pathname === '/epaper',
          },
          ...(isVisible('news-publications')
            ? [
                {
                  id: 'papers-publications',
                  label: getLabel('news-publications', 'প্রকাশনা ও সংরক্ষণাগার', 'Publications & Archive'),
                  href: '/publications',
                  active: pathname === '/publications',
                },
              ]
            : []),
          {
            id: 'papers-all',
            label: pick('সকল নিউজপেপার', 'All Newspapers'),
            href: '/newspapers',
            active: pathname === '/newspapers',
          },
          {
            id: 'papers-tangail',
            label: pick('টাঙ্গাইল নিউজপেপার', 'Tangail Newspapers'),
            href: '/tangail-newspapers',
            active: pathname === '/tangail-newspapers',
          },
          ...(isVisible('comm-associations')
            ? [
                {
                  id: 'papers-assoc',
                  label: getLabel('comm-associations', 'সাংবাদিক সমিতি', 'Associations'),
                  href: '/associations',
                  active: pathname === '/associations',
                },
              ]
            : []),
        ],
      },
      {
        id: 'group-calendar',
        label: pick('ক্যালেন্ডার ও সেবা', 'Calendar & Services'),
        accentClass: 'text-emerald-700 dark:text-emerald-300',
        items: [
          {
            id: 'cal-main',
            label: pick('ডিজিটাল ক্যালেন্ডার', 'Digital Calendar'),
            href: '/calendar',
            active: pathname === '/calendar',
          },
          {
            id: 'cal-mbstu-tab',
            label: pick('মাভাবিপ্রবি ক্যালেন্ডার', 'MBSTU Calendar'),
            href: '/calendar?tab=mbstu',
          },
          {
            id: 'cal-namaz-tab',
            label: pick('নামাজের সময়সূচি', 'Namaz Schedule'),
            href: '/calendar?tab=namaz',
          },
          {
            id: 'cal-ramadan-tab',
            label: pick('রমজান ক্যালেন্ডার', 'Ramadan Calendar'),
            href: '/calendar?tab=ramadan',
          },
          ...calendarCats,
          ...(isVisible('emergency-services')
            ? [
                {
                  id: 'cal-emergency',
                  label: getLabel('emergency-services', 'জরুরি সেবা', 'Emergency Services'),
                  href: '/emergency',
                  active: pathname === '/emergency',
                },
              ]
            : []),
        ],
      },
    ]

    return groups.filter((g) => g.items.length > 0)
  }, [categoryNavigation, decodedPathname, pathname, pick, settings.menu.items])

  const activeOpenGroup = useMemo(
    () => navGroups.find((g) => g.id === openGroupId) || null,
    [navGroups, openGroupId]
  )

  const noOverlayOpen = !menuOpen && !bookmarksOpen && !tipOpen
  const isBottomHomeActive = pathname === '/'
  const isBottomCatActive = pathname === '/categories' || pathname.startsWith('/category/')
  const isBottomVideoActive = pathname === '/reels' || pathname.startsWith('/reel/')
  const isBottomNoticeActive = pathname === '/notices' || pathname.startsWith('/notices/')

  return (
    <>
      <header className="site-header contents">
        {/* স্ক্রলিংয়ের সময় লোগোর অংশটি স্বাভাবিকভাবে উপরে সরে যাবে */}
        <div className="w-full border-b border-[var(--theme-card-border)] bg-[var(--theme-header-bg,var(--theme-bg-solid))] text-[var(--theme-text-title)] backdrop-blur-xl">
          <div className="mx-auto flex h-20 sm:h-26 max-w-7xl items-center justify-center px-2 sm:px-4">
            <div className="flex items-center justify-center min-w-0 w-full px-0 text-center overflow-visible">
              <Logo compact />
            </div>
          </div>
        </div>

        {/* স্ক্রলিংয়ের সময় শুধু ক্যাটাগরি বারটি উপরে স্টিকি থাকবে */}
        <nav
          ref={navContainerRef}
          className="home-category-nav sticky top-0 z-50 w-full border-b border-[var(--theme-card-border)] bg-[var(--theme-nav-bg)]/95 text-[var(--theme-text-title)] shadow-2xs backdrop-blur-xl"
          aria-label="সংবাদ বিভাগ"
        >
          <div className="mx-auto flex max-w-7xl items-stretch">
            <div
              ref={navScrollRef}
              onScroll={updateNavScrollHint}
              className="flex min-w-0 flex-1 items-center overflow-x-auto scroll-smooth px-2 sm:px-4 scrollbar-none"
            >
              <Link
                href="/"
                onClick={() => setOpenGroupId(null)}
                aria-label={pick('হোম', 'Home')}
                aria-current={pathname === '/' ? 'page' : undefined}
                className="home-category-nav-link shrink-0 px-3 py-2.5 text-sm font-bold text-[var(--theme-text-title)] transition hover:text-[var(--theme-brand)]"
              >
                <Home className="size-4" aria-hidden="true" />
              </Link>

              <Link
                href="/search"
                onClick={() => setOpenGroupId(null)}
                aria-label="Search"
                aria-current={pathname === '/search' ? 'page' : undefined}
                title={pick('সংবাদ অনুসন্ধান করুন', 'Search News')}
                className="home-category-nav-link shrink-0 flex items-center gap-1 px-3 py-2.5 text-sm font-bold text-[var(--theme-text-title)] hover:text-[var(--theme-brand)] transition whitespace-nowrap border-r border-[var(--theme-card-border)] mr-1"
              >
                <Search className="size-4 text-[var(--theme-brand)] shrink-0" />
                <span className="hidden sm:inline">{pick('অনুসন্ধান', 'Search')}</span>
              </Link>

              <Link
                href="/news"
                onClick={() => setOpenGroupId(null)}
                aria-current={pathname === '/news' ? 'page' : undefined}
                className="home-category-nav-link shrink-0 px-3 py-2.5 text-[14px] sm:text-sm font-black text-[#c8102e] whitespace-nowrap"
              >
                {pick('সর্বশেষ', 'Latest')}
              </Link>

              <Link
                href="/epaper"
                onClick={() => setOpenGroupId(null)}
                aria-current={pathname === '/epaper' ? 'page' : undefined}
                className="home-category-nav-link shrink-0 px-3 py-2.5 text-[14px] sm:text-sm font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap"
              >
                {pick('ই-পেপার', 'E-Paper')}
              </Link>

              {navGroups.map((group) => {
                const isGroupOpen = openGroupId === group.id
                const hasActiveChild = group.items.some((item) => item.active)
                return (
                  <button
                    key={group.id}
                    type="button"
                    aria-expanded={isGroupOpen}
                    aria-controls="header-subnav-panel"
                    onClick={() =>
                      setOpenGroupId((prev) => (prev === group.id ? null : group.id))
                    }
                    className={`home-category-nav-link shrink-0 inline-flex items-center gap-1 px-3 py-2.5 text-[14px] sm:text-sm font-bold whitespace-nowrap cursor-pointer transition ${
                      isGroupOpen || hasActiveChild
                        ? 'text-[var(--theme-brand)] bg-[var(--theme-brand-soft)]/70'
                        : group.accentClass || ''
                    }`}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`size-3.5 shrink-0 transition-transform duration-200 ${
                        isGroupOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </div>

            {canScrollNavRight && (
              <button
                type="button"
                aria-label={pick('ডানে আরও দেখুন', 'Scroll categories right')}
                onClick={() => {
                  navScrollRef.current?.scrollBy({ left: 160, behavior: 'smooth' })
                }}
                className="flex shrink-0 items-center justify-center border-l border-[var(--theme-card-border)]/70 bg-[var(--theme-nav-bg)] px-2 text-[var(--theme-brand)] hover:bg-[var(--theme-brand-soft)] transition cursor-pointer"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* টাচ করলে সংশ্লিষ্ট গ্রুপের সব সাব-ট্যাব এখানে খুলে যাবে (ডানে-বামে স্ক্রলযোগ্য) */}
          {activeOpenGroup && (
            <div
              id="header-subnav-panel"
              className="border-t border-[var(--theme-card-border)] bg-[var(--theme-surface-2,var(--theme-nav-bg))] text-[var(--theme-text-title)] shadow-md"
            >
              <div className="mx-auto flex max-w-7xl items-center gap-1 px-2 sm:px-4 py-2">
                <div
                  ref={subNavScrollRef}
                  onScroll={updateSubNavScrollHint}
                  className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth scrollbar-none py-0.5"
                >
                  {activeOpenGroup.items.map((sub) => (
                    <Link
                      key={sub.id}
                      href={sub.href}
                      onClick={() => setOpenGroupId(null)}
                      aria-current={sub.active ? 'page' : undefined}
                      className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-bold whitespace-nowrap transition ${
                        sub.active
                          ? 'border-[var(--theme-brand)] bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] shadow-2xs'
                          : 'border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] hover:text-[var(--theme-brand)]'
                      }`}
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>

                {canScrollSubNavRight && (
                  <button
                    type="button"
                    aria-label={pick('ডানে আরও দেখুন', 'Scroll sub-items right')}
                    onClick={() => {
                      subNavScrollRef.current?.scrollBy({ left: 160, behavior: 'smooth' })
                    }}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-brand)] hover:bg-[var(--theme-brand-soft)] transition cursor-pointer"
                  >
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  aria-label={pick('বন্ধ করুন', 'Close')}
                  onClick={() => setOpenGroupId(null)}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] transition cursor-pointer"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </nav>
      </header>

      {/* পরিচ্ছন্ন ৫-আইটেমের মোবাইল বটম নেভিগেশন বার */}
      <nav
        aria-label={pick('নিচের নেভিগেশন বার', 'Bottom navigation')}
        className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-[var(--theme-card-border)] bg-[var(--theme-header-bg,var(--theme-bg-solid))]/95 text-[var(--theme-text-body)] shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid h-14 w-full grid-cols-5 items-stretch px-1">
          <Link
            href="/"
            onClick={closeOverlays}
            aria-current={isBottomHomeActive && noOverlayOpen ? 'page' : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors active:scale-95 ${
              isBottomHomeActive && noOverlayOpen
                ? 'text-[var(--theme-brand)] font-bold'
                : 'text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] font-medium'
            }`}
          >
            <Home className="size-4.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{pick('হোম', 'Home')}</span>
          </Link>

          <Link
            href="/categories"
            onClick={closeOverlays}
            aria-current={isBottomCatActive && noOverlayOpen ? 'page' : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors active:scale-95 ${
              isBottomCatActive && noOverlayOpen
                ? 'text-[var(--theme-brand)] font-bold'
                : 'text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] font-medium'
            }`}
          >
            <LayoutGrid className="size-4.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{pick('বিভাগ', 'Topics')}</span>
          </Link>

          <Link
            href="/reels"
            onClick={closeOverlays}
            aria-current={isBottomVideoActive && noOverlayOpen ? 'page' : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors active:scale-95 ${
              isBottomVideoActive && noOverlayOpen
                ? 'text-[var(--theme-brand)] font-bold'
                : 'text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] font-medium'
            }`}
          >
            <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full border-[1.75px] border-current">
              <Play className="size-2.5 fill-current ml-0.5" aria-hidden="true" />
            </span>
            <span className="truncate">{pick('ভিডিও', 'Video')}</span>
          </Link>

          <Link
            href="/notices"
            onClick={closeOverlays}
            aria-current={isBottomNoticeActive && noOverlayOpen ? 'page' : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors active:scale-95 ${
              isBottomNoticeActive && noOverlayOpen
                ? 'text-[var(--theme-brand)] font-bold'
                : 'text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] font-medium'
            }`}
          >
            <Bell className="size-4.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{pick('নোটিশ', 'Notices')}</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setOpenGroupId(null)
              if (typeof window !== 'undefined') {
                try {
                  const url = new URL(window.location.href)
                  if (!url.searchParams.has('mbstu_menu')) {
                    url.searchParams.set('mbstu_menu', '0')
                    const prev =
                      window.history.state && typeof window.history.state === 'object'
                        ? (window.history.state as Record<string, unknown>)
                        : {}
                    window.history.pushState(
                      { ...prev, mbstuMenuOpen: true, mbstuMenuDepth: 0 },
                      '',
                      `${url.pathname}${url.search}${url.hash}`
                    )
                  }
                } catch {}
              }
              setMenuOpen(true)
            }}
            aria-expanded={menuOpen}
            aria-label={pick('আরও মেনু', 'More menu')}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors active:scale-95 cursor-pointer ${
              menuOpen
                ? 'text-[var(--theme-brand)] font-bold'
                : 'text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] font-medium'
            }`}
          >
            <Menu className="size-4.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{pick('আরও', 'More')}</span>
          </button>
        </div>
      </nav>

      <DrillDownMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={menuItems}
        rootTitle={pick('প্রধান মেনু', 'Main Menu')}
        userBanner={userBanner}
      />

      <BookmarksDialog open={bookmarksOpen} onClose={() => setBookmarksOpen(false)} />
      <TipSubmissionDialog open={tipOpen} onClose={() => setTipOpen(false)} />
    </>
  )
}
