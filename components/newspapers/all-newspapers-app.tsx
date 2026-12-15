'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Heart,
  Menu,
  Moon,
  Newspaper,
  RotateCcw,
  Search,
  Settings,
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
import { getMe, isTokenExpired, refreshSession } from '@/lib/sb'
import { NewspapersManager } from '@/app/admin/newspapers-manager'

type TabKey = 'bengali' | 'english' | 'local' | 'other'

const TABS: Array<{ key: TabKey; labelBn: string; labelEn: string }> = [
  { key: 'bengali', labelBn: 'বাংলা', labelEn: 'BENGALI' },
  { key: 'english', labelBn: 'ইংরেজি', labelEn: 'ENGLISH' },
  { key: 'local', labelBn: 'লোকাল', labelEn: 'LOCAL' },
  { key: 'other', labelBn: 'অন্যান্য', labelEn: 'OTHER' },
]

const STORAGE_BOOKMARKS = 'mbstu_newspaper_bookmarks_v1'
const STORAGE_DARK = 'mbstu_newspaper_dark_v1'

export function AllNewspapersApp() {
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState<TabKey>('bengali')
  const [dbItems, setDbItems] = useState<NewspaperItem[]>([])
  const [uiSettings, setUiSettings] = useState<NewspaperUiSettings>(DEFAULT_NEWSPAPER_UI_SETTINGS)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([])
  const [darkMode, setDarkMode] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // Admin modal
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [adminModalOpen, setAdminModalOpen] = useState(false)

  const loadData = useCallback(async () => {
    const [items, settings] = await Promise.all([
      fetchNewspapersFromSupabase('all'),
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

    ;(async () => {
      try {
        let tok = localStorage.getItem('mbstu_admin_token') || ''
        if (tok && isTokenExpired(tok)) {
          tok = (await refreshSession()) || ''
        }
        if (tok) {
          const me = await getMe(tok).catch(() => null)
          if (me && me.approved && (me.role === 'admin' || me.role === 'moderator')) {
            setAdminToken(tok)
            setIsAdminUser(true)
          }
        }
      } catch {}
    })()
  }, [loadData])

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

  // Group by sub_group preserving appearance order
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

  const handleCardClick = (item: NewspaperItem) => {
    const raw = (item.website_url || '').trim()
    if (!raw) {
      setToast(`"${item.name_bn}"-এর লিংক এখনো যুক্ত করা হয়নি। অ্যাডমিন প্যানেল থেকে লিংক যোগ করুন।`)
      setTimeout(() => setToast(null), 3500)
      return
    }
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    window.open(url, '_blank', 'noopener,noreferrer')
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
      {/* অ্যাপের মতো টপ হেডার ও ৪টি ট্যাব (পরিবর্তিত ব্যাকগ্রাউন্ড কালারসহ) */}
      <div
        className="hero-daylight-dark-surface sticky top-0 z-30 text-white shadow-md"
        style={{ backgroundColor: headerBg }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
              aria-label="মেনু খুলুন"
            >
              <Menu className="size-5" />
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
            {isAdminUser && (
              <button
                type="button"
                onClick={() => setAdminModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-300 transition cursor-pointer"
              >
                <Settings className="size-3.5" />
                <span className="hidden sm:inline">লিংক / লোগো</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="flex size-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="অনুসন্ধান"
            >
              <Search className="size-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setBookmarksOnly((v) => !v)}
              className={`relative flex size-9 items-center justify-center rounded-lg transition cursor-pointer ${
                bookmarksOnly ? 'bg-rose-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
              aria-label="বুকমার্ক"
            >
              <Heart className={`size-4.5 ${bookmarksOnly ? 'fill-current' : ''}`} />
              {bookmarkedIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-slate-950">
                  {bookmarkedIds.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="flex size-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="ডার্ক মোড"
            >
              {darkMode ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
            </button>
          </div>
        </div>

        {/* সার্চ বার */}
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
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ৪-ট্যাব বার (BENGALI | ENGLISH | LOCAL | OTHER) */}
        <div className="mx-auto grid max-w-4xl grid-cols-4 text-center text-xs sm:text-sm font-bold">
          {TABS.map((t) => {
            const active = !bookmarksOnly && activeTab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setBookmarksOnly(false)
                  setActiveTab(t.key)
                }}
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

      {/* টোস্ট নোটিশ */}
      {toast && (
        <div className="mx-auto mt-3 max-w-4xl px-3 sm:px-4">
          <div className="rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 shadow">
            {toast}
          </div>
        </div>
      )}

      {/* মূল ২-কলাম নিউজপেপার গ্রিড */}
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

      {/* বাম পাশের ড্রয়ার মেনু (PDF Page 5 এর আদলে) */}
      {mounted &&
        drawerOpen &&
        createPortal(
          <div className="fixed inset-0 z-[130] flex h-[100dvh]">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
            />
            <aside
              className={`relative z-10 flex h-full w-72 max-w-[85vw] flex-col shadow-2xl ${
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

              <div className="flex-1 overflow-y-auto p-3 space-y-1 text-xs sm:text-sm font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setBookmarksOnly(true)
                    setDrawerOpen(false)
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

                {isAdminUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false)
                      setAdminModalOpen(true)
                    }}
                    className="flex w-full items-center gap-3 rounded-xl bg-amber-500/15 px-3 py-2.5 text-amber-700 dark:text-amber-300 cursor-pointer"
                  >
                    <Settings className="size-4" />
                    <span>অ্যাডমিন: লিংক ও লোগো যোগ</span>
                  </button>
                )}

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

      {/* অ্যাডমিন পপআপ মডাল */}
      {mounted &&
        adminModalOpen &&
        isAdminUser &&
        createPortal(
          <div className="fixed inset-0 z-[150] flex h-[100dvh] items-center justify-center p-2 sm:p-4">
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => {
                setAdminModalOpen(false)
                void loadData()
              }}
            />
            <div className="relative z-10 max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 shadow-2xl">
              <div className="sticky top-0 z-20 flex items-center justify-between bg-slate-900 px-4 py-3 text-white border-b border-white/10">
                <span className="text-sm font-bold">সকল নিউজপেপার — অ্যাডমিন ও লোগো সেটিংস</span>
                <button
                  type="button"
                  onClick={() => {
                    setAdminModalOpen(false)
                    void loadData()
                  }}
                  className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
              <NewspapersManager token={adminToken || undefined} defaultScope="all" />
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
