'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Grid2X2,
  Image as ImageIcon,
  LayoutTemplate,
  Newspaper,
  Printer,
  RotateCcw,
  Share2,
  Type,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { useSiteSettings } from '@/components/portal/site-settings-context'
import {
  autoGenerateEpaperEdition,
  getEpaperDefaultSettings,
  getEpaperEdition,
  getEpaperIndex,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperFrequency,
  type EpaperHotspot,
  type EpaperIndexEntry,
  type EpaperPage,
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

function CroppedHotspotImage({
  imageUrl,
  hotspot,
  label,
}: {
  imageUrl: string
  hotspot: EpaperHotspot
  label?: string
}) {
  const [ratio, setRatio] = useState<number | null>(null)

  const aspectRatioValue = useMemo(() => {
    if (!ratio || hotspot.w <= 0 || hotspot.h <= 0) return undefined
    const cropRatio = (hotspot.w / hotspot.h) * ratio
    return Number.isFinite(cropRatio) && cropRatio > 0 ? cropRatio : undefined
  }, [ratio, hotspot.w, hotspot.h])

  return (
    <div className="space-y-1.5">
      {label && (
        <p className="text-[11px] font-bold text-[#c8102e] bg-rose-50 border border-rose-200 px-2.5 py-1 inline-block">
          {label}
        </p>
      )}
      <div
        style={{
          aspectRatio: aspectRatioValue ? `${aspectRatioValue}` : '4 / 3',
        }}
        className="relative w-full overflow-hidden border border-slate-300 bg-white shadow-xs"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={hotspot.title}
          onLoad={(e) => {
            const img = e.currentTarget
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setRatio(img.naturalWidth / img.naturalHeight)
            }
          }}
          style={{
            position: 'absolute',
            maxWidth: 'none',
            width: `${(100 / Math.max(1, hotspot.w)) * 100}%`,
            height: `${(100 / Math.max(1, hotspot.h)) * 100}%`,
            left: `${-(hotspot.x / Math.max(1, hotspot.w)) * 100}%`,
            top: `${-(hotspot.y / Math.max(1, hotspot.h)) * 100}%`,
          }}
          className="select-none pointer-events-none"
        />
      </div>
    </div>
  )
}

export default function EpaperPage() {
  const settings = useSiteSettings()
  const [indexList, setIndexList] = useState<EpaperIndexEntry[]>([])
  const [defaultTemplateId, setDefaultTemplateId] = useState<EpaperEdition['templateId']>('kaler-kantho')
  const [defaultMaxPages, setDefaultMaxPages] = useState<number>(6)

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDhakaIso)
  const [frequency, setFrequency] = useState<EpaperFrequency>('daily')
  const [edition, setEdition] = useState<EpaperEdition | null>(null)
  const [pageIdx, setPageIdx] = useState<number>(0)
  const [allPagesMode, setAllPagesMode] = useState<boolean>(false)
  const [readMode, setReadMode] = useState<'broadsheet' | 'reader'>('broadsheet')
  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [loading, setLoading] = useState<boolean>(true)
  const [isAutoFallback, setIsAutoFallback] = useState<boolean>(false)

  const [zoomArticle, setZoomArticle] = useState<EpaperArticleItem | null>(null)
  const [zoomFullBody, setZoomFullBody] = useState<string | null>(null)
  const [zoomLoading, setZoomLoading] = useState<boolean>(false)
  const [articleModalTab, setArticleModalTab] = useState<'text' | 'clipping'>('text')

  const [activeHotspot, setActiveHotspot] = useState<{
    hotspot: EpaperHotspot
    page: EpaperPage
  } | null>(null)
  const [hotspotTab, setHotspotTab] = useState<'image' | 'text'>('image')
  const [hotspotFullBody, setHotspotFullBody] = useState<string | null>(null)
  const [hotspotLoading, setHotspotLoading] = useState<boolean>(false)
  const [copiedLink, setCopiedLink] = useState<boolean>(false)

  useEffect(() => {
    let alive = true

    async function init() {
      setLoading(true)
      const params = new URLSearchParams(window.location.search)
      const reqId = params.get('id')
      const reqDate = params.get('date')
      const reqFreq = params.get('freq') as EpaperFrequency | null

      const [idx, defs] = await Promise.all([getEpaperIndex(false), getEpaperDefaultSettings()])
      if (!alive) return
      setIndexList(idx)
      setDefaultTemplateId(defs.defaultTemplateId || 'kaler-kantho')
      setDefaultMaxPages(defs.defaultMaxPages || 6)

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

      const posts = await getVisiblePosts(100)
      if (!alive) return
      const today = reqDate || getTodayDhakaIso()
      const fq = reqFreq === 'weekly' || reqFreq === 'monthly' ? reqFreq : 'daily'
      const autoEd = autoGenerateEpaperEdition(posts, {
        date: today,
        frequency: fq,
        templateId: defs.defaultTemplateId || 'kaler-kantho',
        maxPages: defs.defaultMaxPages || 6,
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
    setEdition(null)
    setZoomLevel(1)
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
    setEdition(null)
    setZoomLevel(1)

    const match =
      indexList.find((e) => e.date === nextDate && e.frequency === nextFreq) ||
      indexList.find((e) => e.date === nextDate)

    if (match) {
      await selectArchiveEntry(match.id)
      return
    }

    const posts = await getVisiblePosts(100)
    const autoEd = autoGenerateEpaperEdition(posts, {
      date: nextDate,
      frequency: nextFreq,
      templateId: defaultTemplateId,
      maxPages: defaultMaxPages,
    })
    setEdition(autoEd)
    setIsAutoFallback(true)
    setPageIdx(0)
    setLoading(false)
  }

  async function openArticleReader(item: EpaperArticleItem) {
    setZoomArticle(item)
    setArticleModalTab('text')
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

  async function openHotspotReader(hotspot: EpaperHotspot, pg: EpaperPage) {
    setActiveHotspot({ hotspot, page: pg })
    setHotspotTab('image')
    setHotspotFullBody(hotspot.body || null)
    if (hotspot.postId) {
      setHotspotLoading(true)
      try {
        const full = await getPost(hotspot.postId)
        if (full?.body) {
          setHotspotFullBody(full.body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim())
        }
      } catch {}
      setHotspotLoading(false)
    }
  }

  async function handleShareCurrent() {
    const url = window.location.href
    const title = `${orgNameBn} ই-পেপার (${selectedDate})`
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {}
  }

  async function downloadHotspotClipping(imageUrl: string, hs: EpaperHotspot) {
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = imageUrl
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('Image load failed'))
      })
      const sx = (hs.x / 100) * img.naturalWidth
      const sy = (hs.y / 100) * img.naturalHeight
      const sw = Math.max(10, (hs.w / 100) * img.naturalWidth)
      const sh = Math.max(10, (hs.h / 100) * img.naturalHeight)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(sw)
      canvas.height = Math.round(sh)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('No context')
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
      const dataUrl = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `epaper-clipping-${selectedDate}.png`
      a.click()
    } catch {
      window.open(imageUrl, '_blank', 'noopener,noreferrer')
    }
  }

  const pages = edition?.pages || []
  const safePageIdx = Math.max(0, Math.min(pageIdx, Math.max(0, pages.length - 1)))
  const activePage = pages[safePageIdx] || null

  const continuedTarget = useMemo(() => {
    if (!activeHotspot || !edition) return null
    const { continuedPageNumber, continuedHotspotId } = activeHotspot.hotspot
    if (!continuedPageNumber || !continuedHotspotId) return null
    const targetPg = edition.pages.find((p) => p.pageNumber === continuedPageNumber)
    if (!targetPg || !targetPg.pageImageUrl) return null
    const targetHs = (targetPg.hotspots || []).find((h) => h.id === continuedHotspotId)
    if (!targetHs) return null
    return { page: targetPg, hotspot: targetHs }
  }, [activeHotspot, edition])

  const availableForFreq = useMemo(
    () => indexList.filter((e) => e.frequency === frequency),
    [indexList, frequency]
  )

  const orgNameBn = settings.branding.orgNameBn || 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি'
  const orgNameEn = settings.branding.orgNameEn || "MBSTU Reporters' Unity"
  const orgLogoUrl = settings.branding.orgLogoUrl || '/logo.png'

  return (
    <>
      {/* ১টি পত্রিকার পাতা = ১টি সম্পূর্ণ PDF পাতা করার জন্য প্রিন্ট স্টাইল */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 5mm;
          }
          html,
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .epaper-print-page {
            break-after: page;
            page-break-after: always;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .epaper-print-page:last-child {
            break-after: auto;
            page-break-after: auto;
          }
        }
      `}</style>

      <div className="print:hidden">
        <TopBar />
        <SiteHeader />
      </div>

      {/* প্রিন্ট / PDF-এর জন্য ডেডিকেটেড পূর্ণ-পত্রিকা আউটপুট (স্ক্রিনে লুকানো, প্রিন্টে সব পাতা) */}
      {edition && pages.length > 0 && (
        <div className="hidden print:block bg-white">
          {pages.map((pg) => (
            <div key={`print-${pg.id}`} className="epaper-print-page w-full">
              <EpaperBroadsheet
                edition={edition}
                page={pg}
                orgNameBn={orgNameBn}
                orgNameEn={orgNameEn}
                orgLogoUrl={orgLogoUrl}
                forPrint
              />
            </div>
          ))}
        </div>
      )}

      <main className="print:hidden min-h-screen py-3 sm:py-6 pb-20 bg-[var(--theme-bg-solid,#ffffff)]">
        <div className="mx-auto max-w-6xl px-3 sm:px-5 space-y-4">
          <BackNavigation items={[{ label: 'ই-পেপার' }]} />

          {/* ১. ই-পেপার হেডার ও কন্ট্রোল বার */}
          <section className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5 sm:p-5 shadow-xs space-y-3.5 text-center">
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

              <button
                type="button"
                onClick={() => void handleShareCurrent()}
                title="লিঙ্ক শেয়ার বা কপি করুন"
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer"
              >
                {copiedLink ? <Check className="size-3.5 text-emerald-600" /> : <Share2 className="size-3.5" />}
                <span>{copiedLink ? 'কপি হয়েছে' : 'শেয়ার'}</span>
              </button>
            </div>

            {!loading && pages.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-center gap-1 overflow-x-auto py-0.5 scrollbar-none">
                  <button
                    type="button"
                    disabled={safePageIdx <= 0}
                    onClick={() => {
                      setAllPagesMode(false)
                      setPageIdx((i) => Math.max(0, i - 1))
                      setZoomLevel(1)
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
                          setZoomLevel(1)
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
                      setZoomLevel(1)
                    }}
                    aria-label="পরের পাতা"
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[color:var(--theme-text-title)] disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>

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

                  {!allPagesMode && activePage?.pageMode !== 'image' && (
                    <button
                      type="button"
                      onClick={() => {
                        setZoomLevel(1)
                        setReadMode((m) => (m === 'broadsheet' ? 'reader' : 'broadsheet'))
                      }}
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

                  {!allPagesMode && (readMode === 'broadsheet' || activePage?.pageMode === 'image') && (
                    <div className="inline-flex items-center rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                        disabled={zoomLevel <= 1}
                        aria-label="জুম আউট"
                        className="px-2 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)] disabled:opacity-35 hover:bg-black/5 cursor-pointer"
                      >
                        <ZoomOut className="size-3.5" />
                      </button>
                      <span className="px-2 text-[11px] font-black text-[color:var(--theme-text-title)] border-x border-[var(--theme-card-border)]">
                        {toBnDigits(Math.round(zoomLevel * 100))}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoomLevel((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                        disabled={zoomLevel >= 2.5}
                        aria-label="জুম ইন"
                        className="px-2 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)] disabled:opacity-35 hover:bg-black/5 cursor-pointer"
                      >
                        <ZoomIn className="size-3.5" />
                      </button>
                      {zoomLevel > 1 && (
                        <button
                          type="button"
                          onClick={() => setZoomLevel(1)}
                          aria-label="জুম রিসেট"
                          className="px-2 py-1.5 text-xs font-bold text-[#c8102e] border-l border-[var(--theme-card-border)] hover:bg-black/5 cursor-pointer"
                        >
                          <RotateCcw className="size-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3 py-1.5 text-xs font-bold text-[color:var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer"
                  >
                    <Printer className="size-3.5 text-[color:var(--theme-brand)]" />
                    <span>পূর্ণ ই-পেপার PDF</span>
                  </button>
                </div>

                {isAutoFallback && (
                  <p className="text-[11px] font-semibold text-slate-500 pt-0.5">
                    ● লাইভ সংস্করণ ({selectedDate}) — জুম করতে ওপরের + বাটন চাপুন বা পড়তে সংবাদে ক্লিক করুন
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
                      setZoomLevel(1)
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
                <div className="flex items-center justify-between py-1 px-1 text-[11px] font-bold text-slate-600 border-b border-slate-200 mb-2">
                  <span>
                    পাতা {toBnDigits(activePage.pageNumber)}: {activePage.sectionTitle}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {activePage.pageMode === 'image'
                      ? 'মুদ্রিত সংস্করণ ভিউ (সংবাদের ওপর ক্লিক করুন)'
                      : readMode === 'broadsheet'
                        ? 'জাতীয় দৈনিক ব্রডশিট ভিউ'
                        : 'মোবাইল সহজ পাঠ'}
                  </span>
                </div>

                {safePageIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPageIdx((i) => Math.max(0, i - 1))
                      setZoomLevel(1)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    aria-label="আগের পাতা"
                    style={{ color: '#ffffff' }}
                    className="hidden sm:flex absolute -left-5 top-1/2 -translate-y-1/2 z-20 size-10 items-center justify-center bg-[#c8102e]/90 hover:bg-[#c8102e] shadow-lg transition cursor-pointer rounded-r"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                )}

                {safePageIdx < pages.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPageIdx((i) => Math.min(pages.length - 1, i + 1))
                      setZoomLevel(1)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    aria-label="পরের পাতা"
                    style={{ color: '#ffffff' }}
                    className="hidden sm:flex absolute -right-5 top-1/2 -translate-y-1/2 z-20 size-10 items-center justify-center bg-[#c8102e]/90 hover:bg-[#c8102e] shadow-lg transition cursor-pointer rounded-l"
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
                  zoomLevel={zoomLevel}
                  onSelectArticle={(item) => void openArticleReader(item)}
                  onSelectHotspot={(hs, pg) => void openHotspotReader(hs, pg)}
                />
              </div>
            )
          )}

          {/* ৩. নিচের থাম্বনেইল স্ট্রিপ */}
          {!loading && edition && pages.length > 0 && !allPagesMode && (
            <section
              aria-label="সব পাতার থাম্বনেইল"
              className="pt-3 border-t border-[var(--theme-card-border)] space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[color:var(--theme-text-title)]">
                  সব পাতা ({toBnDigits(pages.length)}) — সরাসরি যেতে ক্লিক করুন
                </span>
                <button
                  type="button"
                  onClick={() => setAllPagesMode(true)}
                  className="text-xs font-bold text-[#c8102e] hover:underline cursor-pointer"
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
                        setZoomLevel(1)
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

      {/* ৪. ডাইনামিক আর্টিকেল রিডার ও ক্লিপিং মোডাল */}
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
          <article className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[color:var(--theme-text-body)] shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setArticleModalTab('text')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    articleModalTab === 'text'
                      ? 'bg-[#065f46] text-white'
                      : 'text-[color:var(--theme-text-title)] hover:bg-black/5'
                  }`}
                >
                  <Type className="size-3.5" />
                  <span>টেক্সট ভিউ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setArticleModalTab('clipping')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    articleModalTab === 'clipping'
                      ? 'bg-[#c8102e] text-white'
                      : 'text-[color:var(--theme-text-title)] hover:bg-black/5'
                  }`}
                >
                  <Newspaper className="size-3.5" />
                  <span>পত্রিকা ক্লিপিং ভিউ</span>
                </button>
              </div>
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
              {articleModalTab === 'clipping' ? (
                <div className="border-2 border-slate-800 bg-[#fffdf8] text-slate-900 p-4 sm:p-5 space-y-2.5 shadow-inner">
                  <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5 text-[11px] font-bold">
                    <span className="font-serif font-black text-base text-[#b91c1c]">{orgNameBn}</span>
                    <span>{selectedDate} · ই-পেপার ক্লিপিং</span>
                  </div>
                  {zoomArticle.category && (
                    <span className="text-[10px] font-black text-[#b91c1c] uppercase">
                      ■ {zoomArticle.category}
                    </span>
                  )}
                  <h2 className="font-serif text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                    {zoomArticle.title}
                  </h2>
                  {zoomArticle.author && (
                    <p className="text-xs font-bold text-slate-600">{zoomArticle.author}</p>
                  )}
                  {zoomArticle.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={zoomArticle.imageUrl}
                      alt={zoomArticle.title}
                      className="w-full max-h-64 object-cover border border-slate-300"
                    />
                  )}
                  <p className="font-normal text-[13px] leading-[1.6] text-slate-900 whitespace-pre-line text-justify sm:columns-2 gap-4">
                    {zoomFullBody || zoomArticle.excerpt}
                  </p>
                </div>
              ) : (
                <>
                  <span className="text-xs font-bold text-[color:var(--theme-brand)]">
                    {zoomArticle.category || 'সংবাদ'}
                  </span>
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
                  <p className="font-normal text-sm leading-[1.85] text-[color:var(--theme-text-body)] whitespace-pre-line text-justify">
                    {zoomFullBody || zoomArticle.excerpt}
                  </p>
                  {zoomLoading && (
                    <p className="text-xs text-[color:var(--theme-text-muted)]">
                      পূর্ণ সংবাদ লোড হচ্ছে…
                    </p>
                  )}
                </>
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

      {/* ৫. কালবেলা-স্টাইল হটস্পট রিডার মোডাল */}
      {activeHotspot && activeHotspot.page.pageImageUrl && (
        <div
          className="print:hidden fixed inset-0 z-[150] flex items-center justify-center bg-black/75 p-2.5 sm:p-5 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0"
            onClick={() => setActiveHotspot(null)}
            aria-hidden="true"
          />
          <article className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[color:var(--theme-text-body)] shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3 sm:px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setHotspotTab('image')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    hotspotTab === 'image'
                      ? 'bg-[#c8102e] text-white'
                      : 'border border-[var(--theme-card-border)] text-[color:var(--theme-text-title)]'
                  }`}
                >
                  <ImageIcon className="size-3.5" />
                  <span>ইমেজ ভিউ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHotspotTab('text')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    hotspotTab === 'text'
                      ? 'bg-[#065f46] text-white'
                      : 'border border-[var(--theme-card-border)] text-[color:var(--theme-text-title)]'
                  }`}
                >
                  <Type className="size-3.5" />
                  <span>টেক্সট ভিউ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveHotspot(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--theme-card-border)] px-2.5 py-1 text-xs font-bold text-[color:var(--theme-text-title)] cursor-pointer"
                >
                  <LayoutTemplate className="size-3.5" />
                  <span>ফুল পেজ ভিউ</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    void downloadHotspotClipping(
                      activeHotspot.page.pageImageUrl!,
                      activeHotspot.hotspot
                    )
                  }
                  style={{ color: '#ffffff' }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#065f46] hover:bg-[#064e3b] px-2.5 py-1 text-xs font-bold cursor-pointer"
                >
                  <Download className="size-3.5" />
                  <span>ডাউনলোড</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveHotspot(null)}
                  aria-label="বন্ধ করুন"
                  className="flex size-8 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[color:var(--theme-text-title)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-white text-slate-900">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5 text-xs font-bold">
                <span className="font-serif font-black text-lg text-[#c8102e]">{orgNameBn}</span>
                <span className="text-slate-600">
                  {selectedDate} · পাতা {toBnDigits(activeHotspot.page.pageNumber)}
                </span>
              </div>

              {hotspotTab === 'image' ? (
                <div className="space-y-4">
                  <CroppedHotspotImage
                    imageUrl={activeHotspot.page.pageImageUrl}
                    hotspot={activeHotspot.hotspot}
                  />

                  {continuedTarget && continuedTarget.page.pageImageUrl && (
                    <CroppedHotspotImage
                      imageUrl={continuedTarget.page.pageImageUrl}
                      hotspot={continuedTarget.hotspot}
                      label={`পাতা ${toBnDigits(continuedTarget.page.pageNumber)}-এ বাকি অংশ`}
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {activeHotspot.hotspot.category && (
                    <span className="text-xs font-bold text-[#c8102e]">
                      {activeHotspot.hotspot.category}
                    </span>
                  )}
                  <h2 className="font-serif text-xl sm:text-2xl font-black leading-snug text-slate-900">
                    {activeHotspot.hotspot.title}
                  </h2>
                  {activeHotspot.hotspot.author && (
                    <p className="text-xs font-bold text-slate-600">
                      প্রতিবেদক: {activeHotspot.hotspot.author}
                    </p>
                  )}
                  <p className="font-normal text-sm leading-[1.85] text-slate-800 whitespace-pre-line text-justify">
                    {hotspotFullBody ||
                      activeHotspot.hotspot.body ||
                      'এই সংবাদের বিস্তারিত টেক্সট এখনো যুক্ত করা হয়নি। ইমেজ ভিউ থেকে পড়ুন।'}
                  </p>
                  {hotspotLoading && (
                    <p className="text-xs text-slate-500">পূর্ণ সংবাদ লোড হচ্ছে…</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-4 py-2.5">
              {activeHotspot.hotspot.postId ? (
                <Link
                  href={`/post/${activeHotspot.hotspot.postId}`}
                  style={{ color: '#ffffff' }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b6e7d] hover:bg-[#085460] px-4 py-2 text-xs font-bold"
                >
                  <span>মূল ওয়েব পাতায় পড়ুন</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              ) : (
                <span className="text-[11px] font-semibold text-slate-500">
                  {activeHotspot.hotspot.title}
                </span>
              )}
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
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
