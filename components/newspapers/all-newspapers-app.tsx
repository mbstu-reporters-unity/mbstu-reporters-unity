'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import {
  ArrowLeft,
  ExternalLink,
  Heart,
  Menu,
  Moon,
  Newspaper,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react'
import {
  DEFAULT_ALL_NEWSPAPERS,
  DEFAULT_NEWSPAPER_UI_SETTINGS,
  fetchNewspaperSettingsFromSupabase,
  fetchNewspapersFromSupabase,
  type NewspaperItem,
  type NewspaperUiSettings,
} from '@/lib/newspapers-data'

type TabKey = 'bengali' | 'english' | 'local' | 'other'

const TABS: Array<{ key: TabKey; labelEn: string }> = [
  { key: 'bengali', labelEn: 'BENGALI' },
  { key: 'english', labelEn: 'ENGLISH' },
  { key: 'local', labelEn: 'LOCAL' },
  { key: 'other', labelEn: 'OTHER' },
]

const STORAGE_BOOKMARKS = 'mbstu_newspaper_bookmarks_v1'
const STORAGE_DARK = 'mbstu_newspaper_dark_v1'
const STORAGE_CACHE = 'mbstu_all_newspapers_cache_v1'
const CACHE_TTL_MS = 5 * 60 * 1000

let memNewspapersCache: {
  ts: number
  items: NewspaperItem[]
  settings: NewspaperUiSettings
} | null = null

export function AllNewspapersApp() {
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState<TabKey>('bengali')
  const [dbItems, setDbItems] = useState<NewspaperItem[]>(() => memNewspapersCache?.items || [])
  const [uiSettings, setUiSettings] = useState<NewspaperUiSettings>(
    () => memNewspapersCache?.settings || DEFAULT_NEWSPAPER_UI_SETTINGS
  )
  const [dataLoaded, setDataLoaded] = useState(() => Boolean(memNewspapersCache))

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerDragX, setDrawerDragX] = useState(0)
  const [stickyTop, setStickyTop] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([])
  const [darkMode, setDarkMode] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const drawerTouchRef = useRef<{
    startX: number
    startY: number
    startTime: number
    lastDx: number
    lock: 'none' | 'horizontal' | 'vertical'
  } | null>(null)

  const loadData = useCallback(async () => {
    try {
      const [items, settings] = await Promise.all([
        fetchNewspapersFromSupabase('all'),
        fetchNewspaperSettingsFromSupabase(),
      ])
      setDbItems(items)
      setUiSettings(settings)
      setDataLoaded(true)
      const payload = { ts: Date.now(), items, settings }
      memNewspapersCache = payload
      try {
        localStorage.setItem(STORAGE_CACHE, JSON.stringify(payload))
      } catch {}
    } catch {
      setDataLoaded(true)
    }
  }, [])

  useEffect(() => {
    setMounted(true)
    let isFresh = false

    try {
      const savedBm = localStorage.getItem(STORAGE_BOOKMARKS)
      if (savedBm) setBookmarkedIds(JSON.parse(savedBm))
      const savedDark = localStorage.getItem(STORAGE_DARK)
      if (savedDark === 'true') setDarkMode(true)

      if (memNewspapersCache) {
        if (Date.now() - memNewspapersCache.ts < CACHE_TTL_MS) {
          isFresh = true
        }
      } else {
        const rawCache = localStorage.getItem(STORAGE_CACHE)
        if (rawCache) {
          const parsed = JSON.parse(rawCache) as {
            ts: number
            items: NewspaperItem[]
            settings: NewspaperUiSettings
          }
          if (parsed?.ts && Array.isArray(parsed.items)) {
            memNewspapersCache = parsed
            setDbItems(parsed.items)
            if (parsed.settings) setUiSettings(parsed.settings)
            setDataLoaded(true)
            if (Date.now() - parsed.ts < CACHE_TTL_MS) {
              isFresh = true
            }
          }
        }
      }
    } catch {}

    if (!isFresh) {
      void loadData()
    }

    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [loadData])

  // মূল সাইটের স্টিকি ক্যাটাগরি বারের নিচে পত্রিকার ট্যাব বার সঠিকভাবে স্টিকি রাখা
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

  // Escape কী চেপে ড্রয়ার বন্ধ করা
  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast(message)
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 3000)
  }, [])

  const mergedNewspapers = useMemo(() => {
    const map = new Map<string, NewspaperItem>()
    DEFAULT_ALL_NEWSPAPERS.forEach((item) => {
      map.set(`${item.tab_group}:${item.name_bn.trim().toLowerCase()}`, item)
    })
    dbItems.forEach((item) => {
      map.set(`${item.tab_group}:${item.name_bn.trim().toLowerCase()}`, item)
    })
    return Array.from(map.values()).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
  }, [dbItems])

  const visibleList = useMemo(() => {
    return mergedNewspapers.filter((item) => {
      if (bookmarksOnly) {
        const key = `${item.tab_group}:${item.name_bn}`
        if (!bookmarkedIds.includes(key)) return false
      } else if (!query.trim()) {
        if (item.tab_group !== activeTab) return false
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase()
        return (
          item.name_bn.toLowerCase().includes(q) ||
          (item.name_en || '').toLowerCase().includes(q) ||
          (item.sub_group || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [mergedNewspapers, activeTab, bookmarksOnly, bookmarkedIds, query])

  const groupedSections = useMemo(() => {
    const groups: Array<{ title: string; items: NewspaperItem[] }> = []
    const indexMap = new Map<string, number>()

    for (const item of visibleList) {
      const title = item.sub_group?.trim() || ''
      if (indexMap.has(title)) {
        groups[indexMap.get(title)!].items.push(item)
      } else {
        indexMap.set(title, groups.length)
        groups.push({ title, items: [item] })
      }
    }
    return groups
  }, [visibleList])

  const toggleBookmark = (e: React.MouseEvent, item: NewspaperItem) => {
    e.stopPropagation()
    const key = `${item.tab_group}:${item.name_bn}`
    const next = bookmarkedIds.includes(key)
      ? bookmarkedIds.filter((x) => x !== key)
      : [...bookmarkedIds, key]
    setBookmarkedIds(next)
    try {
      localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify(next))
    } catch {}
  }

  const toggleDarkMode = () => {
    const next = !darkMode
    setDarkMode(next)
    try {
      localStorage.setItem(STORAGE_DARK, String(next))
    } catch {}
  }

  const switchTab = (tab: TabKey) => {
    setBookmarksOnly(false)
    setActiveTab(tab)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleCardClick = (item: NewspaperItem) => {
    const raw = (item.website_url || '').trim()
    if (!raw) {
      if (!dataLoaded) {
        showToast('পত্রিকার তথ্য লোড হচ্ছে, অনুগ্রহ করে মুহূর্ত অপেক্ষা করুন...')
        return
      }
      showToast(`"${item.name_bn}"-এর লিংক এখনো যুক্ত করা হয়নি।`)
      return
    }
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    window.open(url, '_blank', 'noopener,noreferrer')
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

  const headerBg = uiSettings.all_header_bg || '#0b6e7d'
  const pageBg = darkMode ? uiSettings.all_dark_bg || '#071a20' : uiSettings.all_page_bg || '#eef6f7'

  return (
    <div
      className={`min-h-[calc(100vh-110px)] pb-20 sm:pb-12 transition-colors ${
        darkMode ? 'hero-daylight-dark-surface text-slate-100' : 'text-slate-900'
      }`}
      style={{ backgroundColor: pageBg }}
    >
      {/* উপরের টাইটেল ও সার্চ অংশ (স্ক্রল করলে স্বাভাবিকভাবে উপরে সরে যাবে) */}
      <div
        className="hero-daylight-dark-surface border-b border-white/15 text-white"
        style={{ backgroundColor: headerBg }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
              aria-label="মেনু খুলুন"
            >
              <Menu className="size-4.5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="MBSTU"
                className="size-8 shrink-0 rounded-lg bg-white p-0.5 object-contain"
              />
              <h1 className="truncate text-sm sm:text-base font-bold text-white">
                {bookmarksOnly ? 'বুকমার্ক করা পত্রিকা' : uiSettings.all_title_bn}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="flex size-8.5 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="অনুসন্ধান"
            >
              <Search className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setBookmarksOnly((v) => !v)
                if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className={`relative flex size-8.5 items-center justify-center rounded-lg transition cursor-pointer ${
                bookmarksOnly ? 'bg-rose-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
              aria-label="বুকমার্ক"
            >
              <Heart className={`size-4 ${bookmarksOnly ? 'fill-current' : ''}`} />
              {bookmarkedIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-slate-950">
                  {bookmarkedIds.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="flex size-8.5 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="ডার্ক মোড"
            >
              {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="mx-auto max-w-4xl px-3 pb-2.5 sm:px-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="পত্রিকার নাম লিখুন (যেমন: প্রথম আলো, CNN, Tangail)..."
                className="w-full rounded-xl bg-white px-9 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-2 text-slate-500 cursor-pointer"
                  aria-label="খোঁজা মুছুন"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* শুধু এই সরু ৪-ট্যাব বারটি মূল সাইটের ক্যাটাগরি বারের নিচে স্টিকি থাকবে */}
      <div
        className="hero-daylight-dark-surface sticky z-30 text-white shadow-md transition-[top] duration-150"
        style={{ backgroundColor: headerBg, top: `${stickyTop}px` }}
      >
        <div className="mx-auto grid max-w-4xl grid-cols-4 text-center text-xs sm:text-sm font-bold">
          {TABS.map((t) => {
            const active = !bookmarksOnly && activeTab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTab(t.key)}
                className={`relative py-2.5 transition cursor-pointer ${
                  active ? 'text-white' : 'text-white/75 hover:text-white'
                }`}
              >
                <span className="tracking-wide">{t.labelEn}</span>
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-amber-300" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {toast && (
        <div className="mx-auto mt-3 max-w-4xl px-3 sm:px-4">
          <div className="rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 shadow">
            {toast}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-4xl px-3 py-4 sm:px-4 space-y-5">
        {groupedSections.length === 0 ? (
          <div className="rounded-2xl border border-slate-300/40 bg-white/80 dark:bg-slate-900/70 p-8 text-center text-sm font-bold">
            {bookmarksOnly
              ? 'এখনো কোনো পত্রিকা বুকমার্ক করা হয়নি। কার্ডের হার্ট (♡) আইকনে চাপ দিয়ে সেভ করুন।'
              : 'খুঁজে পাওয়া যায়নি। অন্য নাম দিয়ে চেষ্টা করুন।'}
          </div>
        ) : (
          groupedSections.map((group) => (
            <section key={group.title || 'main'} className="space-y-2.5">
              {group.title && (
                <div
                  className="hero-daylight-dark-surface rounded-lg py-1.5 px-3 text-center text-xs sm:text-sm font-extrabold tracking-wider text-white shadow-sm"
                  style={{ backgroundColor: headerBg }}
                >
                  {group.title}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3">
                {group.items.map((item) => {
                  const bmKey = `${item.tab_group}:${item.name_bn}`
                  const isBm = bookmarkedIds.includes(bmKey)
                  const hasUrl = Boolean(item.website_url?.trim())

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleCardClick(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleCardClick(item)
                      }}
                      className={`group relative flex h-20 sm:h-24 flex-col items-center justify-center rounded-xl border p-2.5 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${
                        darkMode
                          ? 'border-white/10 bg-slate-900/90 hover:border-teal-400/50'
                          : 'border-slate-200/90 bg-white hover:border-teal-500/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => toggleBookmark(e, item)}
                        className={`absolute right-1.5 top-1.5 rounded-full p-1 transition cursor-pointer ${
                          isBm
                            ? 'text-rose-500'
                            : 'text-slate-300 opacity-70 hover:text-rose-400 hover:opacity-100'
                        }`}
                        aria-label="বুকমার্ক"
                      >
                        <Heart className={`size-3.5 ${isBm ? 'fill-current' : ''}`} />
                      </button>

                      {item.logo_url ? (
                        <div className="flex h-12 w-full items-center justify-center px-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.logo_url}
                            alt={item.name_bn}
                            className="max-h-11 max-w-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center px-1">
                          <span
                            className="text-sm sm:text-base font-black leading-tight line-clamp-2"
                            style={{ color: darkMode ? '#5eead4' : item.brand_color || '#0b6e7d' }}
                          >
                            {item.name_en && activeTab === 'english' ? item.name_en : item.name_bn}
                          </span>
                          {item.name_en && activeTab !== 'english' && (
                            <span className="mt-0.5 text-[10px] font-semibold opacity-60 truncate max-w-full">
                              {item.name_en}
                            </span>
                          )}
                        </div>
                      )}

                      {hasUrl && (
                        <ExternalLink className="absolute bottom-1.5 right-1.5 size-2.5 opacity-35 group-hover:opacity-80" />
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {mounted &&
        drawerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] flex h-[100dvh] overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label="পত্রিকা মেনু"
          >
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm touch-none"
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
              className={`relative z-10 flex h-full w-72 max-w-[85vw] flex-col shadow-2xl touch-pan-y overscroll-contain ${
                darkMode ? 'hero-daylight-dark-surface bg-slate-900 text-white' : 'bg-white text-slate-900'
              }`}
            >
              <div
                className="hero-daylight-dark-surface flex flex-col items-center justify-center px-4 py-6 text-center text-white relative"
                style={{ backgroundColor: headerBg }}
              >
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="absolute right-3 top-3 rounded-lg bg-white/15 p-1.5 text-white cursor-pointer"
                  aria-label="মেনু বন্ধ করুন"
                >
                  <X className="size-4" />
                </button>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="MBSTU"
                  className="size-16 rounded-full bg-white p-1.5 object-contain shadow-md mb-2"
                />
                <p className="text-base font-black">{uiSettings.all_title_bn}</p>
                <p className="text-[11px] opacity-85">MBSTU Reporters&apos; Unity</p>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1 text-xs sm:text-sm font-bold overscroll-y-contain">
                <button
                  type="button"
                  onClick={() => {
                    setBookmarksOnly(true)
                    setDrawerOpen(false)
                    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-teal-500/10 cursor-pointer"
                >
                  <Heart className="size-4 text-rose-500" />
                  <span>বুকমার্ক করা পত্রিকা ({bookmarkedIds.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBookmarksOnly(false)
                    setDrawerOpen(false)
                    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-teal-500/10 cursor-pointer"
                >
                  <Newspaper className="size-4 text-teal-600" />
                  <span>সকল পত্রিকা দেখুন</span>
                </button>

                <div className="my-2 border-t border-slate-200 dark:border-white/10" />

                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 hover:bg-teal-500/10 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-3">
                    {darkMode ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
                    <span>ডার্ক মোড</span>
                  </span>
                  <span className="text-[11px] opacity-70">{darkMode ? 'চালু' : 'বন্ধ'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBookmarkedIds([])
                    try { localStorage.removeItem(STORAGE_BOOKMARKS) } catch {}
                    setDrawerOpen(false)
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-teal-500/10 cursor-pointer"
                >
                  <RotateCcw className="size-4" />
                  <span>বুকমার্ক রিসেট করুন</span>
                </button>

                <div className="my-2 border-t border-slate-200 dark:border-white/10" />

                <Link
                  href="/"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-teal-500/10"
                >
                  <ArrowLeft className="size-4" />
                  <span>মূল ওয়েবসাইটে ফিরে যান</span>
                </Link>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </div>
  )
}
