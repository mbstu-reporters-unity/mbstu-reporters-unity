'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flag,
  GraduationCap,
  Home,
  LayoutGrid,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import {
  BD_DISTRICTS,
  BN_MONTHS_GREGORIAN,
  BN_WEEKDAYS_FULL,
  BN_WEEKDAYS_SHORT,
  calculatePrayerTimes,
  calculateQibla,
  formatDurationBn,
  formatHourToBn12,
  formatIsoDate,
  getActiveWaqtState,
  getBengaliDate,
  getHijriDate,
  toBnDigits,
  type AsrMethod,
  type DistrictInfo,
} from '@/lib/calendar-engine'
import {
  DAILY_AYAHS,
  DAILY_HADITHS,
  DEFAULT_CALENDAR_CONFIG,
  EVENT_TYPE_META,
  fetchCalendarConfigFromSupabase,
  fetchCalendarEventsFromSupabase,
  getAnnualFixedEventsForYear,
  type CalendarConfig,
  type CalendarEventItem,
  type CalendarEventType,
} from '@/lib/mbstu-calendar-data'
import {
  DaysView,
  HijriView,
  NamazTimetableView,
  QiblaView,
  RamadanView,
  TasbihView,
  TrackerQazaView,
  type PrayerLogDay,
  type QazaCounts,
} from './calendar-subtabs'

export type CalendarTab =
  | 'home'
  | 'mbstu'
  | 'namaz'
  | 'ramadan'
  | 'hijri'
  | 'days'
  | 'qibla'
  | 'tasbih'
  | 'tracker'

const VALID_TABS: CalendarTab[] = [
  'home',
  'mbstu',
  'namaz',
  'ramadan',
  'hijri',
  'days',
  'qibla',
  'tasbih',
  'tracker',
]

const STORAGE_DISTRICT = 'mbstu_cal_district_v1'
const STORAGE_ASR = 'mbstu_cal_asr_v1'
const STORAGE_TASBIH = 'mbstu_cal_tasbih_v1'
const STORAGE_TRACKER = 'mbstu_cal_tracker_v1'
const STORAGE_QAZA = 'mbstu_cal_qaza_v1'

const ALL_CORE_TABS: Array<{ id: CalendarTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'হোম', icon: Home },
  { id: 'mbstu', label: 'মাভাবিপ্রবি ক্যালেন্ডার', icon: GraduationCap },
  { id: 'namaz', label: 'নামাজের সময়সূচি', icon: Clock },
  { id: 'ramadan', label: 'রমজান', icon: Moon },
  { id: 'hijri', label: 'হিজরি ও বাংলা', icon: CalendarDays },
  { id: 'days', label: 'দিবস ও কর্মসূচি', icon: Flag },
  { id: 'qibla', label: 'কিবলা', icon: Compass },
  { id: 'tasbih', label: 'তাসবিহ', icon: Sparkles },
  { id: 'tracker', label: 'নামাজ ট্র্যাকার', icon: CheckCircle2 },
]

export function DigitalCalendarApp() {
  const searchParams = useSearchParams()
  const urlTab = searchParams?.get('tab') as CalendarTab | null

  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState<CalendarTab>('home')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerDragX, setDrawerDragX] = useState(0)
  const [locationModalOpen, setLocationModalOpen] = useState(false)
  const [stickyTop, setStickyTop] = useState(0)

  const tabsContainerRef = useRef<HTMLDivElement>(null)
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const drawerTouchRef = useRef<{
    startX: number
    startY: number
    startTime: number
    lastDx: number
    lock: 'none' | 'horizontal' | 'vertical'
  } | null>(null)

  const [districtSearch, setDistrictSearch] = useState('')
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('tangail')
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number; label: string } | null>(null)
  const [gpsLoading, setGpsLoading] = useState(false)

  const [now, setNow] = useState<Date | null>(null)
  const [asrMethod, setAsrMethod] = useState<AsrMethod>('hanafi')
  const [showDetailedTimes, setShowDetailedTimes] = useState(false)

  const [config, setConfig] = useState<CalendarConfig>(DEFAULT_CALENDAR_CONFIG)
  const [dbEvents, setDbEvents] = useState<CalendarEventItem[]>([])

  const [viewYear, setViewYear] = useState<number>(2026)
  const [viewMonth, setViewMonth] = useState<number>(11)
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>('2026-12-15')
  const [eventFilter, setEventFilter] = useState<'all' | CalendarEventType>('all')
  const [eventSearch, setEventSearch] = useState('')

  const [tasbihType, setTasbihType] = useState<'subhanallah' | 'alhamdulillah' | 'allahuakbar'>('subhanallah')
  const [tasbihTarget, setTasbihTarget] = useState<number>(33)
  const [tasbihCounts, setTasbihCounts] = useState<Record<string, number>>({
    subhanallah: 0,
    alhamdulillah: 0,
    allahuakbar: 0,
  })
  const [tasbihRounds, setTasbihRounds] = useState<number>(0)
  const [tasbihTotal, setTasbihTotal] = useState<number>(0)

  const [trackerMap, setTrackerMap] = useState<Record<string, PrayerLogDay>>({})
  const [qazaCounts, setQazaCounts] = useState<QazaCounts>({
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
    witr: 0,
  })

  useEffect(() => {
    if (urlTab && VALID_TABS.includes(urlTab)) {
      setActiveTab(urlTab)
    }
  }, [urlTab])

  // মূল সাইটের স্টিকি ক্যাটাগরি বারের নিচে ক্যালেন্ডার ট্যাব বার সঠিকভাবে বসানো
  useEffect(() => {
    const updateStickyTop = () => {
      const nav = document.querySelector('.home-category-nav') as HTMLElement | null
      const header = document.querySelector('header.site-header') as HTMLElement | null
      const target = nav || header
      if (!target) {
        setStickyTop(0)
        return
      }
      const rect = target.getBoundingClientRect()
      const next = Math.max(0, Math.round(rect.bottom))
      setStickyTop((prev) => (prev === next ? prev : next))
    }

    updateStickyTop()
    window.addEventListener('scroll', updateStickyTop, { passive: true })
    window.addEventListener('resize', updateStickyTop)

    const observeEl =
      document.querySelector('.home-category-nav') || document.querySelector('header.site-header')
    const ro =
      typeof ResizeObserver !== 'undefined' && observeEl
        ? new ResizeObserver(updateStickyTop)
        : null
    if (ro && observeEl) ro.observe(observeEl)

    return () => {
      window.removeEventListener('scroll', updateStickyTop)
      window.removeEventListener('resize', updateStickyTop)
      ro?.disconnect()
    }
  }, [])

  // অ্যাক্টিভ ট্যাবটি হরাইজন্টাল বারে মাঝখানে স্ক্রল করে আনা
  useEffect(() => {
    const container = tabsContainerRef.current
    const btn = tabButtonRefs.current[activeTab]
    if (!container || !btn) return
    const targetLeft = btn.offsetLeft - container.clientWidth / 2 + btn.clientWidth / 2
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
  }, [activeTab])

  // Escape কী চেপে ড্রয়ার বা মডাল বন্ধ করা
  useEffect(() => {
    if (!drawerOpen && !locationModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (locationModalOpen) setLocationModalOpen(false)
        else if (drawerOpen) setDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen, locationModalOpen])

  const loadRemoteData = useCallback(async () => {
    const [events, cfg] = await Promise.all([
      fetchCalendarEventsFromSupabase(),
      fetchCalendarConfigFromSupabase(),
    ])
    setDbEvents(events)
    setConfig(cfg)
    try {
      const savedDist = localStorage.getItem(STORAGE_DISTRICT)
      if (!savedDist && cfg.defaultDistrictId) {
        setSelectedDistrictId(cfg.defaultDistrictId)
      }
    } catch {}
  }, [])

  useEffect(() => {
    setMounted(true)
    const initialNow = new Date()
    setNow(initialNow)
    setViewYear(initialNow.getFullYear())
    setViewMonth(initialNow.getMonth())
    setSelectedIsoDate(formatIsoDate(initialNow))

    try {
      const savedDist = localStorage.getItem(STORAGE_DISTRICT)
      if (savedDist && BD_DISTRICTS.some((d) => d.id === savedDist)) setSelectedDistrictId(savedDist)

      const savedAsr = localStorage.getItem(STORAGE_ASR)
      if (savedAsr === 'hanafi' || savedAsr === 'shafi') setAsrMethod(savedAsr)

      const savedTasbih = localStorage.getItem(STORAGE_TASBIH)
      if (savedTasbih) {
        const p = JSON.parse(savedTasbih)
        if (p.counts) setTasbihCounts(p.counts)
        if (typeof p.rounds === 'number') setTasbihRounds(p.rounds)
        if (typeof p.total === 'number') setTasbihTotal(p.total)
        if (typeof p.target === 'number') setTasbihTarget(p.target)
      }

      const savedTracker = localStorage.getItem(STORAGE_TRACKER)
      if (savedTracker) setTrackerMap(JSON.parse(savedTracker))

      const savedQaza = localStorage.getItem(STORAGE_QAZA)
      if (savedQaza) setQazaCounts(JSON.parse(savedQaza))
    } catch {}

    const timer = setInterval(() => setNow(new Date()), 1000)

    void loadRemoteData()

    return () => clearInterval(timer)
  }, [loadRemoteData])

  const activeDistrict: DistrictInfo = useMemo(
    () => BD_DISTRICTS.find((d) => d.id === selectedDistrictId) || BD_DISTRICTS[0],
    [selectedDistrictId]
  )

  const activeCoords = useMemo(() => {
    if (gpsCoords) return { lat: gpsCoords.lat, lng: gpsCoords.lng, label: gpsCoords.label }
    return { lat: activeDistrict.lat, lng: activeDistrict.lng, label: activeDistrict.nameBn }
  }, [gpsCoords, activeDistrict])

  const currentNow = now || new Date(2026, 11, 15, 19, 30, 0)
  const todayIso = formatIsoDate(currentNow)

  const todayPrayer = useMemo(
    () =>
      calculatePrayerTimes(
        currentNow,
        activeCoords.lat,
        activeCoords.lng,
        asrMethod,
        config.sehriBufferMin
      ),
    [currentNow, activeCoords.lat, activeCoords.lng, asrMethod, config.sehriBufferMin]
  )
  const waqtState = useMemo(() => getActiveWaqtState(currentNow, todayPrayer), [currentNow, todayPrayer])
  const todayBengali = useMemo(() => getBengaliDate(currentNow), [currentNow])
  const todayHijri = useMemo(
    () => getHijriDate(currentNow, config.hijriOffset),
    [currentNow, config.hijriOffset]
  )
  const qiblaInfo = useMemo(
    () => calculateQibla(activeCoords.lat, activeCoords.lng),
    [activeCoords.lat, activeCoords.lng]
  )

  const getEventsForYear = useCallback(
    (year: number): CalendarEventItem[] => {
      const builtIn = getAnnualFixedEventsForYear(year)
      const fromDb = dbEvents.filter((e) => e.year === year)
      if (fromDb.length === 0) return builtIn
      const map = new Map<string, CalendarEventItem>()
      builtIn.forEach((ev) => map.set(`${ev.start_date}-${ev.title_bn}`, ev))
      fromDb.forEach((ev) => map.set(`${ev.start_date}-${ev.title_bn}`, ev))
      return Array.from(map.values()).sort((a, b) => a.start_date.localeCompare(b.start_date))
    },
    [dbEvents]
  )

  const currentViewYearEvents = useMemo(() => getEventsForYear(viewYear), [getEventsForYear, viewYear])
  const todayEvents = useMemo(
    () => getEventsForYear(currentNow.getFullYear()).filter((ev) => todayIso >= ev.start_date && todayIso <= ev.end_date),
    [getEventsForYear, currentNow, todayIso]
  )

  const campusStatusToday = useMemo(() => {
    const dayOfWeek = currentNow.getDay()
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6
    const fullHoliday = todayEvents.find(
      (e) =>
        e.event_type === 'university_holiday' ||
        e.event_type === 'national_day' ||
        e.event_type === 'islamic_day' ||
        (Boolean(e.office_days) && e.office_days! > 0)
    )
    const classOnlyHoliday = todayEvents.find(
      (e) => e.event_type === 'class_holiday' || (Boolean(e.class_days) && !e.office_days)
    )
    if (fullHoliday) {
      return {
        status: 'ক্লাস ও অফিস ছুটি',
        badgeCls: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
      }
    }
    if (classOnlyHoliday) {
      return {
        status: 'ক্লাস ছুটি (অফিস খোলা)',
        badgeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
      }
    }
    if (isWeekend) {
      return {
        status: 'সাপ্তাহিক ছুটি',
        badgeCls: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
      }
    }
    return {
      status: 'ক্লাস ও অফিস খোলা',
      badgeCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    }
  }, [currentNow, todayEvents])

  const upcomingEvents = useMemo(() => {
    const all = [
      ...getEventsForYear(currentNow.getFullYear()),
      ...getEventsForYear(currentNow.getFullYear() + 1),
    ]
    return all
      .filter((e) => e.end_date >= todayIso)
      .sort((a, b) => a.start_date.localeCompare(b.start_date))
      .slice(0, 5)
  }, [getEventsForYear, currentNow, todayIso])

  const dayOfYearIndex = useMemo(() => {
    const start = new Date(currentNow.getFullYear(), 0, 0)
    return Math.floor((currentNow.getTime() - start.getTime()) / 86400000)
  }, [currentNow])
  const dailyAyah = DAILY_AYAHS[dayOfYearIndex % DAILY_AYAHS.length]
  const dailyHadith = DAILY_HADITHS[dayOfYearIndex % DAILY_HADITHS.length]

  const selectDistrict = (d: DistrictInfo) => {
    setGpsCoords(null)
    setSelectedDistrictId(d.id)
    setLocationModalOpen(false)
    try {
      localStorage.setItem(STORAGE_DISTRICT, d.id)
    } catch {}
  }

  const detectGpsLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'GPS বর্তমান অবস্থান',
        })
        setGpsLoading(false)
        setLocationModalOpen(false)
      },
      () => setGpsLoading(false),
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const persistTasbih = (
    nextCounts: Record<string, number>,
    nextRounds: number,
    nextTotal: number,
    nextTarget: number
  ) => {
    try {
      localStorage.setItem(
        STORAGE_TASBIH,
        JSON.stringify({ counts: nextCounts, rounds: nextRounds, total: nextTotal, target: nextTarget })
      )
    } catch {}
  }

  const handleTasbihTap = () => {
    const cur = tasbihCounts[tasbihType] || 0
    let nextCount = cur + 1
    let nextRounds = tasbihRounds
    if (nextCount >= tasbihTarget) {
      nextCount = 0
      nextRounds += 1
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([70, 50, 70])
    } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(20)
    }
    const nextCounts = { ...tasbihCounts, [tasbihType]: nextCount }
    const nextTotal = tasbihTotal + 1
    setTasbihCounts(nextCounts)
    setTasbihRounds(nextRounds)
    setTasbihTotal(nextTotal)
    persistTasbih(nextCounts, nextRounds, nextTotal, tasbihTarget)
  }

  const resetTasbih = () => {
    const nextCounts = { ...tasbihCounts, [tasbihType]: 0 }
    setTasbihCounts(nextCounts)
    persistTasbih(nextCounts, tasbihRounds, tasbihTotal, tasbihTarget)
  }

  const todayLog: PrayerLogDay = trackerMap[todayIso] || {}
  const togglePrayerLog = (key: keyof PrayerLogDay) => {
    const updatedDay = { ...todayLog, [key]: !todayLog[key] }
    const nextMap = { ...trackerMap, [todayIso]: updatedDay }
    setTrackerMap(nextMap)
    try {
      localStorage.setItem(STORAGE_TRACKER, JSON.stringify(nextMap))
    } catch {}
  }
  const todayCompletedCount = (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as Array<keyof PrayerLogDay>).filter(
    (k) => Boolean(todayLog[k])
  ).length

  const updateQaza = (key: keyof QazaCounts, delta: number) => {
    const next = { ...qazaCounts, [key]: Math.max(0, (qazaCounts[key] || 0) + delta) }
    setQazaCounts(next)
    try {
      localStorage.setItem(STORAGE_QAZA, JSON.stringify(next))
    } catch {}
  }

  const last7Days = useMemo(() => {
    const out: Array<{ iso: string; dayShort: string; count: number; isToday: boolean }> = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(currentNow.getFullYear(), currentNow.getMonth(), currentNow.getDate() - i, 12, 0, 0)
      const iso = formatIsoDate(d)
      const log = trackerMap[iso] || {}
      const count = (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as Array<keyof PrayerLogDay>).filter((k) =>
        Boolean(log[k])
      ).length
      out.push({ iso, dayShort: BN_WEEKDAYS_SHORT[d.getDay()], count, isToday: i === 0 })
    }
    return out
  }, [currentNow, trackerMap])

  const calendarGridDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1, 12, 0, 0)
    const startWeekday = firstDay.getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const cells: Array<{
      date: Date | null
      iso: string
      bengaliDay?: number
      hijriDay?: number
      events: CalendarEventItem[]
      isWeekend?: boolean
    }> = []

    for (let i = 0; i < startWeekday; i++) cells.push({ date: null, iso: `empty-${i}`, events: [] })
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d, 12, 0, 0)
      const iso = formatIsoDate(dt)
      const bn = getBengaliDate(dt)
      const hj = getHijriDate(dt, config.hijriOffset)
      const dayEvents = currentViewYearEvents.filter((ev) => iso >= ev.start_date && iso <= ev.end_date)
      const wd = dt.getDay()
      cells.push({
        date: dt,
        iso,
        bengaliDay: bn.day,
        hijriDay: hj.day,
        events: dayEvents,
        isWeekend: wd === 5 || wd === 6,
      })
    }
    return cells
  }, [viewYear, viewMonth, config.hijriOffset, currentViewYearEvents])

  const selectedDayDetails = useMemo(() => {
    const [y, m, d] = selectedIsoDate.split('-').map(Number)
    const dt = new Date(y || 2026, (m || 12) - 1, d || 15, 12, 0, 0)
    const evs = getEventsForYear(dt.getFullYear()).filter(
      (ev) => selectedIsoDate >= ev.start_date && selectedIsoDate <= ev.end_date
    )
    return {
      date: dt,
      bn: getBengaliDate(dt),
      hj: getHijriDate(dt, config.hijriOffset),
      prayer: calculatePrayerTimes(dt, activeCoords.lat, activeCoords.lng, asrMethod, config.sehriBufferMin),
      events: evs,
    }
  }, [selectedIsoDate, getEventsForYear, config.hijriOffset, config.sehriBufferMin, activeCoords.lat, activeCoords.lng, asrMethod])

  const filteredYearEvents = useMemo(() => {
    return currentViewYearEvents.filter((ev) => {
      if (eventFilter !== 'all' && ev.event_type !== eventFilter) return false
      if (eventSearch.trim()) {
        const q = eventSearch.trim().toLowerCase()
        return (
          ev.title_bn.toLowerCase().includes(q) ||
          (ev.title_en || '').toLowerCase().includes(q) ||
          (ev.note_bn || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [currentViewYearEvents, eventFilter, eventSearch])

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase()
    if (!q) return BD_DISTRICTS
    return BD_DISTRICTS.filter(
      (d) =>
        d.nameBn.toLowerCase().includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.divisionBn.toLowerCase().includes(q)
    )
  }, [districtSearch])

  const changeTab = (t: CalendarTab) => {
    setActiveTab(t)
    setDrawerOpen(false)
    setDrawerDragX(0)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.set('tab', t)
      window.history.replaceState({}, '', `${url.pathname}${url.search}`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleDrawerTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return
    drawerTouchRef.current = {
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startTime: Date.now(),
      lastDx: 0,
      lock: 'none',
    }
  }

  const handleDrawerTouchMove = (e: React.TouchEvent) => {
    const t = drawerTouchRef.current
    if (!t || e.touches.length !== 1) return
    const dx = e.touches[0].clientX - t.startX
    const dy = e.touches[0].clientY - t.startY

    if (t.lock === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        t.lock = 'vertical'
        return
      }
      if (dx < -10 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        t.lock = 'horizontal'
      }
    }

    if (t.lock === 'horizontal') {
      const clamped = Math.min(0, dx)
      t.lastDx = clamped
      setDrawerDragX(clamped)
    }
  }

  const handleDrawerTouchEnd = () => {
    const t = drawerTouchRef.current
    drawerTouchRef.current = null
    if (!t || t.lock !== 'horizontal') {
      if (drawerDragX !== 0) setDrawerDragX(0)
      return
    }
    const dist = Math.abs(t.lastDx)
    const elapsed = Math.max(1, Date.now() - t.startTime)
    const velocity = dist / elapsed
    setDrawerDragX(0)
    if (dist > 60 || (dist > 28 && velocity > 0.35)) {
      setDrawerOpen(false)
    }
  }

  return (
    <div className="hero-daylight-dark-surface relative min-h-[calc(100vh-110px)] bg-gradient-to-b from-[#07261c] via-[#051d15] to-[#03130d] text-slate-100 pb-20 sm:pb-12">
      {/* অ্যাপের টাইটেল ও অবস্থান অংশ (স্ক্রল করলে স্বাভাবিকভাবে উপরে সরে যাবে) */}
      <div className="border-b border-emerald-500/15 bg-[#062218]/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => (activeTab === 'home' ? setDrawerOpen(true) : changeTab('home'))}
              className="flex size-8.5 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-900/50 text-emerald-100 hover:bg-emerald-800/70 transition cursor-pointer"
              aria-label={activeTab === 'home' ? 'মেনু খুলুন' : 'হোমে ফিরুন'}
            >
              {activeTab === 'home' ? <Menu className="size-4.5" /> : <ArrowLeft className="size-4.5" />}
            </button>

            <div className="flex items-center gap-2 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={config.calendarLogoUrl || '/logo.png'}
                alt="MBSTU Reporters' Unity"
                className="size-8 shrink-0 rounded-xl bg-white p-0.5 object-contain shadow-sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm sm:text-base font-bold text-white leading-tight">
                  {config.calendarTitleBn}
                </p>
                <button
                  type="button"
                  onClick={() => setLocationModalOpen(true)}
                  className="flex items-center gap-1 text-[11px] text-emerald-300 hover:text-amber-300 transition cursor-pointer truncate"
                >
                  <MapPin className="size-3 shrink-0" />
                  <span className="truncate">{activeCoords.label}</span>
                  <ChevronDown className="size-3 shrink-0" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-900/40 px-2.5 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-800/60 transition cursor-pointer"
            >
              <LayoutGrid className="size-4" />
              <span className="hidden sm:inline">সব মেনু</span>
            </button>
          </div>
        </div>
      </div>

      {/* দ্রুত ট্যাব সুইচার (শুধু এই সরু বারটি মূল সাইটের ক্যাটাগরি বারের নিচে স্টিকি থাকবে) */}
      <div
        style={{ top: `${stickyTop}px` }}
        className="sticky z-30 border-b border-emerald-500/20 bg-[#062218]/95 backdrop-blur-xl transition-[top] duration-150"
      >
        <div
          ref={tabsContainerRef}
          className="mx-auto flex max-w-5xl items-center gap-1.5 overflow-x-auto px-3 py-2 scrollbar-none sm:px-5"
        >
          {ALL_CORE_TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabButtonRefs.current[tab.id] = el
                }}
                type="button"
                onClick={() => changeTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'border-amber-400/60 bg-amber-400 text-[#052016] shadow-sm'
                    : 'border-emerald-500/25 bg-emerald-950/60 text-emerald-100 hover:border-emerald-400/50'
                }`}
              >
                <Icon className="size-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* মূল কন্টেন্ট */}
      <div className="mx-auto max-w-5xl px-3 py-4 sm:px-5 sm:py-6 space-y-5">
        {activeTab === 'home' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-[#0c3527] to-[#08241a] p-4 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-2">
                    <span className="rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-black text-[#052016]">
                      আজ
                    </span>
                    <h1 className="text-lg sm:text-xl font-bold text-amber-300">
                      {BN_WEEKDAYS_FULL[currentNow.getDay()]}, {toBnDigits(currentNow.getDate())}{' '}
                      {BN_MONTHS_GREGORIAN[currentNow.getMonth()]} {toBnDigits(currentNow.getFullYear())}
                    </h1>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-emerald-200/90">
                    {todayHijri.formatted} • {todayBengali.formatted} বঙ্গাব্দ
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => changeTab('mbstu')}
                  className={`rounded-xl border px-3 py-1.5 text-left transition cursor-pointer ${campusStatusToday.badgeCls}`}
                >
                  <p className="text-[11px] font-bold opacity-85">মাভাবিপ্রবি ক্যাম্পাস</p>
                  <p className="text-xs sm:text-sm font-black">{campusStatusToday.status}</p>
                </button>
              </div>
              {todayEvents.length > 0 && (
                <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  ★ আজকের উল্লেখযোগ্য দিন: {todayEvents.map((e) => e.title_bn).join(' • ')}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-b from-[#0a2f22] to-[#061e16] p-4 sm:p-5 shadow-lg">
              <div className="flex items-center justify-between text-[11px] text-emerald-200/80 mb-2">
                <span>মধ্যরাত {formatHourToBn12(todayPrayer.midnight)}</span>
                <span>তাহাজ্জুদ {formatHourToBn12(todayPrayer.tahajjud)}</span>
              </div>

              <div className="relative mx-auto max-w-md pt-1 pb-2">
                <svg viewBox="0 0 320 125" className="w-full overflow-visible">
                  <path
                    d="M 24 108 A 136 104 0 0 1 296 108"
                    fill="none"
                    stroke="rgba(16,185,129,0.22)"
                    strokeWidth="6"
                    strokeDasharray="4 6"
                  />
                  <path
                    d="M 24 108 A 136 104 0 0 1 296 108"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="4"
                    strokeDasharray="410"
                    strokeDashoffset={410 - (410 * waqtState.progressPct) / 100}
                    strokeLinecap="round"
                  />
                  <line x1="10" y1="108" x2="310" y2="108" stroke="rgba(52,211,153,0.35)" strokeWidth="1.5" />
                  {(() => {
                    const angle = Math.PI - (waqtState.progressPct / 100) * Math.PI
                    const cx = 160 + 136 * Math.cos(angle)
                    const cy = 108 - 104 * Math.sin(angle)
                    return (
                      <g>
                        <circle cx={cx} cy={cy} r="9" fill="#fbbf24" opacity="0.28" />
                        <circle cx={cx} cy={cy} r="5.5" fill="#fbbf24" stroke="#062218" strokeWidth="2" />
                      </g>
                    )
                  })()}
                  <text x="160" y="64" textAnchor="middle" fill="#a7f3d0" fontSize="11">
                    এখন চলছে
                  </text>
                  <text x="160" y="90" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="bold">
                    {waqtState.currentLabel}
                  </text>
                </svg>

                <div className="flex items-center justify-between text-xs text-emerald-200 px-2">
                  <span className="inline-flex items-center gap-1">
                    <Sun className="size-3.5 text-amber-300" />
                    সূর্যোদয় {formatHourToBn12(todayPrayer.sunrise)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Moon className="size-3.5 text-emerald-300" />
                    সূর্যাস্ত {formatHourToBn12(todayPrayer.maghrib)}
                  </span>
                </div>
              </div>

              <div className="mt-3 border-t border-emerald-500/20 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl sm:text-2xl font-bold text-white">{waqtState.currentLabel}</span>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                      ● চলমান
                    </span>
                  </div>
                  <div className="text-sm font-bold text-emerald-200">
                    {formatHourToBn12(waqtState.startHour)} – {formatHourToBn12(waqtState.endHour)}
                  </div>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-emerald-950">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all"
                    style={{ width: `${Math.round(waqtState.progressPct)}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowDetailedTimes((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-900/50 px-3 py-1 font-bold text-emerald-100 hover:bg-emerald-800/60 transition cursor-pointer"
                  >
                    <span>বিস্তারিত সময়সূচি</span>
                    <ChevronDown className={`size-3.5 transition-transform ${showDetailedTimes ? 'rotate-180' : ''}`} />
                  </button>
                  <span className="text-amber-300 font-bold">
                    পরবর্তী ({waqtState.nextLabel}) {formatDurationBn(waqtState.remainingHours)} বাকি
                  </span>
                </div>

                {showDetailedTimes && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-3 text-xs">
                    <div>
                      <p className="text-emerald-300/80">ইশরাক / চাশত</p>
                      <p className="font-bold text-white">
                        {formatHourToBn12(todayPrayer.ishraq)} – {formatHourToBn12(todayPrayer.dhuhr - 0.1)}
                      </p>
                    </div>
                    <div>
                      <p className="text-emerald-300/80">সাহরির শেষ সময়</p>
                      <p className="font-bold text-amber-300">{formatHourToBn12(todayPrayer.sehriEnd)}</p>
                    </div>
                    <div>
                      <p className="text-emerald-300/80">ইফতারের সময়</p>
                      <p className="font-bold text-amber-300">{formatHourToBn12(todayPrayer.iftar)}</p>
                    </div>
                    <div>
                      <p className="text-emerald-300/80">কিবলা ও দূরত্ব</p>
                      <p className="font-bold text-white">
                        {toBnDigits(qiblaInfo.bearing)}° ({toBnDigits(qiblaInfo.distanceKm)} কিমি)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { key: 'fajr', label: 'ফজর', time: todayPrayer.fajr, next: todayPrayer.sunrise },
                  { key: 'sunrise', label: 'সূর্যোদয়', time: todayPrayer.sunrise, next: todayPrayer.dhuhr },
                  { key: 'dhuhr', label: 'যোহর', time: todayPrayer.dhuhr, next: todayPrayer.asr },
                  { key: 'asr', label: 'আসর', time: todayPrayer.asr, next: todayPrayer.maghrib },
                  { key: 'maghrib', label: 'মাগরিব', time: todayPrayer.maghrib, next: todayPrayer.isha },
                  { key: 'isha', label: 'এশা', time: todayPrayer.isha, next: todayPrayer.fajr },
                ].map((item) => {
                  const isActive = waqtState.currentKey === item.key
                  return (
                    <div
                      key={item.key}
                      className={`rounded-xl border p-2.5 sm:p-3 text-center transition ${
                        isActive
                          ? 'border-amber-400/70 bg-gradient-to-b from-emerald-800/80 to-emerald-950/90 shadow-md'
                          : 'border-emerald-500/20 bg-emerald-950/55'
                      }`}
                    >
                      <p className="text-xs font-bold text-emerald-200">{item.label}</p>
                      <p className="mt-0.5 text-base sm:text-lg font-black text-white">
                        {formatHourToBn12(item.time)}
                      </p>
                      {isActive ? (
                        <span className="mt-1 inline-block rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          চলমান
                        </span>
                      ) : (
                        <span className="mt-1 block text-[10px] text-emerald-300/70">
                          শেষ {formatHourToBn12(item.next)}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-2.5 text-center">
                <div>
                  <p className="text-[10px] text-emerald-300">সাহরি শেষ</p>
                  <p className="text-xs sm:text-sm font-bold text-white">{formatHourToBn12(todayPrayer.sehriEnd)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-300">ইফতার</p>
                  <p className="text-xs sm:text-sm font-bold text-amber-300">{formatHourToBn12(todayPrayer.iftar)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-300">তাহাজ্জুদ</p>
                  <p className="text-xs sm:text-sm font-bold text-white">{formatHourToBn12(todayPrayer.tahajjud)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-300">ইশরাক</p>
                  <p className="text-xs sm:text-sm font-bold text-white">{formatHourToBn12(todayPrayer.ishraq)}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-white inline-flex items-center gap-2">
                  <Calendar className="size-4 text-emerald-300" />
                  আজকের নামাজ
                </span>
                <button
                  type="button"
                  onClick={() => changeTab('tracker')}
                  className="text-xs font-bold text-amber-300 hover:underline cursor-pointer"
                >
                  {toBnDigits(todayCompletedCount)}/৫ আদায় →
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {(
                  [
                    { key: 'fajr', label: 'ফজর' },
                    { key: 'dhuhr', label: 'যোহর' },
                    { key: 'asr', label: 'আসর' },
                    { key: 'maghrib', label: 'মাগরিব' },
                    { key: 'isha', label: 'এশা' },
                  ] as Array<{ key: keyof PrayerLogDay; label: string }>
                ).map((w) => {
                  const done = Boolean(todayLog[w.key])
                  return (
                    <button
                      key={w.key}
                      type="button"
                      onClick={() => togglePrayerLog(w.key)}
                      className={`flex flex-col items-center justify-center rounded-xl border py-2.5 transition cursor-pointer ${
                        done
                          ? 'border-emerald-400 bg-emerald-500 text-[#041d14] font-bold'
                          : 'border-emerald-500/25 bg-emerald-950/60 text-emerald-200'
                      }`}
                    >
                      <span className="flex size-6 items-center justify-center rounded-full border border-current mb-1">
                        {done ? <Check className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current opacity-50" />}
                      </span>
                      <span className="text-xs font-bold">{w.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <GraduationCap className="size-4 text-amber-300" />
                  আসন্ন MBSTU ছুটি ও দিবস
                </h2>
                <button
                  type="button"
                  onClick={() => changeTab('mbstu')}
                  className="text-xs font-bold text-emerald-300 hover:text-amber-300 cursor-pointer"
                >
                  পূর্ণ ক্যালেন্ডার →
                </button>
              </div>
              <div className="space-y-2">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-950/50 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white truncate">{ev.title_bn}</p>
                      <p className="text-[11px] text-emerald-300/80">
                        {ev.start_date === ev.end_date
                          ? toBnDigits(ev.start_date)
                          : `${toBnDigits(ev.start_date)} থেকে ${toBnDigits(ev.end_date)}`}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        EVENT_TYPE_META[ev.event_type].badgeCls
                      }`}
                    >
                      {EVENT_TYPE_META[ev.event_type].labelBn}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4">
              <h2 className="text-sm font-bold text-emerald-200 mb-3">সকল ফিচার</h2>
              <div className="grid grid-cols-4 gap-2.5">
                {ALL_CORE_TABS.filter((t) => t.id !== 'home').map((t) => {
                  const Icon = t.icon
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => changeTab(t.id)}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-2.5 text-center hover:border-amber-400/50 hover:bg-emerald-900/50 transition cursor-pointer"
                    >
                      <Icon className="size-5 text-emerald-300" />
                      <span className="text-[11px] font-bold text-emerald-100 leading-tight">{t.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-2">
                  <BookOpen className="size-3.5" />
                  আজকের আয়াত
                </span>
                <p className="text-right text-xl font-bold text-white leading-loose" dir="rtl">
                  {dailyAyah.arabic}
                </p>
                <p className="mt-2 text-xs sm:text-sm text-emerald-100">{dailyAyah.bn}</p>
                <p className="mt-1 text-[11px] text-emerald-300/80">— {dailyAyah.ref}</p>
              </div>

              <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-2">
                  <Sparkles className="size-3.5" />
                  আজকের হাদিস
                </span>
                <p className="text-right text-lg font-bold text-white leading-loose" dir="rtl">
                  {dailyHadith.arabic}
                </p>
                <p className="mt-2 text-xs sm:text-sm text-emerald-100">{dailyHadith.bn}</p>
                <p className="mt-1 text-[11px] text-emerald-300/80">— {dailyHadith.ref}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'mbstu' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-[#0d3b2b] to-[#08281d] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={config.calendarLogoUrl || '/logo.png'}
                    alt="MBSTU Reporters' Unity"
                    className="size-12 rounded-xl bg-white p-1 object-contain"
                  />
                  <div>
                    <h1 className="text-base sm:text-lg font-black text-white">{config.calendarSubtitleBn}</h1>
                    <p className="text-xs text-emerald-200">
                      ইংরেজি {toBnDigits(viewYear)} • বাংলা {toBnDigits(viewYear - 594)}–{toBnDigits(viewYear - 593)} • অটোমেটিক ডিজিটাল ক্যালেন্ডার
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewYear((y) => y - 1)}
                    className="rounded-lg border border-emerald-400/30 bg-emerald-950/60 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                  >
                    {toBnDigits(viewYear - 1)}
                  </button>
                  <span className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-black text-[#052016]">
                    {toBnDigits(viewYear)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewYear((y) => y + 1)}
                    className="rounded-lg border border-emerald-400/30 bg-emerald-950/60 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                  >
                    {toBnDigits(viewYear + 1)}
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={() => {
                    if (viewMonth === 0) {
                      setViewMonth(11)
                      setViewYear((y) => y - 1)
                    } else setViewMonth((m) => m - 1)
                  }}
                  className="flex size-9 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-950/60 text-white cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <div className="text-center">
                  <h2 className="text-base sm:text-lg font-black text-white">
                    {BN_MONTHS_GREGORIAN[viewMonth]} {toBnDigits(viewYear)}
                  </h2>
                  <p className="text-[11px] text-emerald-300">প্রতিটি দিনে বাংলা ও হিজরি তারিখ সংযুক্ত</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (viewMonth === 11) {
                      setViewMonth(0)
                      setViewYear((y) => y + 1)
                    } else setViewMonth((m) => m + 1)
                  }}
                  className="flex size-9 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-950/60 text-white cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-emerald-300 mb-1.5">
                {BN_WEEKDAYS_SHORT.map((w, idx) => (
                  <div key={w} className={`py-1 ${idx >= 5 ? 'text-rose-300' : ''}`}>
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {calendarGridDays.map((cell) => {
                  if (!cell.date) return <div key={cell.iso} className="h-14 sm:h-16 rounded-xl bg-emerald-950/20" />
                  const isToday = cell.iso === todayIso
                  const isSelected = cell.iso === selectedIsoDate
                  const hasHoliday = cell.events.some(
                    (e) =>
                      e.event_type === 'university_holiday' ||
                      e.event_type === 'national_day' ||
                      e.event_type === 'islamic_day'
                  )
                  const hasClassHoliday = cell.events.some((e) => e.event_type === 'class_holiday')
                  const hasSpecial = cell.events.some(
                    (e) => e.event_type === 'university_special' || e.event_type === 'academic_event'
                  )

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedIsoDate(cell.iso)}
                      className={`relative flex h-14 sm:h-16 flex-col items-center justify-between rounded-xl border p-1 sm:p-1.5 transition cursor-pointer ${
                        isToday
                          ? 'border-amber-400 bg-emerald-700/80 ring-1 ring-amber-300'
                          : isSelected
                            ? 'border-cyan-400 bg-emerald-800/70'
                            : hasHoliday
                              ? 'border-rose-400/40 bg-rose-950/35'
                              : hasClassHoliday
                                ? 'border-emerald-400/45 bg-emerald-900/50'
                                : 'border-emerald-500/20 bg-emerald-950/50 hover:border-emerald-400/50'
                      }`}
                    >
                      <span
                        className={`text-xs sm:text-sm font-black ${
                          cell.isWeekend || hasHoliday
                            ? 'text-rose-300'
                            : hasClassHoliday
                              ? 'text-emerald-300'
                              : 'text-white'
                        }`}
                      >
                        {toBnDigits(cell.date.getDate())}
                      </span>
                      <span className="text-[9px] text-emerald-200/80 leading-none">
                        বা {toBnDigits(cell.bengaliDay || '')} • হি {toBnDigits(cell.hijriDay || '')}
                      </span>
                      {(hasHoliday || hasClassHoliday || hasSpecial) && (
                        <div className="flex gap-0.5">
                          {hasHoliday && <span className="size-1.5 rounded-full bg-rose-400" />}
                          {hasClassHoliday && <span className="size-1.5 rounded-full bg-emerald-400" />}
                          {hasSpecial && <span className="size-1.5 rounded-full bg-cyan-400" />}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-emerald-200/90 border-t border-emerald-500/20 pt-2.5">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-rose-400" /> ক্লাস ও অফিস ছুটি / শুক্র-শনি
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-emerald-400" /> শুধু ক্লাস ছুটি
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-cyan-400" /> বিশেষ দিবস ও অনুষ্ঠান
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-cyan-400/30 bg-[#082c26] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-cyan-300 font-bold">নির্বাচিত তারিখের বিবরণ</p>
                  <h3 className="text-base font-black text-white">
                    {BN_WEEKDAYS_FULL[selectedDayDetails.date.getDay()]}, {toBnDigits(selectedDayDetails.date.getDate())}{' '}
                    {BN_MONTHS_GREGORIAN[selectedDayDetails.date.getMonth()]} {toBnDigits(selectedDayDetails.date.getFullYear())}
                  </h3>
                  <p className="text-xs text-emerald-200">
                    {selectedDayDetails.bn.formatted} বঙ্গাব্দ • {selectedDayDetails.hj.formatted}
                  </p>
                </div>
                <div className="text-right text-xs text-emerald-200">
                  <p>ফজর: {formatHourToBn12(selectedDayDetails.prayer.fajr)} • যোহর: {formatHourToBn12(selectedDayDetails.prayer.dhuhr)}</p>
                  <p>আসর: {formatHourToBn12(selectedDayDetails.prayer.asr)} • মাগরিব: {formatHourToBn12(selectedDayDetails.prayer.maghrib)}</p>
                </div>
              </div>

              {selectedDayDetails.events.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {selectedDayDetails.events.map((ev) => (
                    <div key={ev.id} className="rounded-xl border border-emerald-400/30 bg-emerald-950/60 p-3 text-xs">
                      <p className="font-bold text-amber-300 text-sm">{ev.title_bn}</p>
                      {ev.note_bn && <p className="mt-0.5 text-emerald-100">{ev.note_bn}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-emerald-200/80">এই তারিখে কোনো বিশেষ ছুটি বা অনুষ্ঠান নেই।</p>
              )}
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {toBnDigits(viewYear)} সালের ছুটির ও কর্মসূচির তালিকা
                </h2>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 size-4 text-emerald-300" />
                  <input
                    type="text"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="দিবস বা ছুটি খুঁজুন..."
                    className="w-full rounded-xl border border-emerald-500/30 bg-emerald-950/70 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pb-1">
                {[
                  { key: 'all', label: 'সবগুলো' },
                  { key: 'university_holiday', label: 'ক্লাস ও অফিস ছুটি' },
                  { key: 'class_holiday', label: 'ক্লাস ছুটি' },
                  { key: 'university_special', label: 'বিশ্ববিদ্যালয় দিবস' },
                  { key: 'national_day', label: 'জাতীয় দিবস' },
                  { key: 'islamic_day', label: 'ধর্মীয় দিবস' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setEventFilter(f.key as 'all' | CalendarEventType)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
                      eventFilter === f.key
                        ? 'border-amber-400 bg-amber-400 text-[#052016]'
                        : 'border-emerald-500/25 bg-emerald-950/60 text-emerald-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {filteredYearEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/55 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-white">{ev.title_bn}</span>
                        {ev.is_moon_dependent && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                            চাঁদ দেখার ওপর নির্ভরশীল
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-emerald-300">
                        {ev.start_date === ev.end_date
                          ? toBnDigits(ev.start_date)
                          : `${toBnDigits(ev.start_date)} থেকে ${toBnDigits(ev.end_date)}`}
                        {ev.class_days ? ` • ক্লাস ছুটি: ${toBnDigits(ev.class_days)} দিন` : ''}
                        {ev.office_days ? ` • অফিস ছুটি: ${toBnDigits(ev.office_days)} দিন` : ''}
                      </p>
                      {ev.note_bn && <p className="mt-0.5 text-[11px] text-emerald-200/80">{ev.note_bn}</p>}
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        EVENT_TYPE_META[ev.event_type].badgeCls
                      }`}
                    >
                      {EVENT_TYPE_META[ev.event_type].labelBn}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'namaz' && (
          <NamazTimetableView
            lat={activeCoords.lat}
            lng={activeCoords.lng}
            locationLabel={activeCoords.label}
            todayIso={todayIso}
            asrMethod={asrMethod}
            sehriBufferMin={config.sehriBufferMin}
            onChangeAsr={(m) => {
              setAsrMethod(m)
              try { localStorage.setItem(STORAGE_ASR, m) } catch {}
            }}
            onOpenLocation={() => setLocationModalOpen(true)}
          />
        )}

        {activeTab === 'ramadan' && (
          <RamadanView
            now={currentNow}
            lat={activeCoords.lat}
            lng={activeCoords.lng}
            locationLabel={activeCoords.label}
            todayIso={todayIso}
            hijriOffset={config.hijriOffset}
            asrMethod={asrMethod}
            sehriBufferMin={config.sehriBufferMin}
            todaySehri={formatHourToBn12(todayPrayer.sehriEnd)}
            todayIftar={formatHourToBn12(todayPrayer.iftar)}
          />
        )}

        {activeTab === 'hijri' && (
          <HijriView now={currentNow} todayIso={todayIso} hijriOffset={config.hijriOffset} />
        )}

        {activeTab === 'days' && (
          <DaysView viewYear={viewYear} onChangeYear={setViewYear} events={currentViewYearEvents} />
        )}

        {activeTab === 'qibla' && (
          <QiblaView
            bearing={qiblaInfo.bearing}
            distanceKm={qiblaInfo.distanceKm}
            locationLabel={activeCoords.label}
          />
        )}

        {activeTab === 'tasbih' && (
          <TasbihView
            tasbihType={tasbihType}
            tasbihTarget={tasbihTarget}
            tasbihCounts={tasbihCounts}
            tasbihRounds={tasbihRounds}
            tasbihTotal={tasbihTotal}
            onSelectType={setTasbihType}
            onTap={handleTasbihTap}
            onReset={resetTasbih}
            onChangeTarget={(t) => {
              setTasbihTarget(t)
              persistTasbih(tasbihCounts, tasbihRounds, tasbihTotal, t)
            }}
          />
        )}

        {activeTab === 'tracker' && (
          <TrackerQazaView
            todayLog={todayLog}
            todayCompletedCount={todayCompletedCount}
            last7Days={last7Days}
            qazaCounts={qazaCounts}
            onTogglePrayer={togglePrayerLog}
            onUpdateQaza={updateQaza}
          />
        )}
      </div>

      {/* স্লাইড ড্রয়ার মেনু (বামে সোয়াইপ করে বন্ধ করার সুবিধাসহ) */}
      {mounted &&
        drawerOpen &&
        createPortal(
          <div
            className="hero-daylight-dark-surface fixed inset-0 z-[130] flex h-[100dvh] overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label="ডিজিটাল ক্যালেন্ডার মেনু"
          >
            <div
              className="fixed inset-0 bg-black/65 backdrop-blur-sm touch-none"
              onClick={() => setDrawerOpen(false)}
            />
            <aside
              onTouchStart={handleDrawerTouchStart}
              onTouchMove={handleDrawerTouchMove}
              onTouchEnd={handleDrawerTouchEnd}
              onTouchCancel={handleDrawerTouchEnd}
              style={
                drawerDragX < 0
                  ? { transform: `translateX(${drawerDragX}px)`, transition: 'none' }
                  : undefined
              }
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-emerald-500/25 bg-[#062218] text-white shadow-2xl touch-pan-y overscroll-contain"
            >
              <div className="border-b border-emerald-500/20 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={config.calendarLogoUrl || '/logo.png'}
                      alt="MBSTU"
                      className="size-10 shrink-0 rounded-xl bg-white p-0.5 object-contain"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-black leading-tight truncate">{config.calendarTitleBn}</p>
                      <p className="text-[11px] text-emerald-300 truncate">{todayHijri.formatted}</p>
                      <p className="text-[10px] text-amber-300 flex items-center gap-1 truncate">
                        <MapPin className="size-2.5 shrink-0" /> {activeCoords.label}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="rounded-lg p-1.5 hover:bg-emerald-900 cursor-pointer shrink-0"
                    aria-label="মেনু বন্ধ করুন"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-1 overscroll-y-contain">
                {ALL_CORE_TABS.map((t) => {
                  const Icon = t.icon
                  const active = activeTab === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => changeTab(t.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-emerald-700/70 text-amber-300'
                          : 'text-emerald-100 hover:bg-emerald-900/50'
                      }`}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  )
                })}

                <Link
                  href="/"
                  className="mt-2 flex w-full items-center gap-3 rounded-xl border border-emerald-500/20 px-3 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-900/50"
                >
                  <ArrowLeft className="size-4 shrink-0" />
                  <span>মূল ওয়েবসাইটে ফিরে যান</span>
                </Link>
              </div>
            </aside>
          </div>,
          document.body
        )}

      {/* অবস্থান নির্বাচন মডাল */}
      {mounted &&
        locationModalOpen &&
        createPortal(
          <div
            className="hero-daylight-dark-surface fixed inset-0 z-[140] flex h-[100dvh] items-center justify-center p-3 sm:p-4 overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label="অবস্থান নির্বাচন"
          >
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm touch-none"
              onClick={() => setLocationModalOpen(false)}
            />
            <div className="relative z-10 flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#07261c] p-4 text-white shadow-2xl">
              <div className="flex shrink-0 items-center justify-between border-b border-emerald-500/20 pb-3">
                <h3 className="text-base font-bold text-white">অবস্থান নির্বাচন (৬৪ জেলা)</h3>
                <button
                  type="button"
                  onClick={() => setLocationModalOpen(false)}
                  className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-900 cursor-pointer"
                  aria-label="বন্ধ করুন"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mt-3 shrink-0 space-y-2.5">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 size-4 text-emerald-300" />
                  <input
                    type="text"
                    value={districtSearch}
                    onChange={(e) => setDistrictSearch(e.target.value)}
                    placeholder="জেলা বা বিভাগ খুঁজুন..."
                    className="w-full rounded-xl border border-emerald-500/35 bg-emerald-950/90 pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-emerald-300/60 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={detectGpsLocation}
                  disabled={gpsLoading}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-400/40 bg-emerald-800/45 px-3 py-2.5 text-left text-xs font-bold text-amber-300 hover:bg-emerald-800/65 cursor-pointer"
                >
                  <Navigation className="size-4 shrink-0" />
                  <span>
                    {gpsLoading ? 'GPS অবস্থান খোঁজা হচ্ছে...' : 'GPS দিয়ে বর্তমান অবস্থান নির্ণয় করুন'}
                  </span>
                </button>
              </div>

              <div className="mt-3 min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-1 overscroll-y-contain">
                {filteredDistricts.map((d) => {
                  const selected = !gpsCoords && d.id === selectedDistrictId
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => selectDistrict(d)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                        selected
                          ? 'border-amber-400 bg-emerald-800/75'
                          : 'border-emerald-500/20 bg-emerald-950/55 hover:border-emerald-400/50'
                      }`}
                    >
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-white">{d.nameBn}</p>
                        <p className="text-[10px] text-emerald-300">{d.divisionBn}</p>
                      </div>
                      {selected && <Check className="size-4 text-amber-300" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
