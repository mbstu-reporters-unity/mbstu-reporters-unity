'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Clock, Newspaper, Sparkles, User } from 'lucide-react'
import {
  FREQUENCY_LABELS,
  formatEpaperMastheadDates,
  getEpaperCornerInfo,
  getTemplateMeta,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperHighlightColor,
  type EpaperPage,
  type EpaperTemplateId,
} from '@/lib/epaper'
import { toBnDigits } from '@/lib/calendar-engine'

const BROADSHEET_BASE_WIDTH = 820

function highlightBoxClasses(color?: EpaperHighlightColor): string {
  switch (color) {
    case 'sky':
      return 'bg-[#eef6ff] border-[#7dd3fc] text-[#0c4a6e]'
    case 'amber':
      return 'bg-[#fffbeb] border-[#fcd34d] text-[#78350f]'
    case 'rose':
      return 'bg-[#fff1f2] border-[#fda4af] text-[#881337]'
    case 'emerald':
      return 'bg-[#ecfdf5] border-[#6ee7b7] text-[#064e3b]'
    default:
      return 'bg-[#f8fafc] border-[#cbd5e1] text-[#0f172a]'
  }
}

function getHeadlineColor(templateId: EpaperTemplateId, isLead: boolean, isBox: boolean): string {
  if (isBox) return 'inherit'
  if (templateId === 'kaler-kantho') return isLead ? '#b91c1c' : '#0f172a'
  if (templateId === 'amar-desh') return isLead ? '#c8102e' : '#064e3b'
  if (templateId === 'jugantor') return isLead ? '#0f172a' : '#1e293b'
  if (templateId === 'magazine-color') return isLead ? '#9d174d' : '#4c1d95'
  return '#111827'
}

function BroadsheetPaperInner({
  edition,
  page,
  orgNameBn,
  orgNameEn,
  orgLogoUrl,
  isMobileReader,
  onSelectArticle,
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn: string
  orgNameEn: string
  orgLogoUrl: string
  isMobileReader: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
}) {
  const activeTemplate: EpaperTemplateId = page.templateId || edition.templateId || 'kaler-kantho'
  const tpl = getTemplateMeta(activeTemplate)
  const dates = formatEpaperMastheadDates(edition.date)
  const corner = useMemo(() => getEpaperCornerInfo(edition.date), [edition.date])
  const isFrontPage = page.pageNumber === 1 || page.layout === 'front'
  const isBackPage = page.layout === 'back' || page.pageNumber === edition.pages.length
  const isDailyStar = activeTemplate === 'daily-star'
  const isMagazine = activeTemplate === 'magazine-color' || page.layout === 'feature'
  const isEditorial = page.layout === 'editorial'

  const leadItem = page.items.find((it) => it.span === 'lead') || null
  const boxItems = page.items.filter((it) => it.span === 'box')
  const regularItems = page.items.filter((it) => it.id !== leadItem?.id && it.span !== 'box')

  const otherPagesIndex = edition.pages.filter((p) => p.pageNumber !== 1).slice(0, 6)

  return (
    <div
      style={{ backgroundColor: tpl.paperTintHex, color: '#111827' }}
      className={`w-full border border-slate-400 shadow-md font-sans print:shadow-none print:border-slate-300 ${
        isMobileReader
          ? 'text-[13px] leading-[1.6] p-3.5 sm:p-5'
          : 'text-[12.5px] leading-[1.52] p-5'
      }`}
    >
      {/* ==================== পাতার শীর্ষ ম্যাস্টহেড / ইনার হেডার ==================== */}
      {isFrontPage ? (
        <header
          style={{ backgroundColor: tpl.headerBgHex }}
          className="border-b-2 border-slate-900 pb-2.5 mb-3"
        >
          {/* প্রি-হেডার মেটা লাইন */}
          <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-300 pb-1 mb-2 text-[10.5px] font-bold text-slate-700">
            <span>{edition.volumeLabel || 'বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ'}</span>
            <span>{dates.fullLineBn}</span>
            <span>
              {FREQUENCY_LABELS[edition.frequency]} • {edition.editionLabel} • {toBnDigits(edition.pages.length)} পাতা
            </span>
          </div>

          {/* মূল সংবাদপত্র শিরোনাম (পাশে কানের বক্সসহ) */}
          <div className="flex items-center justify-between gap-3 py-0.5">
            <div className="w-40 shrink-0 border border-slate-300 bg-slate-50 p-1.5 text-[10px] leading-snug text-slate-800 hidden sm:block">
              <p className="font-black" style={{ color: tpl.accentHex }}>
                {FREQUENCY_LABELS[edition.frequency]} ই-পেপার
              </p>
              <p className="truncate font-semibold">{edition.editionLabel}</p>
              <p className="text-[9.5px] text-slate-600">সন্তোষ, টাঙ্গাইল-১৯০২</p>
            </div>

            <div className="flex-1 text-center">
              <div className="inline-flex items-center justify-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={orgLogoUrl || '/logo.png'}
                  alt=""
                  className="size-10 object-contain shrink-0"
                />
                <h2
                  style={{ color: isDailyStar ? '#111827' : tpl.accentHex }}
                  className="font-serif text-2xl sm:text-4xl font-black tracking-tight leading-none"
                >
                  {isDailyStar ? orgNameEn : orgNameBn}
                </h2>
              </div>
              <p
                style={{ color: tpl.secondaryHex }}
                className="text-[11px] font-bold mt-1 tracking-wide"
              >
                {edition.tagline || 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা'}
              </p>
            </div>

            <div className="w-40 shrink-0 border border-slate-300 bg-slate-50 p-1.5 text-right text-[10px] leading-snug text-slate-800 hidden sm:block">
              <p className="font-black" style={{ color: tpl.secondaryHex }}>
                {dates.weekdayBn}
              </p>
              <p className="font-semibold">{dates.gregorianBn}</p>
              <p className="text-[9.5px] text-slate-600">{dates.bengaliBn}</p>
            </div>
          </div>
        </header>
      ) : (
        <header className="mb-3">
          {isMagazine ? (
            <div
              style={{
                background: `linear-gradient(90deg, ${tpl.accentHex} 0%, ${tpl.secondaryHex} 100%)`,
              }}
              className="hero-daylight-dark-surface flex flex-wrap items-center justify-between gap-2 text-white px-3 py-2"
            >
              <span className="font-serif text-base font-black tracking-wide">
                {page.sectionTitle}
              </span>
              <span className="text-[11px] font-semibold opacity-95">
                {dates.weekdayBn} • {dates.gregorianBn} • {dates.bengaliBn}
              </span>
              <span className="text-xs font-bold">
                {orgNameBn} • পাতা {toBnDigits(page.pageNumber)}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-900 pb-1.5 text-xs font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <span
                  style={{ backgroundColor: tpl.accentHex }}
                  className="hero-daylight-dark-surface px-2 py-0.5 text-white font-black"
                >
                  {toBnDigits(page.pageNumber)}
                </span>
                <span className="font-serif text-base font-black" style={{ color: tpl.accentHex }}>
                  {page.sectionTitle}
                </span>
              </span>
              <span className="text-[11px] text-slate-600">
                {dates.weekdayBn} • {dates.gregorianBn} • {dates.bengaliBn}
              </span>
              <span className="font-serif font-black text-slate-900">
                {isDailyStar ? orgNameEn : orgNameBn}
              </span>
            </div>
          )}
        </header>
      )}

      {/* ==================== পাতার মূল ব্রডশিট গ্রিড ==================== */}
      {page.items.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-300 text-slate-500">
          <Newspaper className="size-8 mx-auto mb-2 opacity-40" />
          <p className="font-bold">এই পাতায় এখনো কোনো সংবাদ যুক্ত করা হয়নি।</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* ১. লিড নিউজ + সাইড বক্স */}
          {(leadItem || boxItems.length > 0) && (
            <div
              className={`grid gap-3 border-b border-slate-300 pb-3 ${
                leadItem && boxItems.length > 0
                  ? isMobileReader
                    ? 'grid-cols-1 md:grid-cols-12'
                    : 'grid-cols-12'
                  : 'grid-cols-1'
              }`}
            >
              {leadItem && (
                <article
                  onClick={() => onSelectArticle?.(leadItem)}
                  className={`print:break-inside-avoid ${
                    boxItems.length > 0
                      ? isMobileReader
                        ? 'md:col-span-8 md:border-r md:border-slate-300 md:pr-3'
                        : 'col-span-8 border-r border-slate-300 pr-3'
                      : ''
                  } ${onSelectArticle ? 'cursor-pointer hover:bg-amber-50/40 transition p-1 -m-1' : ''}`}
                >
                  {leadItem.category && (
                    <span
                      style={{ color: tpl.accentHex }}
                      className="inline-block text-[10px] font-black uppercase tracking-wider mb-0.5"
                    >
                      ■ {leadItem.category}
                    </span>
                  )}
                  <h3
                    style={{ color: getHeadlineColor(activeTemplate, true, false) }}
                    className="font-serif text-[22px] sm:text-[26px] font-black leading-[1.2] mb-1.5"
                  >
                    {leadItem.title}
                  </h3>
                  {leadItem.subtitle && (
                    <p className="text-[13px] font-bold text-slate-700 mb-1.5 leading-snug">
                      {leadItem.subtitle}
                    </p>
                  )}

                  {leadItem.imageUrl && (
                    <figure className="mb-2 border border-slate-200 bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leadItem.imageUrl}
                        alt={leadItem.title}
                        className="w-full max-h-60 object-cover"
                      />
                      {leadItem.imageCaption && (
                        <figcaption className="px-2 py-1 text-[10px] text-slate-600 bg-slate-50 border-t border-slate-200">
                          {leadItem.imageCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  <div
                    className={`${
                      isMobileReader ? 'sm:columns-2' : 'columns-2'
                    } gap-4 text-justify text-[12px] leading-[1.55] text-slate-800`}
                  >
                    {leadItem.author && (
                      <p className="font-bold text-[10.5px] text-slate-600 mb-1 inline-flex items-center gap-1">
                        <User className="size-3" />
                        <span>{leadItem.author} ▸</span>
                      </p>
                    )}
                    <p className="whitespace-pre-line">
                      {leadItem.excerpt}{' '}
                      {onSelectArticle && (
                        <span style={{ color: tpl.accentHex }} className="font-black text-[11px]">
                          ▸ বিস্তারিত
                        </span>
                      )}
                    </p>
                  </div>
                </article>
              )}

              {boxItems.length > 0 && (
                <div
                  className={`${
                    leadItem ? (isMobileReader ? 'md:col-span-4' : 'col-span-4') : ''
                  } space-y-2.5`}
                >
                  {boxItems.map((box) => (
                    <article
                      key={box.id}
                      onClick={() => onSelectArticle?.(box)}
                      className={`print:break-inside-avoid border p-2.5 ${highlightBoxClasses(
                        box.highlightColor
                      )} ${onSelectArticle ? 'cursor-pointer hover:opacity-95 transition' : ''}`}
                    >
                      {box.category && (
                        <p className="text-[9.5px] font-black uppercase tracking-wider opacity-80 mb-0.5 flex items-center gap-1">
                          <Sparkles className="size-2.5" />
                          <span>{box.category}</span>
                        </p>
                      )}
                      <h4 className="font-serif text-[15px] font-black leading-snug mb-1">
                        {box.title}
                      </h4>
                      {box.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={box.imageUrl}
                          alt={box.title}
                          className="w-full h-24 object-cover border border-black/10 my-1.5"
                        />
                      )}
                      <p className="text-[11.5px] leading-[1.5] text-justify whitespace-pre-line opacity-95">
                        {box.excerpt}{' '}
                        {onSelectArticle && (
                          <span className="font-black underline text-[10.5px]">▸ বিস্তারিত</span>
                        )}
                      </p>
                      {box.author && (
                        <p className="mt-1 text-[10px] font-bold opacity-80">— {box.author}</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ২. অন্যান্য কলামের সংবাদ গ্রিড */}
          {regularItems.length > 0 && (
            <div
              className={`grid gap-3 ${
                isMobileReader
                  ? isEditorial
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
                  : isEditorial
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
              }`}
            >
              {regularItems.map((item) => {
                const isWide = item.span === 'wide'
                return (
                  <article
                    key={item.id}
                    onClick={() => onSelectArticle?.(item)}
                    className={`print:break-inside-avoid border-b sm:border-b-0 sm:border-r border-slate-200 pb-2.5 sm:pb-0 sm:pr-2.5 last:border-0 ${
                      isWide ? (isMobileReader ? 'sm:col-span-2' : 'col-span-2') : ''
                    } ${onSelectArticle ? 'cursor-pointer hover:bg-amber-50/40 transition p-1 -m-1' : ''}`}
                  >
                    {item.category && (
                      <span
                        style={{ color: tpl.secondaryHex }}
                        className="block text-[10px] font-black mb-0.5"
                      >
                        ▪ {item.category}
                      </span>
                    )}
                    <h4
                      style={{ color: getHeadlineColor(activeTemplate, false, false) }}
                      className={`${
                        isWide ? 'text-[17px]' : 'text-[14.5px]'
                      } font-serif font-black leading-[1.28] mb-1`}
                    >
                      {item.title}
                    </h4>

                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className={`w-full ${
                          isWide ? 'h-36' : 'h-28'
                        } object-cover border border-slate-200 mb-1.5`}
                      />
                    )}

                    {item.author && (
                      <p className="text-[10px] font-bold text-slate-600 mb-0.5">{item.author}</p>
                    )}
                    <p
                      className={`text-justify text-[11.5px] leading-[1.52] text-slate-800 whitespace-pre-line ${
                        isWide ? (isMobileReader ? 'sm:columns-2 gap-3' : 'columns-2 gap-3') : ''
                      }`}
                    >
                      {item.excerpt}{' '}
                      {onSelectArticle && (
                        <span style={{ color: tpl.accentHex }} className="font-black text-[10.5px]">
                          ▸ বিস্তারিত
                        </span>
                      )}
                    </p>
                  </article>
                )
              })}
            </div>
          )}

          {/* ৩. প্রথম ও শেষ পাতার নিচে আসল পত্রিকার মতো কোণার তথ্য বক্স */}
          {(isFrontPage || isBackPage) && (
            <div
              className={`print:break-inside-avoid grid gap-2.5 pt-2 border-t border-slate-300 ${
                isMobileReader ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-3'
              }`}
            >
              {/* নামাজের সময়সূচি বক্স (আমার দেশ / কালের কণ্ঠের মতো) */}
              <div className="border border-emerald-700/40 bg-emerald-50/70 p-2 text-[10.5px]">
                <p
                  style={{ backgroundColor: '#065f46' }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1.5 text-[10px]"
                >
                  নামাজের সময়সূচি (সন্তোষ, টাঙ্গাইল)
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-bold text-slate-800">
                  {corner.prayerTimes.map((pt) => (
                    <div key={pt.label} className="flex justify-between border-b border-emerald-200/70 py-0.5">
                      <span>{pt.label}</span>
                      <span className="text-emerald-900">{pt.time}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-b border-emerald-200/70 py-0.5">
                    <span>সূর্যোদয়</span>
                    <span className="text-amber-800">{corner.sunrise}</span>
                  </div>
                </div>
              </div>

              {/* ভেতরের পাতার সূচিপত্র */}
              <div className="border border-slate-300 bg-slate-50 p-2 text-[10.5px]">
                <p
                  style={{ backgroundColor: tpl.accentHex }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1.5 text-[10px]"
                >
                  ভেতরের পাতায় কী থাকছে
                </p>
                <ul className="space-y-0.5 font-bold text-slate-800">
                  {otherPagesIndex.map((pg) => (
                    <li key={pg.id} className="flex justify-between gap-1 truncate border-b border-slate-200/70 pb-0.5 last:border-0">
                      <span className="truncate">{pg.sectionTitle}</span>
                      <span style={{ color: tpl.accentHex }} className="shrink-0">
                        পাতা {toBnDigits(pg.pageNumber)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* সম্পাদকীয় ও পোর্টাল পরিচিতি কোণা */}
              <div className="border border-slate-300 bg-amber-50/50 p-2 text-[10px] flex flex-col justify-between text-slate-800">
                <div>
                  <p className="font-black text-[11px] flex items-center gap-1" style={{ color: tpl.secondaryHex }}>
                    <Clock className="size-3" />
                    <span>{orgNameBn}</span>
                  </p>
                  <p className="mt-1 leading-snug text-slate-700">
                    মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ক্যাম্পাস সাংবাদিকদের ডিজিটাল সংস্করণ।
                  </p>
                </div>
                <p className="mt-1.5 pt-1 border-t border-amber-200 font-bold text-slate-700">
                  ওয়েব: mbsturu.me · কক্ষ ২১৪, মাভাবিপ্রবি
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== পাতার নিচের ফুটার লাইন ==================== */}
      <footer className="mt-3 pt-2 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600">
        <span>
          {orgNameBn} ({orgNameEn}) • {FREQUENCY_LABELS[edition.frequency]} ই-পেপার
        </span>
        <span>
          পাতা {toBnDigits(page.pageNumber)} / {toBnDigits(edition.pages.length)} · বিস্তারিত পড়তে যেকোনো খবরে টাচ করুন
        </span>
      </footer>
    </div>
  )
}

export function EpaperBroadsheet({
  edition,
  page,
  orgNameBn = 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
  orgNameEn = "MBSTU Reporters' Unity",
  orgLogoUrl = '/logo.png',
  compact = false,
  readMode = 'broadsheet',
  onSelectArticle,
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn?: string
  orgNameEn?: string
  orgLogoUrl?: string
  compact?: boolean
  readMode?: 'broadsheet' | 'reader'
  onSelectArticle?: (item: EpaperArticleItem) => void
}) {
  const outerRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState<number>(1)
  const [scaledHeight, setScaledHeight] = useState<number | null>(null)

  const shouldScale = compact || readMode === 'broadsheet'

  useEffect(() => {
    if (!shouldScale) {
      setScale(1)
      setScaledHeight(null)
      return
    }

    const recalc = () => {
      const outer = outerRef.current
      const sheet = sheetRef.current
      if (!outer || !sheet) return

      const availableWidth = outer.clientWidth
      if (!availableWidth) return

      const nextScale = compact
        ? availableWidth / BROADSHEET_BASE_WIDTH
        : Math.min(1, availableWidth / BROADSHEET_BASE_WIDTH)

      setScale(nextScale)
      const naturalH = sheet.offsetHeight
      if (naturalH > 0) {
        setScaledHeight(Math.ceil(naturalH * nextScale))
      }
    }

    recalc()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recalc) : null
    if (ro && outerRef.current) ro.observe(outerRef.current)
    if (ro && sheetRef.current) ro.observe(sheetRef.current)
    window.addEventListener('resize', recalc)

    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', recalc)
    }
  }, [shouldScale, compact, page.id, page.items.length, edition.templateId])

  if (!shouldScale) {
    return (
      <BroadsheetPaperInner
        edition={edition}
        page={page}
        orgNameBn={orgNameBn}
        orgNameEn={orgNameEn}
        orgLogoUrl={orgLogoUrl}
        isMobileReader
        onSelectArticle={onSelectArticle}
      />
    )
  }

  return (
    <div
      ref={outerRef}
      style={scaledHeight ? { height: `${scaledHeight}px` } : undefined}
      className="relative w-full overflow-hidden print:!h-auto print:overflow-visible"
    >
      <div
        ref={sheetRef}
        style={{
          width: `${BROADSHEET_BASE_WIDTH}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="print:!w-full print:!transform-none"
      >
        <BroadsheetPaperInner
          edition={edition}
          page={page}
          orgNameBn={orgNameBn}
          orgNameEn={orgNameEn}
          orgLogoUrl={orgLogoUrl}
          isMobileReader={false}
          onSelectArticle={compact ? undefined : onSelectArticle}
        />
      </div>
    </div>
  )
}

export function EpaperPageThumbnail({
  edition,
  page,
  orgNameBn = 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
  orgNameEn = "MBSTU Reporters' Unity",
  orgLogoUrl = '/logo.png',
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn?: string
  orgNameEn?: string
  orgLogoUrl?: string
}) {
  return (
    <div className="pointer-events-none select-none w-full overflow-hidden bg-white">
      <EpaperBroadsheet
        edition={edition}
        page={page}
        orgNameBn={orgNameBn}
        orgNameEn={orgNameEn}
        orgLogoUrl={orgLogoUrl}
        compact
      />
    </div>
  )
}
