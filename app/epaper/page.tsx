'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid2X2,
  LayoutTemplate,
  Newspaper,
  Printer,
  X,
} from 'lucide-react'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { useSiteSettings } from '@/components/portal/site-settings-context'
import {
  autoGenerateEpaperEdition,
  FREQUENCY_LABELS,
  getEpaperEdition,
  getEpaperIndex,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperFrequency,
  type EpaperIndexEntry,
} from '@/lib/epaper'
import { EpaperBroadsheet, EpaperPageThumbnail } from '@/components/epaper/epaper-broadsheet'
import { getPost, getVisiblePosts } from '@/lib/sb'
import { toBnDigits } from '@/lib/calendar-engine'

function getTodayDhakaIso(): string {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

export default function EpaperPage() {
  const settings = useSiteSettings()
  const [indexList, setIndexList] = useState<EpaperIndexEntry[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDhakaIso)
  const [frequency, setFrequency] = useState<EpaperFrequency>('daily')
  const [edition, setEdition] = useState<EpaperEdition | null>(null)
  const [pageIdx, setPageIdx] = useState<number>(0)
  const [allPagesMode, setAllPagesMode] = useState<boolean>(false)
  const [readMode, setReadMode] = useState<'broadsheet' | 'reader'>('broadsheet')
  const [loading, setLoading] = useState<boolean>(true)
  const [isAutoFallback, setIsAutoFallback] = useState<boolean>(false)

  const [zoomArticle, setZoomArticle] = useState<EpaperArticleItem | null>(null)
  const [zoomFullBody, setZoomFullBody] = useState<string | null>(null)
  const [zoomLoading, setZoomLoading] = useState<boolean>(false)

  useEffect(() => {
    let alive = true

    async function init() {
      setLoading(true)
      const params = new URLSearchParams(window.location.search)
      const reqId = params.get('id')
      const reqDate = params.get('date')
      const reqFreq = params.get('freq') as EpaperFrequency | null

      const idx = await getEpaperIndex(false)
      if (!alive) return
      setIndexList(idx)

      let loaded: EpaperEdition | null = null
      if (reqId) {
        loaded = await getEpaperEdition(reqId)
      } else if (reqDate && reqFreq) {
        const match = idx.find((e) => e.date === reqDate && e.frequency === reqFreq)
        if (match) loaded = await getEpaperEdition(match.id)
      } else if (idx.length > 0) {
        loaded = await getEpaperEdition(idx[0].id)
      }

      if (!alive) return

      if (loaded) {
        setEdition(loaded)
        setSelectedDate(loaded.date)
        setFrequency(loaded.frequency)
        setIsAutoFallback(false)
        setPageIdx(0)
        setLoading(false)
        return
      }

      const posts = await getVisiblePosts(60)
      if (!alive) return
      const today = reqDate || getTodayDhakaIso()
      const fq = reqFreq === 'weekly' || reqFreq === 'monthly' ? reqFreq : 'daily'
      const autoEd = autoGenerateEpaperEdition(posts, {
        date: today,
        frequency: fq,
        templateId: 'amar-desh',
      })
      setEdition(autoEd)
      setSelectedDate(today)
      setFrequency(fq)
      setIsAutoFallback(true)
      setPageIdx(0)
      setLoading(false)
    }

    void init()
    return () => {
      alive = false
    }
  }, [])

  async function selectArchiveEntry(entryId: string) {
    setLoading(true)
    setEdition(null) // পুরোনো পাতা যেন এক মুহূর্তের জন্যও আটকে না থাকে
    const ed = await getEpaperEdition(entryId)
    if (ed) {
      setEdition(ed)
      setSelectedDate(ed.date)
      setFrequency(ed.frequency)
      setIsAutoFallback(false)
      setPageIdx(0)
      setAllPagesMode(false)
    }
    setLoading(false)
  }

  async function handleDateOrFreqChange(nextDate: string, nextFreq: EpaperFrequency) {
    setSelectedDate(nextDate)
    setFrequency(nextFreq)
    setLoading(true)
    setEdition(null) // লোডিং চলাকালীন মেমোরি পরিষ্কার

    const match =
      indexList.find((e) => e.date === nextDate && e.frequency === nextFreq) ||
      indexList.find((e) => e.date === nextDate)

    if (match) {
      await selectArchiveEntry(match.id)
      return
    }

    const posts = await getVisiblePosts(60)
    const autoEd = autoGenerateEpaperEdition(posts, {
      date: nextDate,
      frequency: nextFreq,
      templateId: 'amar-desh',
    })
    setEdition(autoEd)
    setIsAutoFallback(true)
    setPageIdx(0)
    setLoading(false)
  }

  async function openArticleReader(item: EpaperArticleItem) {
    setZoomArticle(item)
    setZoomFullBody(null)
    if (item.postId) {
      setZoomLoading(true)
      try {
        const full = await getPost(item.postId)
        if (full?.body) {
          setZoomFullBody(full.body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim())
        }
      } catch {}
      setZoomLoading(false)
    }
  }

  const pages = edition?.pages || []
  const safePageIdx = Math.max(0, Math.min(pageIdx, Math.max(0, pages.length - 1)))
  const activePage = pages[safePageIdx] || null

  const availableForFreq = useMemo(
    () => indexList.filter((e) => e.frequency === frequency),
    [indexList, frequency]
  )

  const orgNameBn = settings.branding.orgNameBn || 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি'
  const orgNameEn = settings.branding.orgNameEn || "MBSTU Reporters' Unity"
  const orgLogoUrl = settings.branding.orgLogoUrl || '/logo.png'

  return (
    <>
      <div className="print:hidden">
        <TopBar />
        <SiteHeader />
      </div>

      <main className="min-h-screen py-3 sm:py-6 pb-20 bg-[var(--theme-bg-solid,#ffffff)]">
        <div className="mx-auto max-w-5xl px-3 sm:px-5 space-y-4">
          <div className="print:hidden">
            <BackNavigation items={[{ label: 'ই-পেপার' }]} />
          </div>

          {/* ১. ‘আমার দেশ’-এর মতো ই-পেপার হেডার ও কন্ট্রোল বার */}
          <section className="print:hidden rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5 sm:p-5 shadow-xs space-y-3.5 text-center">
            <div className="flex flex-col items-center space-y-1">
              <div className="inline-flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={orgLogoUrl} alt="" className="size-8 sm:size-10 object-contain" />
                <h1 className="font-serif text-xl sm:text-3xl font-black text-[color:var(--theme-text-title)]">
                  {orgNameBn} ই-পেপার
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs font-bold text-[#c8102e]">
                {edition?.tagline || 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা'}
              </p>
            </div>

            {/* তারিখ পিকার + দৈনিক/সাপ্তাহিক/মাসিক + সংরক্ষিত সংখ্যা */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => void handleDateOrFreqChange(e.target.value, frequency)}
                aria-label="তারিখ নির্বাচন করুন"
                className="rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-1.5 text-xs sm:text-sm font-bold text-[color:var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
              />

              <select
                value={frequency}
                onChange={(e) =>
                  void handleDateOrFreqChange(selectedDate, e.target.value as EpaperFrequency)
                }
                aria-label="ই-পেপারের ধরন"
                className="rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-1.5 text-xs sm:text-sm font-bold text-[color:var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
              >
                <option value="daily">দৈনিক ই-পেপার</option>
                <option value="weekly">সাপ্তাহিক ই-পেপার</option>
                <option value="monthly">মাসিক ই-পেপার</option>
              </select>

              {availableForFreq.length > 0 && (
                <select
                  value={edition?.id || ''}
                  onChange={(e) => {
                    if (e.target.value) void selectArchiveEntry(e.target.value)
                  }}
                  aria-label="সংরক্ষিত সংখ্যা"
                  className="rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] px-3 py-1.5 text-xs sm:text-sm font-bold text-[color:var(--theme-input-text,var(--theme-text-title))] focus:outline-none focus:border-[var(--theme-brand)]"
                >
                  {availableForFreq.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.date} • {entry.editionLabel}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* < ১ ২ ৩ ৪ ... > পেজ নম্বর বার */}
            {!loading && pages.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-center gap-1 overflow-x-auto py-0.5 scrollbar-none">
                  <button
                    type="button"
                    disabled={safePageIdx <= 0}
                    onClick={() => {
                      setAllPagesMode(false)
                      setPageIdx((i) => Math.max(0, i - 1))
                    }}
                    aria-label="আগের পাতা"
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[color:var(--theme-text-title)] disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="size-4" />
                  </button>

                  {pages.map((pg, idx) => {
                    const active = !allPagesMode && idx === safePageIdx
                    return (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => {
                          setAllPagesMode(false)
                          setPageIdx(idx)
                        }}
                        style={active ? { color: '#ffffff' } : undefined}
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg border text-xs font-black transition cursor-pointer ${
                          active
                            ? 'border-[#065f46] bg-[#065f46] shadow-xs'
                            : 'border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[color:var(--theme-text-title)] hover:border-[#065f46]'
                        }`}
                      >
                        {toBnDigits(pg.pageNumber)}
                      </button>
                    )
                  })}

                  <button
                    type="button"
                    disabled={safePageIdx >= pages.length - 1}
                    onClick={() => {
                      setAllPagesMode(false)
                      setPageIdx((i) => Math.min(pages.length - 1, i + 1))
                    }}
                    aria-label="পরের পাতা"
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[color:var(--theme-text-title)] disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>

                {/* কন্ট্রোল বোতাম সারি (সব পাতা, রিড মোড টগল, প্রিন্ট) */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                  <span className="rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)]">
                    {toBnDigits(safePageIdx + 1)} / {toBnDigits(pages.length)} পাতা
                  </span>

                  <button
                    type="button"
                    onClick={() => setAllPagesMode((v) => !v)}
                    style={allPagesMode ? { color: '#ffffff' } : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      allPagesMode
                        ? 'border-[#065f46] bg-[#065f46]'
                        : 'border-[#065f46] bg-transparent text-[#065f46] [html:not([data-theme=\'daylight-light\']):not([data-theme=\'pure-frost\'])_&]:text-emerald-300 hover:bg-emerald-50'
                    }`}
                  >
                    <Grid2X2 className="size-3.5" />
                    <span>{allPagesMode ? 'একক পাতা দেখুন' : 'সব পাতা'}</span>
                  </button>

                  {!allPagesMode && (
                    <button
                      type="button"
                      onClick={() =>
                        setReadMode((m) => (m === 'broadsheet' ? 'reader' : 'broadsheet'))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer transition"
                    >
                      {readMode === 'broadsheet' ? (
                        <>
                          <BookOpen className="size-3.5 text-[color:var(--theme-brand)]" />
                          <span>সহজ পাঠ</span>
                        </>
                      ) : (
                        <>
                          <LayoutTemplate className="size-3.5 text-[color:var(--theme-brand)]" />
                          <span>পত্রিকা ভিউ</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer"
                  >
                    <Printer className="size-3.5 text-[color:var(--theme-brand)]" />
                    <span>প্রিন্ট / PDF</span>
                  </button>
                </div>

                {isAutoFallback && (
                  <p className="text-[11px] font-semibold text-slate-500 pt-0.5">
                    ● লাইভ সংস্করণ ({selectedDate})
                  </p>
                )}
              </div>
            )}
          </section>

          {/* ২. মূল ই-পেপার ভিউয়ার বা সব পাতা গ্রিড */}
          {loading ? (
            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-14 text-center space-y-3">
              <div className="size-8 border-3 border-[var(--theme-brand)] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-bold text-[color:var(--theme-text-muted)]">
                ই-পেপার প্রস্তুত হচ্ছে…
              </p>
            </div>
          ) : !edition || pages.length === 0 ? (
            <div className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-14 text-center space-y-2">
              <Newspaper className="size-10 mx-auto text-[color:var(--theme-text-muted)] opacity-50" />
              <p className="text-sm font-bold text-[color:var(--theme-text-title)]">
                এই তারিখে কোনো সংবাদ পাওয়া যায়নি।
              </p>
            </div>
          ) : allPagesMode ? (
            /* সব পাতা গ্রিড ভিউ */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {pages.map((pg, idx) => {
                const isCurrent = idx === safePageIdx
                return (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => {
                      setPageIdx(idx)
                      setAllPagesMode(false)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className={`group overflow-hidden border-2 text-left transition cursor-pointer bg-white ${
                      isCurrent
                        ? 'border-[#c8102e] shadow-lg'
                        : 'border-slate-300 hover:border-[#0b6e7d]'
                    }`}
                  >
                    <div className="h-52 sm:h-64 overflow-hidden bg-white">
                      <EpaperPageThumbnail
                        edition={edition}
                        page={pg}
                        orgNameBn={orgNameBn}
                        orgNameEn={orgNameEn}
                        orgLogoUrl={orgLogoUrl}
                      />
                    </div>
                    <div
                      style={{ color: '#ffffff' }}
                      className={`py-1.5 px-2 text-center text-xs font-bold ${
                        isCurrent ? 'bg-[#c8102e]' : 'bg-slate-900 group-hover:bg-[#0b6e7d]'
                      }`}
                    >
                      পাতা {toBnDigits(pg.pageNumber)} — {pg.sectionTitle}
                    </div>
                  </button>
                )
              })}
            </div>
          ) : (
            activePage && (
              <div className="relative group">
                {/* পাতার ওপর প্রি-বার */}
                <div className="print:hidden flex items-center justify-between py-1 px-1 text-[11px] font-bold text-slate-600 border-b border-slate-200 mb-2">
                  <span>
                    পাতা {toBnDigits(activePage.pageNumber)}: {activePage.sectionTitle}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {readMode === 'broadsheet' ? 'পত্রিকা ব্রডশিট ভিউ' : 'মোবাইল রিডার মোড'}
                  </span>
                </div>

                {/* বড় স্ক্রিনে ফ্রেমের ভেতরে পেজ-ফ্লিপ তীর */}
                {safePageIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPageIdx((i) => Math.max(0, i - 1))
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    aria-label="আগের পাতা"
                    style={{ color: '#ffffff' }}
                    className="print:hidden hidden sm:flex absolute -left-5 top-1/2 -translate-y-1/2 z-20 size-10 items-center justify-center bg-[#c8102e]/90 hover:bg-[#c8102e] shadow-lg transition cursor-pointer rounded-r"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                )}

                {safePageIdx < pages.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPageIdx((i) => Math.min(pages.length - 1, i + 1))
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    aria-label="পরের পাতা"
                    style={{ color: '#ffffff' }}
                    className="print:hidden hidden sm:flex absolute -right-5 top-1/2 -translate-y-1/2 z-20 size-10 items-center justify-center bg-[#c8102e]/90 hover:bg-[#c8102e] shadow-lg transition cursor-pointer rounded-l"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                )}

                <EpaperBroadsheet
                  edition={edition}
                  page={activePage}
                  orgNameBn={orgNameBn}
                  orgNameEn={orgNameEn}
                  orgLogoUrl={orgLogoUrl}
                  readMode={readMode}
                  onSelectArticle={(item) => void openArticleReader(item)}
                />
              </div>
            )
          )}

          {/* ৩. নিচের থাম্বনেইল স্ট্রিপ (শুধুমাত্র যখন পাতা লোড করা থাকবে) */}
          {!loading && edition && pages.length > 0 && !allPagesMode && (
            <section
              aria-label="সব পাতার থাম্বনেইল"
              className="print:hidden pt-3 border-t border-[var(--theme-card-border)] space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[color:var(--theme-text-title)]">
                  সব পাতা ({toBnDigits(pages.length)}) — সরাসরি যেতে ক্লিক করুন
                </span>
                <button
                  type="button"
                  onClick={() => setAllPagesMode(true)}
                  className="text-xs font-bold text-[#c8102e] hover:underline"
                >
                  গ্রিডে দেখুন →
                </button>
              </div>

              <div className="flex items-stretch gap-3 overflow-x-auto pb-2 scrollbar-none">
                {pages.map((pg, idx) => {
                  const isCurrent = idx === safePageIdx
                  return (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => {
                        setPageIdx(idx)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className={`shrink-0 w-32 sm:w-36 overflow-hidden border-2 text-left transition cursor-pointer bg-white ${
                        isCurrent
                          ? 'border-[#c8102e] shadow-md'
                          : 'border-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="h-44 sm:h-48 overflow-hidden bg-white">
                        <EpaperPageThumbnail
                          edition={edition}
                          page={pg}
                          orgNameBn={orgNameBn}
                          orgNameEn={orgNameEn}
                          orgLogoUrl={orgLogoUrl}
                        />
                      </div>
                      <div
                        style={{ color: '#ffffff' }}
                        className={`py-1 text-center text-xs font-bold ${
                          isCurrent ? 'bg-[#c8102e]' : 'bg-slate-900'
                        }`}
                      >
                        পাতা {toBnDigits(pg.pageNumber)}
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* ৪. খবরের ওপর টাচ করলে জুম রিডার মডাল */}
      {zoomArticle && (
        <div
          className="print:hidden fixed inset-0 z-[150] flex items-center justify-center bg-black/70 p-3 sm:p-5 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0"
            onClick={() => setZoomArticle(null)}
            aria-hidden="true"
          />
          <article className="relative z-10 flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[color:var(--theme-text-body)] shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-4 py-3">
              <span className="text-xs font-bold text-[color:var(--theme-brand)]">
                {zoomArticle.category || 'সংবাদ'}
              </span>
              <button
                type="button"
                onClick={() => setZoomArticle(null)}
                aria-label="বন্ধ করুন"
                className="flex size-8 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[color:var(--theme-text-title)] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
              <h2 className="font-serif text-xl sm:text-2xl font-black text-[color:var(--theme-text-title)] leading-snug">
                {zoomArticle.title}
              </h2>
              {zoomArticle.subtitle && (
                <p className="text-sm font-bold text-[color:var(--theme-text-body)]">
                  {zoomArticle.subtitle}
                </p>
              )}
              {zoomArticle.author && (
                <p className="text-xs font-semibold text-[color:var(--theme-text-muted)]">
                  প্রতিবেদক: {zoomArticle.author}
                </p>
              )}
              {zoomArticle.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={zoomArticle.imageUrl}
                  alt={zoomArticle.title}
                  className="w-full max-h-72 object-cover border border-[var(--theme-card-border)]"
                />
              )}
              <p className="text-sm leading-[1.85] text-[color:var(--theme-text-body)] whitespace-pre-line text-justify">
                {zoomFullBody || zoomArticle.excerpt}
              </p>
              {zoomLoading && (
                <p className="text-xs text-[color:var(--theme-text-muted)]">
                  পূর্ণ সংবাদ লোড হচ্ছে…
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-4 py-3">
              {zoomArticle.postId ? (
                <Link
                  href={`/post/${zoomArticle.postId}`}
                  style={{ color: '#ffffff' }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b6e7d] hover:bg-[#085460] px-4 py-2 text-xs font-bold shadow-xs"
                >
                  <span>মূল ওয়েব পাতায় পড়ুন</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setZoomArticle(null)}
                className="rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-4 py-2 text-xs font-bold text-[color:var(--theme-text-title)] cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </article>
        </div>
      )}

      <div className="print:hidden">
        <SiteFooter />
        <BackToTop />
      </div>
    </>
  )
}
