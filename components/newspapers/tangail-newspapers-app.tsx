'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import {
  ArrowLeft,
  ExternalLink,
  Heart,
  Mail,
  MapPin,
  Menu,
  Moon,
  Newspaper,
  Phone,
  RotateCcw,
  Search,
  Sun,
  UserCheck,
  X,
} from 'lucide-react'
import {
  DEFAULT_NEWSPAPER_UI_SETTINGS,
  fetchNewspaperSettingsFromSupabase,
  fetchNewspapersFromSupabase,
  type NewspaperItem,
  type NewspaperUiSettings,
} from '@/lib/newspapers-data'
import { DEFAULT_TANGAIL_NEWSPAPERS } from '@/lib/tangail-newspapers-data'

type TangailTab = 'all' | 'daily' | 'weekly' | 'monthly'

const TABS: Array<{ key: TangailTab; labelBn: string }> = [
  { key: 'all', labelBn: 'সবগুলো' },
  { key: 'daily', labelBn: 'দৈনিক (১১)' },
  { key: 'weekly', labelBn: 'সাপ্তাহিক (১৬)' },
  { key: 'monthly', labelBn: 'পাক্ষিক/মাসিক (২)' },
]

const TAB_BADGE: Record<string, { label: string; cls: string }> = {
  daily: { label: 'দৈনিক', cls: 'bg-teal-600/15 text-teal-700 border-teal-500/30' },
  weekly: { label: 'সাপ্তাহিক', cls: 'bg-amber-500/15 text-amber-700 border-amber-500/30' },
  monthly: { label: 'পাক্ষিক/মাসিক', cls: 'bg-indigo-500/15 text-indigo-700 border-indigo-500/30' },
}

const STORAGE_BOOKMARKS = 'mbstu_tangail_newspaper_bookmarks_v1'
const STORAGE_DARK = 'mbstu_newspaper_dark_v1'

export function TangailNewspapersApp() {
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState<TangailTab>('all')
  const [dbItems, setDbItems] = useState<NewspaperItem[]>([])
  const [uiSettings, setUiSettings] = useState<NewspaperUiSettings>(DEFAULT_NEWSPAPER_UI_SETTINGS)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerDragX, setDrawerDragX] = useState(0)
  const [stickyTop, setStickyTop] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([])
  const [darkMode, setDarkMode] = useState(false)

  const drawerTouchRef = useRef<{
    startX: number
    startY: number
    startTime: number
    lastDx: number
    lock: 'none' | 'horizontal' | 'vertical'
  } | null>(null)

  const loadData = useCallback(async () => {
    const [items, settings] = await Promise.all([
      fetchNewspapersFromSupabase('tangail'),
      fetchNewspaperSettingsFromSupabase(),
    ])
    setDbItems(items)
    setUiSettings(settings)
  }, [])

  useEffect(() => {
    setMounted(true)
    try {
      const savedBm = localStorage.getItem(STORAGE_BOOKMARKS)
      if (savedBm) setBookmarkedIds(JSON.parse(savedBm))
      const savedDark = localStorage.getItem(STORAGE_DARK)
      if (savedDark === 'true') setDarkMode(true)
    } catch {}
    void loadData()
  }, [loadData])

  // মূল সাইটের স্টিকি ক্যাটাগরি বারের নিচে টাঙ্গাইল পত্রিকার ট্যাব বার সঠিকভাবে স্টিকি রাখা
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

  const mergedNewspapers = useMemo(() => {
    const map = new Map<string, NewspaperItem>()
    DEFAULT_TANGAIL_NEWSPAPERS.forEach((item) => {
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
      } else if (activeTab !== 'all' && item.tab_group !== activeTab) {
        return false
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase()
        return (
          item.name_bn.toLowerCase().includes(q) ||
          (item.editor_info || '').toLowerCase().includes(q) ||
          (item.address || '').toLowerCase().includes(q) ||
          (item.phone || '').toLowerCase().includes(q) ||
          (item.email || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [mergedNewspapers, activeTab, bookmarksOnly, bookmarkedIds, query])

  const toggleBookmark = (item: NewspaperItem) => {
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

  const switchTab = (tab: TangailTab) => {
    setBookmarksOnly(false)
    setActiveTab(tab)
    if (typeof window !== 'undefined') {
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

  const headerBg = uiSettings.tangail_header_bg || '#0b6e7d'
  const pageBg = darkMode ? uiSettings.all_dark_bg || '#071a20' : uiSettings.tangail_page_bg || '#eef6f7'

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
              <div className="min-w-0">
                <h1 className="truncate text-sm sm:text-base font-bold text-white leading-tight">
                  {bookmarksOnly ? 'বুকমার্ক করা টাঙ্গাইল পত্রিকা' : uiSettings.tangail_title_bn}
                </h1>
                <p className="truncate text-[10px] text-white/80">
                  {uiSettings.tangail_subtitle_bn}
                </p>
              </div>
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
                placeholder="পত্রিকার নাম, সম্পাদক, উপজেলা বা ফোন নম্বর দিয়ে খুঁজুন..."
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
        <div className="mx-auto flex max-w-4xl items-stretch justify-between overflow-x-auto scrollbar-none text-center text-[11px] sm:text-xs font-bold">
          {TABS.map((t) => {
            const active = !bookmarksOnly && activeTab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTab(t.key)}
                className={`relative flex-1 shrink-0 whitespace-nowrap py-2.5 px-2.5 transition cursor-pointer ${
                  active ? 'text-white' : 'text-white/75 hover:text-white'
                }`}
              >
                <span>{t.labelBn}</span>
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-amber-300" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* টাঙ্গাইল লোকাল পত্রিকা কার্ড তালিকা */}
      <div className="mx-auto max-w-4xl px-3 py-4 sm:px-4 space-y-3">
        {visibleList.length === 0 ? (
          <div className="rounded-2xl border border-slate-300/40 bg-white/80 dark:bg-slate-900/70 p-8 text-center text-sm font-bold">
            {bookmarksOnly
              ? 'এখনো কোনো পত্রিকা বুকমার্ক করা হয়নি। কার্ডের হার্ট (♡) আইকনে চাপ দিয়ে সেভ করুন।'
              : 'খুঁজে পাওয়া যায়নি। অন্য নাম বা তথ্য দিয়ে চেষ্টা করুন।'}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {visibleList.map((item) => {
              const bmKey = `${item.tab_group}:${item.name_bn}`
              const isBm = bookmarkedIds.includes(bmKey)
              const badge = TAB_BADGE[item.tab_group] || TAB_BADGE.daily
              const rawUrl = (item.website_url || '').trim()
              const validUrl = rawUrl
                ? /^https?:\/\//i.test(rawUrl)
                  ? rawUrl
                  : `https://${rawUrl}`
                : ''
              const cleanTel = (item.phone || '').replace(/[^\d+]/g, '')
              const cleanEmail = (item.email || '').split(/[;,]/)[0]?.trim() || ''

              return (
                <div
                  key={item.id}
                  className={`relative flex flex-col justify-between rounded-2xl border p-4 shadow-sm transition hover:shadow-md ${
                    darkMode
                      ? 'border-white/10 bg-slate-900/90'
                      : 'border-slate-200/90 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {item.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.logo_url}
                            alt={item.name_bn}
                            className="size-12 shrink-0 rounded-xl border border-slate-200 bg-white p-1 object-contain"
                          />
                        ) : (
                          <div
                            className="hero-daylight-dark-surface flex size-12 shrink-0 items-center justify-center rounded-xl text-sm font-black text-white shadow-xs"
                            style={{ backgroundColor: item.brand_color || '#0b6e7d' }}
                          >
                            <Newspaper className="size-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h2 className="text-sm sm:text-base font-black leading-snug">
                            {item.name_bn}
                          </h2>
                          <span
                            className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              darkMode
                                ? 'border-teal-400/35 bg-teal-500/20 text-teal-200'
                                : badge.cls
                            }`}
                          >
                            {badge.label}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(item)}
                        className={`shrink-0 rounded-full p-1.5 transition cursor-pointer ${
                          isBm
                            ? 'text-rose-500'
                            : 'text-slate-300 hover:text-rose-400'
                        }`}
                        aria-label="বুকমার্ক"
                      >
                        <Heart className={`size-4 ${isBm ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs opacity-90">
                      {item.editor_info && (
                        <p className="flex items-start gap-2">
                          <UserCheck className="size-3.5 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" />
                          <span>{item.editor_info}</span>
                        </p>
                      )}
                      {item.address && (
                        <p className="flex items-start gap-2">
                          <MapPin className="size-3.5 shrink-0 mt-0.5 text-rose-500" />
                          <span>{item.address}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* কল, ই-মেইল ও ওয়েবসাইট অ্যাকশন বাটন */}
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-200/70 dark:border-white/10 pt-3">
                    {cleanTel && (
                      <a
                        href={`tel:${cleanTel}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/15 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/25 transition"
                      >
                        <Phone className="size-3.5" />
                        <span>{item.phone}</span>
                      </a>
                    )}
                    {cleanEmail && (
                      <a
                        href={`mailto:${cleanEmail}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600/15 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-600/25 transition max-w-full"
                      >
                        <Mail className="size-3.5 shrink-0" />
                        <span className="truncate">{cleanEmail}</span>
                      </a>
                    )}
                    {validUrl && (
                      <a
                        href={validUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hero-daylight-dark-surface inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:opacity-90"
                        style={{ backgroundColor: headerBg }}
                      >
                        <ExternalLink className="size-3.5" />
                        <span>অনলাইন পড়ুন</span>
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* বাম পাশের ড্রয়ার মেনু (বামে সোয়াইপ করে বন্ধ করার সুবিধাসহ) */}
      {mounted &&
        drawerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] flex h-[100dvh] overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label="টাঙ্গাইল পত্রিকা মেনু"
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
                <p className="text-base font-black">{uiSettings.tangail_title_bn}</p>
                <p className="text-[11px] opacity-85">টাঙ্গাইল জেলা পত্রিকা ডিরেক্টরি</p>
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
                    setActiveTab('all')
                    setDrawerOpen(false)
                    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-teal-500/10 cursor-pointer"
                >
                  <Newspaper className="size-4 text-teal-600" />
                  <span>সকল টাঙ্গাইল পত্রিকা</span>
                </button>

                <Link
                  href="/newspapers"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-teal-500/10"
                >
                  <Newspaper className="size-4 text-cyan-600" />
                  <span>সকল জাতীয় ও আন্তর্জাতিক পত্রিকা</span>
                </Link>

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
