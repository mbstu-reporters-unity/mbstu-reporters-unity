'use client'

import React from 'react'
import { Newspaper, Sparkles, User } from 'lucide-react'
import {
  FREQUENCY_LABELS,
  formatEpaperMastheadDates,
  getTemplateMeta,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperHighlightColor,
  type EpaperPage,
  type EpaperTemplateId,
} from '@/lib/epaper'
import { toBnDigits } from '@/lib/calendar-engine'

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

export function EpaperBroadsheet({
  edition,
  page,
  orgNameBn = 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
  orgNameEn = "MBSTU Reporters' Unity",
  orgLogoUrl = '/logo.png',
  compact = false,
  onSelectArticle,
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn?: string
  orgNameEn?: string
  orgLogoUrl?: string
  compact?: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
}) {
  const activeTemplate: EpaperTemplateId = page.templateId || edition.templateId || 'kaler-kantho'
  const tpl = getTemplateMeta(activeTemplate)
  const dates = formatEpaperMastheadDates(edition.date)
  const isFrontPage = page.pageNumber === 1 || page.layout === 'front'
  const isDailyStar = activeTemplate === 'daily-star'
  const isMagazine = activeTemplate === 'magazine-color' || page.layout === 'feature'
  const isEditorial = page.layout === 'editorial'

  const leadItem = page.items.find((it) => it.span === 'lead') || null
  const boxItems = page.items.filter((it) => it.span === 'box')
  const regularItems = page.items.filter((it) => it.id !== leadItem?.id && it.span !== 'box')

  const wrapperCls = compact
    ? 'pointer-events-none select-none text-[7px] leading-[1.25] p-2'
    : 'text-[12px] sm:text-[13px] leading-[1.55] p-3 sm:p-5 md:p-6'

  return (
    <div
      style={{ backgroundColor: tpl.paperTintHex, color: '#111827' }}
      className={`w-full border border-slate-300 shadow-md font-sans ${wrapperCls}`}
    >
      {/* ==================== পাতার শীর্ষ ম্যাস্টহেড / ইনার হেডার ==================== */}
      {isFrontPage ? (
        <header
          style={{ backgroundColor: tpl.headerBgHex }}
          className="border-b-2 border-slate-900 pb-2 mb-3"
        >
          {/* প্রি-হেডার মেটা লাইন */}
          <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-300 pb-1 mb-1.5 text-[9px] sm:text-[11px] font-bold text-slate-700">
            <span>{edition.volumeLabel || 'বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ'}</span>
            <span>{dates.fullLineBn}</span>
            <span>
              {FREQUENCY_LABELS[edition.frequency]} • {edition.editionLabel} • মোট {toBnDigits(edition.pages.length)} পাতা
            </span>
          </div>

          {/* মূল সংবাদপত্র শিরোনাম */}
          <div className="flex items-center justify-between gap-2 py-1">
            {!compact && (
              <div className="hidden sm:block w-36 border border-slate-300 bg-slate-50 p-1.5 text-[10px] leading-snug text-slate-800">
                <p className="font-black text-[10px]" style={{ color: tpl.accentHex }}>
                  {FREQUENCY_LABELS[edition.frequency]} ই-পেপার
                </p>
                <p className="truncate font-semibold">{edition.editionLabel}</p>
                <p className="text-[9px] text-slate-500">সন্তোষ, টাঙ্গাইল-১৯০২</p>
              </div>
            )}

            <div className="flex-1 text-center">
              <div className="inline-flex items-center justify-center gap-1.5 sm:gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={orgLogoUrl || '/logo.png'}
                  alt=""
                  className={compact ? 'size-4 object-contain' : 'size-8 sm:size-11 object-contain'}
                />
                <h2
                  style={{ color: isDailyStar ? '#111827' : tpl.accentHex }}
                  className={
                    compact
                      ? 'font-serif text-[13px] font-black tracking-tight'
                      : 'font-serif text-xl sm:text-3xl md:text-4xl font-black tracking-tight'
                  }
                >
                  {isDailyStar ? orgNameEn : orgNameBn}
                </h2>
              </div>
              <p
                style={{ color: tpl.secondaryHex }}
                className={
                  compact
                    ? 'text-[6px] font-bold mt-0.5'
                    : 'text-[10px] sm:text-xs font-bold mt-0.5 tracking-wide'
                }
              >
                {edition.tagline || 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা'}
              </p>
            </div>

            {!compact && (
              <div className="hidden sm:block w-36 border border-slate-300 bg-slate-50 p-1.5 text-right text-[10px] leading-snug text-slate-800">
                <p className="font-black" style={{ color: tpl.secondaryHex }}>
                  {dates.weekdayBn}
                </p>
                <p className="font-semibold">{dates.gregorianBn}</p>
                <p className="text-[9px] text-slate-600">{dates.bengaliBn}</p>
              </div>
            )}
          </div>
        </header>
      ) : (
        <header className="mb-3">
          {isMagazine ? (
            <div
              style={{
                background: `linear-gradient(90deg, ${tpl.accentHex} 0%, ${tpl.secondaryHex} 100%)`,
              }}
              className={`hero-daylight-dark-surface flex items-center justify-between text-white ${
                compact ? 'px-1.5 py-0.5' : 'px-3 py-2'
              }`}
            >
              <span className="font-serif font-black tracking-wide">
                {page.sectionTitle}
              </span>
              <span className="font-bold opacity-95">
                {orgNameBn} • পাতা {toBnDigits(page.pageNumber)}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5 text-[10px] sm:text-xs font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <span
                  style={{ backgroundColor: tpl.accentHex }}
                  className="hero-daylight-dark-surface px-2 py-0.5 text-white font-black"
                >
                  {toBnDigits(page.pageNumber)}
                </span>
                <span className="font-serif text-sm sm:text-base font-black" style={{ color: tpl.accentHex }}>
                  {page.sectionTitle}
                </span>
              </span>
              <span className="hidden sm:inline text-slate-600">
                {dates.gregorianBn} • {dates.bengaliBn}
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
        <div className="space-y-3 sm:space-y-4">
          {/* ১. লিড নিউজ + সাইড বক্স (প্রথম বা বড় পাতার উপরের অংশ) */}
          {(leadItem || boxItems.length > 0) && (
            <div
              className={`grid gap-3 border-b border-slate-300 pb-3 ${
                leadItem && boxItems.length > 0
                  ? 'grid-cols-1 md:grid-cols-12'
                  : 'grid-cols-1'
              }`}
            >
              {leadItem && (
                <article
                  onClick={() => onSelectArticle?.(leadItem)}
                  className={`${
                    boxItems.length > 0 ? 'md:col-span-8 md:border-r md:border-slate-300 md:pr-3' : ''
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
                    className={
                      compact
                        ? 'font-serif text-[10px] font-black leading-tight mb-1'
                        : 'font-serif text-lg sm:text-2xl md:text-[26px] font-black leading-[1.22] mb-1.5'
                    }
                  >
                    {leadItem.title}
                  </h3>
                  {leadItem.subtitle && !compact && (
                    <p className="text-xs sm:text-sm font-bold text-slate-700 mb-1.5 leading-snug">
                      {leadItem.subtitle}
                    </p>
                  )}

                  {leadItem.imageUrl && (
                    <figure className="mb-2 border border-slate-200 bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leadItem.imageUrl}
                        alt={leadItem.title}
                        className={compact ? 'w-full h-14 object-cover' : 'w-full max-h-64 object-cover'}
                      />
                      {leadItem.imageCaption && !compact && (
                        <figcaption className="px-2 py-1 text-[10px] text-slate-600 bg-slate-50 border-t border-slate-200">
                          {leadItem.imageCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {!compact && (
                    <div className="sm:columns-2 gap-4 text-justify text-[12px] sm:text-[13px] leading-[1.6] text-slate-800">
                      {leadItem.author && (
                        <p className="font-bold text-[11px] text-slate-600 mb-1 inline-flex items-center gap-1">
                          <User className="size-3" />
                          <span>{leadItem.author} ▸</span>
                        </p>
                      )}
                      <p className="whitespace-pre-line">{leadItem.excerpt}</p>
                    </div>
                  )}
                </article>
              )}

              {boxItems.length > 0 && (
                <div className={`${leadItem ? 'md:col-span-4' : ''} space-y-2.5`}>
                  {boxItems.map((box) => (
                    <article
                      key={box.id}
                      onClick={() => onSelectArticle?.(box)}
                      className={`border p-2.5 ${highlightBoxClasses(box.highlightColor)} ${
                        onSelectArticle ? 'cursor-pointer hover:opacity-95 transition' : ''
                      }`}
                    >
                      {box.category && (
                        <p className="text-[9px] font-black uppercase tracking-wider opacity-80 mb-0.5 flex items-center gap-1">
                          <Sparkles className="size-2.5" />
                          <span>{box.category}</span>
                        </p>
                      )}
                      <h4
                        className={
                          compact
                            ? 'font-serif text-[8px] font-black leading-tight'
                            : 'font-serif text-sm sm:text-base font-black leading-snug mb-1'
                        }
                      >
                        {box.title}
                      </h4>
                      {box.imageUrl && !compact && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={box.imageUrl}
                          alt={box.title}
                          className="w-full h-28 object-cover border border-black/10 my-1.5"
                        />
                      )}
                      {!compact && (
                        <p className="text-[11.5px] leading-[1.55] text-justify whitespace-pre-line opacity-95">
                          {box.excerpt}
                        </p>
                      )}
                      {box.author && !compact && (
                        <p className="mt-1.5 text-[10px] font-bold opacity-80">— {box.author}</p>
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
                isEditorial
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
              }`}
            >
              {regularItems.map((item) => {
                const isWide = item.span === 'wide'
                return (
                  <article
                    key={item.id}
                    onClick={() => onSelectArticle?.(item)}
                    className={`border-b sm:border-b-0 sm:border-r border-slate-200 pb-2.5 sm:pb-0 sm:pr-2.5 last:border-0 ${
                      isWide ? 'sm:col-span-2' : ''
                    } ${onSelectArticle ? 'cursor-pointer hover:bg-amber-50/40 transition p-1 -m-1' : ''}`}
                  >
                    {item.category && !compact && (
                      <span
                        style={{ color: tpl.secondaryHex }}
                        className="block text-[10px] font-black mb-0.5"
                      >
                        ▪ {item.category}
                      </span>
                    )}
                    <h4
                      style={{ color: getHeadlineColor(activeTemplate, false, false) }}
                      className={
                        compact
                          ? 'font-serif text-[7.5px] font-bold leading-tight'
                          : `${
                              isWide ? 'text-base sm:text-lg' : 'text-sm sm:text-[15px]'
                            } font-serif font-black leading-[1.3] mb-1`
                      }
                    >
                      {item.title}
                    </h4>

                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className={
                          compact
                            ? 'w-full h-7 object-cover my-0.5'
                            : `w-full ${isWide ? 'h-40' : 'h-32'} object-cover border border-slate-200 mb-1.5`
                        }
                      />
                    )}

                    {!compact && (
                      <>
                        {item.author && (
                          <p className="text-[10px] font-bold text-slate-600 mb-0.5">
                            {item.author}
                          </p>
                        )}
                        <p
                          className={`text-justify text-[11.5px] sm:text-[12px] leading-[1.55] text-slate-800 whitespace-pre-line ${
                            isWide ? 'sm:columns-2 gap-3' : ''
                          }`}
                        >
                          {item.excerpt}
                        </p>
                      </>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== পাতার নিচের ফুটার লাইন ==================== */}
      {!compact && (
        <footer className="mt-4 pt-2 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600">
          <span>
            {orgNameBn} ({orgNameEn}) • {FREQUENCY_LABELS[edition.frequency]} ই-পেপার
          </span>
          <span>
            পাতা {toBnDigits(page.pageNumber)} / {toBnDigits(edition.pages.length)} · বিস্তারিত পড়তে যেকোনো খবরে টাচ করুন
          </span>
        </footer>
      )}
    </div>
  )
}
