'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Clock, Newspaper, Quote } from 'lucide-react'
import {
  formatEpaperMastheadDates,
  getEpaperCornerInfo,
  getTemplateMeta,
  packItemsIntoGrid,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperHighlightColor,
  type EpaperHotspot,
  type EpaperPage,
  type EpaperTemplateId,
} from '@/lib/epaper'
import { toBnDigits } from '@/lib/calendar-engine'

const BROADSHEET_BASE_WIDTH = 1120
const SERIF_STACK = "'Noto Serif Bengali', 'SolaimanLipi', Georgia, serif"

function isDarkHexColor(hex?: string | null): boolean {
  if (!hex || !hex.startsWith('#')) return false
  const clean = hex.slice(1)
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  if (full.length !== 6) return false
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance < 0.52
}

function parseJumpPageNumber(item: EpaperArticleItem): number | null {
  if (item.jumpTargetPage && item.jumpTargetPage > 0) return item.jumpTargetPage
  if (!item.jumpNote) return null
  const bnToEn = item.jumpNote.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
  const m = bnToEn.match(/(\d+)/)
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) && n > 0 ? n : null
}

function getFirstBengaliGrapheme(text: string): [string, string] {
  if (!text) return ['', '']
  const m = text.match(
    /^([\u0980-\u09FF][\u09BC]?(\u09CD[\u0980-\u09FF][\u09BC]?)*[\u09BE-\u09CD\u09D7]?)/
  )
  if (m && m[1]) {
    return [m[1], text.slice(m[1].length)]
  }
  return [text.charAt(0), text.slice(1)]
}

function highlightBoxClasses(color?: EpaperHighlightColor, templateId?: EpaperTemplateId): string {
  switch (color) {
    case 'sky':
      return templateId === 'jugantor'
        ? 'bg-[#e0f2fe] border-[#0284c7] text-[#0c4a6e]'
        : 'bg-[#eff6ff] border-[#3b82f6] text-[#1A1A1A]'
    case 'amber':
      return templateId === 'ittefaq'
        ? 'bg-[#fef9c3]/90 border-[#b45309] text-[#451a03]'
        : 'bg-[#FFFBEB] border-[#d97706] text-[#451a03]'
    case 'rose':
      return 'bg-[#FFF1F2] border-[#e11d48] text-[#881337]'
    case 'emerald':
      return templateId === 'amar-desh'
        ? 'bg-[#ECFDF5] border-[#065f46] text-[#064e3b]'
        : 'bg-[#ECFDF5] border-[#059669] text-[#064e3b]'
    case 'slate':
      return 'bg-[#F1F5F9] border-[#475569] text-[#0f172a]'
    default:
      return 'bg-white border-slate-300 text-[#1A1A1A]'
  }
}

function getHeadlineColor(
  templateId: EpaperTemplateId,
  span: EpaperArticleItem['span'],
  isBox: boolean
): string {
  if (isBox) return 'inherit'
  const isLead = span === 'lead'
  const isSecond = span === 'second-lead'
  if (templateId === 'prothom-alo') return isLead ? '#1A1A1A' : isSecond ? '#d91e2b' : '#1A1A1A'
  if (templateId === 'jugantor') return isLead ? '#0f172a' : isSecond ? '#dc2626' : '#111827'
  if (templateId === 'ittefaq') return isLead ? '#002b49' : isSecond ? '#b45309' : '#002b49'
  if (templateId === 'amar-desh') return isLead ? '#c8102e' : isSecond ? '#065f46' : '#1A1A1A'
  if (templateId === 'kaler-kantho') return isLead ? '#1A1A1A' : isSecond ? '#b91c1c' : '#1A1A1A'
  if (templateId === 'magazine-color') return isLead ? '#9d174d' : '#4c1d95'
  return '#1A1A1A'
}

function buildTitleBoxStyle(
  item: EpaperArticleItem,
  defaultColor: string
): React.CSSProperties {
  const hasBg = Boolean(item.titleBgColor && item.titleBgColor !== 'transparent')
  const resolvedTextColor =
    item.titleTextColor ||
    (hasBg ? (isDarkHexColor(item.titleBgColor) ? '#ffffff' : '#1A1A1A') : defaultColor)

  return {
    fontFamily: SERIF_STACK,
    color: resolvedTextColor,
    fontSize: item.titleFontSizePx ? `${item.titleFontSizePx}px` : undefined,
    backgroundColor: hasBg ? item.titleBgColor || undefined : undefined,
    padding: hasBg ? '4px 8px' : undefined,
    borderRadius: hasBg ? '3px' : undefined,
    display: hasBg ? 'inline-block' : undefined,
    width: hasBg ? '100%' : undefined,
  }
}

function getImageAlignClass(align?: EpaperArticleItem['imageAlign']): string {
  if (align === 'left') return 'mr-auto'
  if (align === 'right') return 'ml-auto'
  return 'mx-auto'
}

function hasGridCollision(items: EpaperArticleItem[]): boolean {
  const occupied = new Set<string>()
  for (const it of items) {
    if (!it.gridColStart || !it.gridRowStart) return true
    const cs = it.gridColStart
    const cspan = it.gridColSpan || 2
    const rs = it.gridRowStart
    const rspan = it.gridRowSpan || 1
    for (let r = rs; r < rs + rspan; r++) {
      for (let c = cs; c < cs + cspan; c++) {
        const key = `${r}-${c}`
        if (occupied.has(key)) return true
        occupied.add(key)
      }
    }
  }
  return false
}

function renderMasthead(
  activeTemplate: EpaperTemplateId,
  edition: EpaperEdition,
  orgNameBn: string,
  orgLogoUrl: string,
  dates: ReturnType<typeof formatEpaperMastheadDates>,
  isMobileReader: boolean,
  onJumpToPage?: (pageIdx: number) => void
) {
  const tpl = getTemplateMeta(activeTemplate)
  const isJugantor = activeTemplate === 'jugantor'
  const isIttefaq = activeTemplate === 'ittefaq'
  const isAmarDesh = activeTemplate === 'amar-desh'
  const isKalerKantho = activeTemplate === 'kaler-kantho'

  const ownTagline = edition.tagline || 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা'

  const skyboxEntries = edition.pages
    .filter((pg) => pg.pageNumber > 1 && pg.items.length > 0)
    .slice(0, 4)
    .map((pg) => {
      const withImg = pg.items.find((it) => Boolean(it.imageUrl)) || pg.items[0]
      return { page: pg, item: withImg }
    })

  return (
    <header
      style={{ backgroundColor: tpl.headerBgHex }}
      className={`pb-2 mb-2.5 ${
        isIttefaq
          ? 'border-b-[4px] border-double border-[#002b49]'
          : 'border-b-[3px] border-double border-slate-900'
      }`}
    >
      {isAmarDesh && (
        <div className="h-1.5 w-full mb-1.5 flex">
          <div className="flex-1 bg-[#065f46]" />
          <div className="w-28 bg-[#c8102e]" />
          <div className="flex-1 bg-[#065f46]" />
        </div>
      )}

      {isJugantor && (
        <div className="bg-[#0f172a] text-white px-3 py-1 mb-1.5 flex items-center justify-between text-[10px] font-bold">
          <span className="text-rose-300 truncate">{ownTagline}</span>
          <span className="hidden sm:inline">{dates.fullLineBn}</span>
          <span className="bg-red-600 px-1.5 py-0.2 rounded-xs shrink-0">
            {edition.editionLabel || 'আজকের সংখ্যা'}
          </span>
        </div>
      )}

      {isIttefaq && (
        <div className="border-b border-[#002b49] pb-0.5 mb-1.5 flex items-center justify-between text-[10px] font-bold text-[#002b49]">
          <span>প্রকাশক: {orgNameBn}</span>
          <span className="hidden sm:inline">{ownTagline}</span>
          <span>{dates.fullLineBn}</span>
        </div>
      )}

      <div className="flex items-stretch justify-between gap-3 py-1">
        <div
          className={`w-48 shrink-0 text-[10.5px] leading-snug flex-col justify-between ${
            isMobileReader ? 'hidden sm:flex' : 'flex'
          } ${
            isJugantor
              ? 'border-2 border-red-600 rounded-lg p-2 bg-white'
              : isIttefaq
                ? 'border border-[#002b49] bg-[#faf8f2] p-2'
                : 'border border-slate-500 bg-white/80'
          }`}
        >
          <div
            style={{ backgroundColor: tpl.accentHex }}
            className="hero-daylight-dark-surface text-white px-2 py-0.5 font-bold text-[9.5px] tracking-wide"
          >
            {edition.editionLabel || 'দৈনিক সংস্করণ'}
          </div>
          <div className="px-2.5 py-1">
            <p className="font-bold text-slate-800">{edition.volumeLabel || 'বর্ষ ১ • সংখ্যা ১'}</p>
            <p className="text-[10px] text-slate-600 mt-0.5">সন্তোষ, টাঙ্গাইল-১৯০২</p>
          </div>
          <div className="text-[9.5px] font-semibold text-slate-600 bg-slate-100 border-t border-slate-300 px-2 py-0.5">
            অনলাইন সংস্করণ
          </div>
        </div>

        <div className="flex-1 text-center flex flex-col items-center justify-center px-2">
          <p
            style={{ color: isKalerKantho ? '#b91c1c' : isJugantor ? '#0f172a' : undefined }}
            className={`text-[11px] font-bold tracking-wide mb-1 ${
              isKalerKantho ? 'border-b-2 border-[#b91c1c] pb-0.5 font-black' : 'text-slate-700'
            }`}
          >
            {ownTagline}
          </p>

          <div className="inline-flex items-center justify-center gap-2.5 my-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={orgLogoUrl || '/logo.png'}
              alt=""
              className={`${isMobileReader ? 'size-9 sm:size-11' : 'size-12'} object-contain shrink-0`}
            />
            <h1
              style={{
                fontFamily: SERIF_STACK,
                color: isIttefaq ? '#002b49' : isJugantor ? '#0f172a' : '#1A1A1A',
              }}
              className={`font-black tracking-tight leading-none ${
                isMobileReader ? 'text-2xl sm:text-4xl' : 'text-[50px]'
              }`}
            >
              {orgNameBn}
            </h1>
          </div>

          <div
            className={`w-full mt-1.5 pt-1 text-[11px] font-bold ${
              isIttefaq
                ? 'border-t-2 border-[#002b49] text-[#002b49]'
                : 'border-t border-slate-400 text-slate-800'
            }`}
          >
            {dates.fullLineBn}
          </div>
        </div>

        <div
          className={`w-48 shrink-0 text-right text-[10.5px] leading-snug flex-col justify-between ${
            isMobileReader ? 'hidden sm:flex' : 'flex'
          } ${
            isJugantor
              ? 'border-2 border-red-600 rounded-lg p-2 bg-white'
              : isIttefaq
                ? 'border border-[#002b49] bg-[#faf8f2] p-2'
                : 'border border-slate-500 bg-white/80'
          }`}
        >
          <div
            style={{ backgroundColor: tpl.secondaryHex }}
            className="hero-daylight-dark-surface text-white px-2 py-0.5 font-bold text-[9.5px] flex items-center justify-between"
          >
            <span>ডিজিটাল ই-পেপার</span>
            <span>{toBnDigits(edition.pages.length)} পৃষ্ঠা</span>
          </div>
          <div className="px-2.5 py-1">
            <p className="font-bold" style={{ color: tpl.accentHex }}>
              মাভাবিপ্রবি ক্যাম্পাস
            </p>
            <p className="text-[10px] text-slate-600 mt-0.5">টাঙ্গাইল জেলা সংস্করণ</p>
          </div>
          <div className="text-[9.5px] font-semibold text-slate-600 bg-slate-100 border-t border-slate-300 px-2 py-0.5 text-center">
            mbsturu.me
          </div>
        </div>
      </div>

      {skyboxEntries.length > 0 && (
        <div
          className={`mt-2 pt-1.5 border-t border-slate-400 grid gap-2 ${
            isMobileReader ? 'grid-cols-2' : 'grid-cols-4'
          }`}
        >
          {skyboxEntries.map(({ page: pg, item }, idx) => {
            const isLast = idx === skyboxEntries.length - 1
            const TagWrapper = onJumpToPage ? 'button' : 'div'
            return (
              <TagWrapper
                key={pg.id}
                {...(onJumpToPage
                  ? {
                      type: 'button' as const,
                      onClick: () => onJumpToPage(pg.pageNumber - 1),
                    }
                  : {})}
                className={`flex items-center gap-2 text-left pr-2 ${
                  !isLast ? 'border-r border-[#d1d5db]' : ''
                } ${onJumpToPage ? 'cursor-pointer hover:bg-amber-50/60 transition p-0.5' : ''}`}
              >
                {item.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-12 h-10 object-cover border border-slate-400 shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <span
                    style={{ color: tpl.accentHex }}
                    className="block text-[9px] font-black tracking-wide truncate"
                  >
                    {pg.sectionTitle} • পৃষ্ঠা {toBnDigits(pg.pageNumber)}
                  </span>
                  <p
                    style={{ fontFamily: SERIF_STACK }}
                    className="text-[10.5px] font-bold leading-tight text-[#1A1A1A] line-clamp-2"
                  >
                    {item.title}
                  </p>
                </div>
              </TagWrapper>
            )
          })}
        </div>
      )}
    </header>
  )
}

function renderInnerHeader(
  activeTemplate: EpaperTemplateId,
  page: EpaperPage,
  orgNameBn: string,
  orgLogoUrl: string,
  dates: ReturnType<typeof formatEpaperMastheadDates>
) {
  const tpl = getTemplateMeta(activeTemplate)
  const isMagazine = activeTemplate === 'magazine-color' || page.layout === 'feature'
  const isJugantor = activeTemplate === 'jugantor'
  const isIttefaq = activeTemplate === 'ittefaq'

  if (isMagazine) {
    return (
      <header className="mb-2.5">
        <div
          style={{
            background: `linear-gradient(90deg, ${tpl.accentHex} 0%, ${tpl.secondaryHex} 100%)`,
          }}
          className="hero-daylight-dark-surface flex flex-wrap items-center justify-between gap-2 text-white px-4 py-1.5"
        >
          <span style={{ fontFamily: SERIF_STACK }} className="text-lg font-black tracking-wide">
            {page.sectionTitle}
          </span>
          <span className="text-[10.5px] font-semibold opacity-95">
            {dates.weekdayBn}, {dates.gregorianBn} • {dates.bengaliBn}
          </span>
          <span className="text-xs font-bold">
            {orgNameBn} • পৃষ্ঠা {toBnDigits(page.pageNumber)}
          </span>
        </div>
      </header>
    )
  }

  return (
    <header
      className={`mb-2.5 pb-1.5 ${
        isIttefaq
          ? 'border-b-2 border-[#002b49]'
          : isJugantor
            ? 'border-b-2 border-red-600'
            : 'border-b-2 border-slate-900'
      }`}
    >
      <div className="flex items-center justify-between text-xs font-bold text-[#1A1A1A]">
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: tpl.accentHex }}
            className="hero-daylight-dark-surface px-2.5 py-0.5 text-white font-black text-sm leading-none"
          >
            পৃষ্ঠা {toBnDigits(page.pageNumber)}
          </span>
          <h2
            style={{
              fontFamily: SERIF_STACK,
              color: isIttefaq ? '#002b49' : isJugantor ? '#0f172a' : '#1A1A1A',
            }}
            className="text-[20px] font-black leading-none"
          >
            {page.sectionTitle}
          </h2>
        </div>

        <span className="text-[11px] font-semibold text-slate-700 hidden sm:inline-block">
          {dates.weekdayBn}, {dates.gregorianBn} • {dates.bengaliBn}
        </span>

        <div className="inline-flex items-center gap-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={orgLogoUrl || '/logo.png'}
            alt=""
            className="size-5 object-contain shrink-0"
          />
          <span
            style={{ fontFamily: SERIF_STACK, color: isIttefaq ? '#002b49' : '#1A1A1A' }}
            className="text-sm font-black"
          >
            {orgNameBn}
          </span>
        </div>
      </div>
    </header>
  )
}

function VisualShowcaseCard({
  item,
  activeTemplate,
  variant,
  horizontalBanner = false,
  onSelectArticle,
  onJumpToPage,
}: {
  item: EpaperArticleItem
  activeTemplate: EpaperTemplateId
  variant: 'lead' | 'second-lead' | 'box' | 'grid'
  horizontalBanner?: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const tpl = getTemplateMeta(activeTemplate)
  const isLead = variant === 'lead'
  const isSecond = variant === 'second-lead'
  const isBox = variant === 'box'
  const headlineColor = getHeadlineColor(
    activeTemplate,
    variant === 'grid' ? 'normal' : variant,
    isBox
  )
  const jumpPageNum = parseJumpPageNumber(item)
  const titleStyle = buildTitleBoxStyle(item, headlineColor)
  const alignCls = getImageAlignClass(item.imageAlign)
  const fitCls = item.imageFit === 'contain' ? 'object-contain' : 'object-cover'

  const openModalWithFullText = () => {
    if (!onSelectArticle) return
    onSelectArticle({
      ...item,
      excerpt: item.fullExcerpt || item.excerpt,
    })
  }

  const pageColLabel =
    item.jumpNote ||
    (item.jumpTargetPage
      ? `বিস্তারিত: পৃষ্ঠা ${toBnDigits(item.jumpTargetPage)}${
          item.jumpTargetColumn ? `, কলাম ${toBnDigits(item.jumpTargetColumn)}` : ''
        } →`
      : null)

  if (horizontalBanner) {
    return (
      <article
        onClick={openModalWithFullText}
        className={`flex flex-col sm:flex-row items-stretch gap-3 h-full ${
          isBox ? `border p-2.5 ${highlightBoxClasses(item.highlightColor, activeTemplate)}` : ''
        } ${
          onSelectArticle
            ? 'cursor-pointer hover:bg-amber-50/50 hover:outline hover:outline-1 hover:outline-slate-400 transition p-1 -m-1'
            : ''
        }`}
      >
        {item.imageUrl && (
          <figure
            style={{ width: item.imageWidthPct ? `${item.imageWidthPct}%` : undefined }}
            className="relative border border-slate-400 w-full sm:w-56 shrink-0 overflow-hidden bg-slate-100 flex flex-col justify-between"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.title}
              style={{ height: item.imageHeightPx ? `${item.imageHeightPx}px` : '128px' }}
              className={`block w-full ${fitCls}`}
            />
            {item.photoCredit && (
              <span
                style={{ fontSize: item.creditFontSizePx ? `${item.creditFontSizePx}px` : '8.5px' }}
                className="block text-right px-1.5 py-0.5 font-bold text-slate-600 bg-white/95 border-t border-slate-200"
              >
                {item.photoCredit}
              </span>
            )}
          </figure>
        )}

        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div className="space-y-1">
            {(item.kicker || item.category) && (
              <span
                style={{ color: isBox ? 'inherit' : tpl.accentHex }}
                className="inline-block text-[10px] font-black tracking-wide"
              >
                ▪ {item.kicker || item.category}
              </span>
            )}
            <h3
              style={titleStyle}
              className="font-black text-[18px] leading-[1.2] text-[#1A1A1A]"
            >
              {item.title}
            </h3>
          </div>

          <div className="mt-2 pt-1 border-t border-slate-300/80 flex items-center justify-between gap-2 text-[10px] font-bold">
            {item.author ? <span className="text-slate-700 truncate">{item.author}</span> : <span />}
            {pageColLabel &&
              (onJumpToPage && jumpPageNum ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onJumpToPage(jumpPageNum - 1)
                  }}
                  style={{ backgroundColor: tpl.accentHex, color: '#ffffff' }}
                  className="hero-daylight-dark-surface shrink-0 px-2 py-0.5 font-black hover:opacity-90 cursor-pointer"
                >
                  {pageColLabel}
                </button>
              ) : (
                <span style={{ color: tpl.accentHex }} className="shrink-0 font-black">
                  {pageColLabel}
                </span>
              ))}
          </div>
        </div>
      </article>
    )
  }

  return (
    <article
      onClick={openModalWithFullText}
      className={`flex flex-col justify-between h-full ${
        isBox ? `border p-2.5 ${highlightBoxClasses(item.highlightColor, activeTemplate)}` : ''
      } ${
        onSelectArticle
          ? 'cursor-pointer hover:bg-amber-50/50 hover:outline hover:outline-1 hover:outline-slate-400 transition p-1 -m-1'
          : ''
      }`}
    >
      <div className={`space-y-1.5 ${isLead ? 'flex-1 flex flex-col' : ''}`}>
        {(item.kicker || item.category) && (
          <span
            style={{ color: isBox ? 'inherit' : tpl.accentHex }}
            className="inline-block text-[10px] font-black tracking-wide shrink-0"
          >
            ▪ {item.kicker || item.category}
          </span>
        )}

        {isLead || isSecond || isBox ? (
          <>
            <h3
              style={titleStyle}
              className={`font-black leading-[1.15] shrink-0 ${
                !item.titleFontSizePx
                  ? isLead
                    ? 'text-[32px]'
                    : isSecond
                      ? 'text-[20px]'
                      : 'text-[16px]'
                  : ''
              }`}
            >
              {item.title}
            </h3>

            {item.imageUrl && (
              <figure
                style={{ width: item.imageWidthPct ? `${item.imageWidthPct}%` : '100%' }}
                className={`relative border border-slate-400 overflow-hidden bg-slate-100 ${alignCls} ${
                  isLead && !item.imageHeightPx ? 'flex-1 flex flex-col min-h-[270px]' : ''
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  style={{
                    height: item.imageHeightPx
                      ? `${item.imageHeightPx}px`
                      : isLead
                        ? '100%'
                        : isSecond
                          ? '150px'
                          : '125px',
                  }}
                  className={`block w-full ${fitCls} ${
                    isLead && !item.imageHeightPx ? 'flex-1 min-h-[260px] max-h-[450px]' : ''
                  }`}
                />
                {item.photoCredit && (
                  <figcaption
                    style={{
                      fontSize: item.creditFontSizePx ? `${item.creditFontSizePx}px` : '8.5px',
                    }}
                    className="block text-right px-1.5 py-0.5 font-bold text-slate-600 bg-white/95 border-t border-slate-200 shrink-0"
                  >
                    {item.photoCredit}
                  </figcaption>
                )}
              </figure>
            )}
          </>
        ) : (
          <>
            {item.imageUrl && (
              <figure
                style={{ width: item.imageWidthPct ? `${item.imageWidthPct}%` : '100%' }}
                className={`relative border border-slate-400 overflow-hidden bg-slate-100 ${alignCls}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  style={{
                    height: item.imageHeightPx ? `${item.imageHeightPx}px` : '125px',
                  }}
                  className={`block w-full ${fitCls}`}
                />
                {item.photoCredit && (
                  <figcaption
                    style={{
                      fontSize: item.creditFontSizePx ? `${item.creditFontSizePx}px` : '8.5px',
                    }}
                    className="block text-right px-1.5 py-0.5 font-bold text-slate-500 bg-white/95 border-t border-slate-200"
                  >
                    {item.photoCredit}
                  </figcaption>
                )}
              </figure>
            )}

            <h3
              style={titleStyle}
              className={`font-black leading-[1.2] text-[#1A1A1A] ${
                !item.titleFontSizePx ? 'text-[14.5px]' : ''
              }`}
            >
              {item.title}
            </h3>
          </>
        )}
      </div>

      <div className="mt-2 pt-1 border-t border-slate-300/80 flex items-center justify-between gap-2 text-[9.5px] font-bold shrink-0">
        {item.author ? <span className="text-slate-700 truncate">{item.author}</span> : <span />}
        {pageColLabel &&
          (onJumpToPage && jumpPageNum ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onJumpToPage(jumpPageNum - 1)
              }}
              style={{ backgroundColor: tpl.accentHex, color: '#ffffff' }}
              className="hero-daylight-dark-surface shrink-0 px-2 py-0.5 font-black hover:opacity-90 cursor-pointer"
            >
              {pageColLabel}
            </button>
          ) : (
            <span style={{ color: tpl.accentHex }} className="shrink-0 font-black">
              {pageColLabel}
            </span>
          ))}
      </div>
    </article>
  )
}

function ArticleCell({
  item,
  activeTemplate,
  isEditorial,
  isMobileReader,
  forceLeadLook,
  inColumnFlow,
  horizontalFull,
  onSelectArticle,
  onJumpToPage,
}: {
  item: EpaperArticleItem
  activeTemplate: EpaperTemplateId
  isEditorial: boolean
  isMobileReader: boolean
  forceLeadLook?: boolean
  inColumnFlow?: boolean
  horizontalFull?: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const tpl = getTemplateMeta(activeTemplate)
  const isLead = forceLeadLook || item.span === 'lead'
  const isSecondLead = !forceLeadLook && item.span === 'second-lead'
  const isBox = !forceLeadLook && item.span === 'box'

  const headlineColor = getHeadlineColor(activeTemplate, isLead ? 'lead' : item.span, isBox)
  const titleStyle = buildTitleBoxStyle(item, headlineColor)
  const jumpPageNum = parseJumpPageNumber(item)
  const bodyText = item.excerpt || item.fullExcerpt || ''
  const alignCls = getImageAlignClass(item.imageAlign)
  const fitCls = item.imageFit === 'contain' ? 'object-contain' : 'object-cover'

  const renderJumpLink = (extraClass = '') => {
    if (!item.jumpNote) return null
    if (onJumpToPage && jumpPageNum) {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onJumpToPage(jumpPageNum - 1)
          }}
          style={{ color: tpl.accentHex }}
          className={`mt-1 text-[10.5px] font-black hover:underline cursor-pointer inline-flex items-center gap-0.5 ${extraClass}`}
        >
          <span>{item.jumpNote}</span>
        </button>
      )
    }
    return (
      <p style={{ color: tpl.accentHex }} className={`mt-1 text-[10.5px] font-black ${extraClass}`}>
        {item.jumpNote}
      </p>
    )
  }

  // একক আর্টিকেল পুরো প্রস্থ জুড়ে (যাতে শেষের অংশ ফাঁকা না থাকে)
  if (horizontalFull && !isMobileReader) {
    const useMultiCol = bodyText.length > 750
    return (
      <article
        onClick={() => onSelectArticle?.({ ...item, excerpt: bodyText })}
        className={`border-t border-slate-300 pt-2.5 ${
          onSelectArticle
            ? 'cursor-pointer hover:bg-amber-50/45 transition p-1 -m-1'
            : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          {(item.kicker || item.category) ? (
            <span style={{ color: tpl.accentHex }} className="text-[10px] font-black">
              ■ {item.kicker || item.category}
            </span>
          ) : (
            <span />
          )}
          {item.assignedColumnNumber && (
            <span className="text-[9px] font-bold text-slate-500">
              কলাম {toBnDigits(item.assignedColumnNumber)}
            </span>
          )}
        </div>
        <h3 style={titleStyle} className="font-black text-[22px] leading-[1.16] mb-1.5">
          {item.title}
        </h3>
        {item.author && (
          <p className="text-[10px] font-bold text-slate-700 mb-1.5">{item.author}</p>
        )}
        <div
          style={
            useMultiCol
              ? { columnCount: 3, columnGap: '20px', columnRule: '1px solid #d1d5db' }
              : undefined
          }
          className="text-[11px] leading-[1.42] text-justify text-[#1A1A1A] whitespace-pre-line"
        >
          {item.imageUrl && (
            <figure
              style={{
                breakInside: 'avoid',
                width: item.imageWidthPct ? `${item.imageWidthPct}%` : undefined,
              }}
              className="float-left w-[260px] mr-3 mb-1.5 border border-slate-400 overflow-hidden bg-slate-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={item.title}
                style={{ height: item.imageHeightPx ? `${item.imageHeightPx}px` : '155px' }}
                className={`block w-full ${fitCls}`}
              />
              {item.photoCredit && (
                <figcaption className="text-right px-1.5 py-0.5 text-[8.5px] font-bold text-slate-600 bg-slate-100 border-t border-slate-300">
                  {item.photoCredit}
                </figcaption>
              )}
            </figure>
          )}
          {bodyText}
        </div>
        {renderJumpLink('clear-both')}
      </article>
    )
  }

  // ১. লিড নিউজ
  if (isLead && !isMobileReader) {
    const hasRightMedia = Boolean(item.imageUrl || (item.highlights && item.highlights.length > 0))
    const [firstChar, restExcerpt] = getFirstBengaliGrapheme(bodyText)

    return (
      <article
        onClick={() => onSelectArticle?.({ ...item, excerpt: bodyText })}
        className={
          onSelectArticle
            ? 'cursor-pointer hover:bg-amber-50/45 hover:outline hover:outline-1 hover:outline-slate-400 transition p-0.5 -m-0.5'
            : ''
        }
      >
        <div className="flex items-center justify-between gap-2 mb-0.5 border-b border-slate-300 pb-0.5">
          {(item.kicker || item.category) ? (
            <span
              style={{ color: tpl.accentHex }}
              className="inline-block text-[10px] font-black tracking-wide"
            >
              {item.kicker || item.category}
            </span>
          ) : (
            <span />
          )}
          {item.assignedColumnNumber && (
            <span className="text-[9px] font-bold text-slate-500">
              কলাম {toBnDigits(item.assignedColumnNumber)}
            </span>
          )}
        </div>

        <h3
          style={titleStyle}
          className={`font-black leading-[1.12] mb-1.5 ${
            !item.titleFontSizePx ? 'text-[34px]' : ''
          }`}
        >
          {item.title}
        </h3>

        {item.subtitle && (
          <div
            className="my-2 px-3 py-1.5 border-l-4 text-[12px] font-bold leading-snug rounded-r"
            style={{
              borderColor: tpl.accentHex,
              background: `linear-gradient(90deg, ${tpl.accentHex}14 0%, transparent 100%)`,
              color: '#1A1A1A',
            }}
          >
            {item.subtitle}
          </div>
        )}

        <div
          style={{
            fontSize: item.bodyFontSizePx ? `${item.bodyFontSizePx}px` : undefined,
            backgroundColor: item.bodyBgColor || undefined,
            padding: item.bodyBgColor ? '6px 8px' : undefined,
          }}
          className="font-normal text-justify text-[11.5px] leading-[1.38] text-[#1A1A1A]"
        >
          {hasRightMedia && (
            <div className="float-right w-[55%] ml-3 mb-1.5 space-y-1.5">
              {item.imageUrl && (
                <figure
                  style={{ width: item.imageWidthPct ? `${item.imageWidthPct}%` : '100%' }}
                  className="relative border border-slate-400 ml-auto overflow-hidden bg-slate-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    style={{
                      height: item.imageHeightPx ? `${item.imageHeightPx}px` : undefined,
                      maxHeight: item.imageHeightPx ? `${item.imageHeightPx}px` : '220px',
                    }}
                    className={`block w-full h-auto ${fitCls}`}
                  />
                  {item.photoCredit && (
                    <figcaption
                      style={{
                        fontSize: item.creditFontSizePx ? `${item.creditFontSizePx}px` : '8.5px',
                      }}
                      className="block text-right px-1.5 py-0.5 font-bold text-slate-600 bg-slate-100 border-t border-slate-300"
                    >
                      {item.photoCredit}
                    </figcaption>
                  )}
                </figure>
              )}

              {item.highlights && item.highlights.length > 0 && (
                <ul
                  className={`border p-2 space-y-0.5 text-[10.5px] font-bold leading-snug text-left ${
                    activeTemplate === 'jugantor'
                      ? 'bg-[#e0f2fe]/85 border-[#38bdf8] text-[#1A1A1A]'
                      : 'bg-[#fef2f2]/90 border-rose-300 text-[#1A1A1A]'
                  }`}
                >
                  {item.highlights.map((pt, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span
                        style={{ color: tpl.accentHex }}
                        className="shrink-0 leading-none mt-0.5"
                      >
                        ■
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {item.author && (
            <p className="text-[10px] font-bold text-slate-700 mb-1 inline-flex items-center gap-1">
              <span>{item.author}</span>
            </p>
          )}

          <div className="whitespace-pre-line">
            {firstChar ? (
              <span
                style={{
                  float: 'left',
                  fontSize: '38px',
                  lineHeight: '0.82',
                  fontFamily: SERIF_STACK,
                  fontWeight: 900,
                  marginRight: '6px',
                  marginTop: '2px',
                  color: tpl.accentHex,
                }}
              >
                {firstChar}
              </span>
            ) : null}
            {restExcerpt}
          </div>
        </div>

        {renderJumpLink('clear-both')}
      </article>
    )
  }

  // ২. সাধারণ কলাম / সেকেন্ড লিড / শেডেড বক্স
  const useFloatedThumb = !isMobileReader && !isSecondLead && !isBox && Boolean(inColumnFlow)

  return (
    <article
      onClick={() => onSelectArticle?.({ ...item, excerpt: bodyText })}
      style={isBox ? { breakInside: 'avoid' } : undefined}
      className={`${
        isBox
          ? `border p-2.5 ${highlightBoxClasses(item.highlightColor, activeTemplate)}`
          : 'bg-transparent'
      } ${
        onSelectArticle
          ? 'cursor-pointer hover:bg-amber-50/45 hover:outline hover:outline-1 hover:outline-slate-400 transition p-0.5 -m-0.5'
          : ''
      }`}
    >
      <div style={{ breakAfter: 'avoid', breakInside: 'avoid' }}>
        <div className="flex items-center justify-between gap-2 mb-0.5">
          {(item.kicker || item.category) ? (
            <span
              style={{ color: isBox ? 'inherit' : tpl.secondaryHex }}
              className="inline-block text-[9.5px] font-black tracking-wide opacity-95"
            >
              {isBox ? `■ ${item.kicker || item.category}` : item.kicker || item.category}
            </span>
          ) : (
            <span />
          )}
          {item.assignedColumnNumber && (
            <span className="text-[8.5px] font-bold text-slate-500">
              কলাম {toBnDigits(item.assignedColumnNumber)}
            </span>
          )}
        </div>

        <h3
          style={titleStyle}
          className={`font-black leading-[1.16] mb-1 ${
            !item.titleFontSizePx
              ? isLead
                ? 'text-[24px] sm:text-[30px]'
                : isSecondLead
                  ? isMobileReader
                    ? 'text-[19px] sm:text-[22px]'
                    : 'text-[20px]'
                  : isBox
                    ? 'text-[15.5px]'
                    : 'text-[15px]'
              : ''
          }`}
        >
          {item.title}
        </h3>

        {item.subtitle && (
          <div
            className="my-1.5 px-2.5 py-1 border-l-2 text-[11px] font-bold leading-snug rounded-r"
            style={{
              borderColor: tpl.accentHex,
              background: `linear-gradient(90deg, ${tpl.accentHex}14 0%, transparent 100%)`,
              color: '#1A1A1A',
            }}
          >
            {item.subtitle}
          </div>
        )}
      </div>

      {isEditorial && !isBox && item.highlights && item.highlights.length > 0 && (
        <div
          style={{ breakInside: 'avoid' }}
          className="my-1.5 border-l-2 border-slate-800 pl-2 italic text-[11px] font-semibold text-slate-700 flex items-start gap-1"
        >
          <Quote className="size-3 shrink-0 mt-0.5 opacity-60" />
          <span>{item.highlights[0]}</span>
        </div>
      )}

      {item.imageUrl && !useFloatedThumb && (
        <figure
          style={{
            breakInside: 'avoid',
            width: item.imageWidthPct ? `${item.imageWidthPct}%` : '100%',
          }}
          className={`relative mb-1.5 border border-slate-400 overflow-hidden bg-slate-50 ${alignCls}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.imageUrl}
            alt={item.title}
            style={{
              height: item.imageHeightPx ? `${item.imageHeightPx}px` : undefined,
              maxHeight: item.imageHeightPx
                ? `${item.imageHeightPx}px`
                : isLead
                  ? '220px'
                  : isSecondLead
                    ? '155px'
                    : '135px',
            }}
            className={`block w-full h-auto ${fitCls}`}
          />
          {item.photoCredit && (
            <figcaption
              style={{
                fontSize: item.creditFontSizePx ? `${item.creditFontSizePx}px` : '8.5px',
              }}
              className="block text-right px-1.5 py-0.5 font-bold text-slate-600 bg-slate-100 border-t border-slate-300"
            >
              {item.photoCredit}
            </figcaption>
          )}
        </figure>
      )}

      {!isEditorial && item.highlights && item.highlights.length > 0 && (
        <ul
          style={{ breakInside: 'avoid' }}
          className={`my-1.5 border p-1.5 space-y-0.5 text-[10px] font-bold leading-snug ${
            activeTemplate === 'jugantor'
              ? 'bg-sky-50/85 border-sky-300 text-[#1A1A1A]'
              : 'bg-[#f1f5f9] border-slate-400 text-[#1A1A1A]'
          }`}
        >
          {item.highlights.map((pt, i) => (
            <li key={i} className="flex items-start gap-1">
              <span style={{ color: tpl.accentHex }} className="shrink-0 leading-none mt-0.5">
                ■
              </span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      )}

      {item.author && (
        <p className="text-[10px] font-bold text-slate-700 mb-0.5 inline-flex items-center gap-1">
          <span>{item.author}</span>
        </p>
      )}

      <div
        style={{
          fontSize: item.bodyFontSizePx ? `${item.bodyFontSizePx}px` : undefined,
          backgroundColor: item.bodyBgColor || undefined,
          padding: item.bodyBgColor ? '5px 7px' : undefined,
        }}
        className={`font-normal whitespace-pre-line text-[#1A1A1A] ${
          !item.bodyFontSizePx
            ? isMobileReader
              ? 'text-[13.5px] leading-[1.68] text-left'
              : 'text-[11px] leading-[1.36] text-justify'
            : 'leading-[1.45] text-justify'
        }`}
      >
        {useFloatedThumb && item.imageUrl && (
          <div className="float-left w-[96px] mr-2 mb-1 border border-slate-400 overflow-hidden bg-slate-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.title}
              style={{
                breakInside: 'avoid',
                maxHeight: item.imageHeightPx ? `${item.imageHeightPx}px` : '110px',
              }}
              className={`block w-full h-auto ${fitCls}`}
            />
            {item.photoCredit && (
              <span
                style={{
                  fontSize: item.creditFontSizePx ? `${item.creditFontSizePx}px` : '7.5px',
                }}
                className="block text-center font-semibold text-slate-600 bg-slate-100 border-t border-slate-300 py-0.5"
              >
                {item.photoCredit}
              </span>
            )}
          </div>
        )}
        {bodyText}
      </div>

      {renderJumpLink('clear-both')}
    </article>
  )
}

function CustomGridPageView({
  page,
  activeTemplate,
  isMobileReader,
  onSelectArticle,
  onJumpToPage,
}: {
  page: EpaperPage
  activeTemplate: EpaperTemplateId
  isMobileReader: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const tpl = getTemplateMeta(activeTemplate)
  const cols = Math.max(2, Math.min(12, page.gridColumns || 8))

  // যদি কাস্টম গ্রিডে কোনো কার্ডের মধ্যে ওভারল্যাপ থাকে, স্বয়ংক্রিয়ভাবে ২ডি গ্রিডে ঠিক করে বসানো
  const safeItems = useMemo(() => {
    if (!hasGridCollision(page.items)) return page.items
    return packItemsIntoGrid(page.items, cols).items
  }, [page.items, cols])

  const maxRowInItems = useMemo(
    () =>
      safeItems.reduce(
        (mx, it) => Math.max(mx, (it.gridRowStart || 1) + (it.gridRowSpan || 1) - 1),
        1
      ),
    [safeItems]
  )
  const rows = Math.max(1, Math.min(20, Math.max(page.gridRows || 4, maxRowInItems)))

  const colTemplate = Array.from({ length: cols }, (_, i) => {
    const w = page.colWidths?.[i]
    return w && w > 0 ? `${w}fr` : '1fr'
  }).join(' ')

  const rowTemplate = Array.from({ length: rows }, (_, i) => {
    const h = page.rowHeights?.[i]
    return h && h > 0 ? `minmax(${h}px, auto)` : 'minmax(145px, auto)'
  }).join(' ')

  const renderCustomCard = (item: EpaperArticleItem) => {
    const jumpPageNum = parseJumpPageNumber(item)
    const headlineColor = getHeadlineColor(activeTemplate, item.span, item.span === 'box')
    const titleStyle = buildTitleBoxStyle(item, headlineColor)
    const isDarkBox = Boolean(item.titleBgColor && isDarkHexColor(item.titleBgColor))
    const colStart = Math.max(1, Math.min(cols, item.gridColStart || 1))
    const colSpan = Math.max(1, Math.min(cols - colStart + 1, item.gridColSpan || 2))
    const bodyText = item.excerpt || item.fullExcerpt || ''
    const alignCls = getImageAlignClass(item.imageAlign)
    const fitCls = item.imageFit === 'contain' ? 'object-contain' : 'object-cover'

    const pageColNote =
      item.jumpNote ||
      (item.jumpTargetPage
        ? `বিস্তারিত: পৃষ্ঠা ${toBnDigits(item.jumpTargetPage)}${
            item.jumpTargetColumn ? `, কলাম ${toBnDigits(item.jumpTargetColumn)}` : ''
          } →`
        : null)

    return (
      <article
        onClick={() =>
          onSelectArticle?.({
            ...item,
            excerpt: bodyText,
          })
        }
        className={`flex flex-col justify-between h-full border border-slate-300 bg-white/95 p-2.5 ${
          item.highlightColor && item.highlightColor !== 'none'
            ? highlightBoxClasses(item.highlightColor, activeTemplate)
            : ''
        } ${onSelectArticle ? 'cursor-pointer hover:outline hover:outline-1 hover:outline-slate-500 transition' : ''}`}
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[9px] font-black">
            <span style={{ color: tpl.accentHex }} className="truncate">
              ▪ {item.kicker || item.category || 'সংবাদ'}
            </span>
            <span className="shrink-0 text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
              পৃষ্ঠা {toBnDigits(page.pageNumber)} • কলাম {toBnDigits(colStart)}
              {colSpan > 1 ? `-${toBnDigits(colStart + colSpan - 1)}` : ''}
            </span>
          </div>

          <h3
            style={{
              ...titleStyle,
              fontSize: item.titleFontSizePx
                ? `${item.titleFontSizePx}px`
                : colSpan >= 4
                  ? '24px'
                  : '15px',
              color: item.titleTextColor || (isDarkBox ? '#ffffff' : titleStyle.color),
            }}
            className="font-black leading-[1.18] break-words"
          >
            {item.title}
          </h3>

          {item.imageUrl && (
            <figure
              style={{ width: item.imageWidthPct ? `${item.imageWidthPct}%` : '100%' }}
              className={`relative border border-slate-400 overflow-hidden bg-slate-100 ${alignCls}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={item.title}
                style={{
                  height: item.imageHeightPx ? `${item.imageHeightPx}px` : '145px',
                }}
                className={`block w-full ${fitCls}`}
              />
              {item.photoCredit && (
                <figcaption
                  style={{
                    fontSize: item.creditFontSizePx ? `${item.creditFontSizePx}px` : '8.5px',
                  }}
                  className="block text-right px-1.5 py-0.5 font-bold text-slate-600 bg-white/95 border-t border-slate-200"
                >
                  {item.photoCredit}
                </figcaption>
              )}
            </figure>
          )}

          {!item.isHeadlineOnly && bodyText && (
            <div
              style={{
                fontSize: item.bodyFontSizePx ? `${item.bodyFontSizePx}px` : '11px',
                backgroundColor: item.bodyBgColor || undefined,
                padding: item.bodyBgColor ? '4px 6px' : undefined,
                borderRadius: item.bodyBgColor ? '3px' : undefined,
              }}
              className="font-normal text-justify leading-[1.42] text-[#1A1A1A] whitespace-pre-line"
            >
              {bodyText}
            </div>
          )}
        </div>

        <div className="mt-2 pt-1 border-t border-slate-300/80 flex items-center justify-between gap-2 text-[9.5px] font-bold">
          {item.author ? <span className="text-slate-700 truncate">{item.author}</span> : <span />}
          {pageColNote &&
            (onJumpToPage && jumpPageNum ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onJumpToPage(jumpPageNum - 1)
                }}
                style={{ backgroundColor: tpl.accentHex, color: '#ffffff' }}
                className="hero-daylight-dark-surface shrink-0 px-2 py-0.5 font-black hover:opacity-90 cursor-pointer"
              >
                {pageColNote}
              </button>
            ) : (
              <span style={{ color: tpl.accentHex }} className="shrink-0 font-black">
                {pageColNote}
              </span>
            ))}
        </div>
      </article>
    )
  }

  if (isMobileReader) {
    return (
      <div className="grid grid-cols-1 gap-3">
        {safeItems.map((item) => (
          <div key={item.id}>{renderCustomCard(item)}</div>
        ))}
      </div>
    )
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: colTemplate,
        gridTemplateRows: rowTemplate,
        gap: '10px',
      }}
    >
      {safeItems.map((item) => {
        const colStart = Math.max(1, Math.min(cols, item.gridColStart || 1))
        const colSpan = Math.max(1, Math.min(cols - colStart + 1, item.gridColSpan || 2))
        const rowStart = item.gridRowStart && item.gridRowStart > 0 ? item.gridRowStart : undefined
        const rowSpan = Math.max(1, Math.min(rows, item.gridRowSpan || 1))
        return (
          <div
            key={item.id}
            style={{
              gridColumn: `${colStart} / span ${colSpan}`,
              gridRow: rowStart ? `${rowStart} / span ${rowSpan}` : `span ${rowSpan}`,
            }}
            className="min-w-0 min-h-0"
          >
            {renderCustomCard(item)}
          </div>
        )
      })}
    </div>
  )
}

function BroadsheetPaperInner({
  edition,
  page,
  orgNameBn,
  orgLogoUrl,
  isMobileReader,
  onSelectArticle,
  onSelectHotspot,
  onJumpToPage,
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn: string
  orgLogoUrl: string
  isMobileReader: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
  onSelectHotspot?: (hotspot: EpaperHotspot, page: EpaperPage) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const activeTemplate: EpaperTemplateId = page.templateId || edition.templateId || 'prothom-alo'
  const tpl = getTemplateMeta(activeTemplate)
  const dates = formatEpaperMastheadDates(edition.date)
  const corner = useMemo(() => getEpaperCornerInfo(edition.date), [edition.date])
  const isFrontPage = page.pageNumber === 1
  const isBackPage = page.layout === 'back' || page.pageNumber === edition.pages.length
  const isEditorial = page.layout === 'editorial'

  if (page.pageMode === 'image' && page.pageImageUrl) {
    const hotspots = page.hotspots || []
    return (
      <div className="relative w-full bg-white border border-slate-500 shadow-md print:shadow-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={page.pageImageUrl}
          alt={`পৃষ্ঠা ${toBnDigits(page.pageNumber)} — ${page.sectionTitle}`}
          className="w-full h-auto block select-none"
        />
        {onSelectHotspot &&
          hotspots.map((hs) => (
            <button
              key={hs.id}
              type="button"
              onClick={() => onSelectHotspot(hs, page)}
              title={hs.title}
              style={{
                left: `${hs.x}%`,
                top: `${hs.y}%`,
                width: `${hs.w}%`,
                height: `${hs.h}%`,
              }}
              className="print:hidden absolute z-10 cursor-pointer transition-colors bg-transparent hover:bg-amber-400/20 hover:outline hover:outline-2 hover:outline-[#c8102e] focus:outline focus:outline-2 focus:outline-[#c8102e]"
            >
              <span className="sr-only">{hs.title}</span>
            </button>
          ))}
      </div>
    )
  }

  const isCustomGridMode = page.pageMode === 'custom-grid'
  const isVisualIndexPage =
    !isCustomGridMode &&
    page.items.length > 0 &&
    (page.layout === 'front' ||
      (page.pageNumber <= 2 && page.items.every((it) => Boolean(it.isHeadlineOnly))))

  const explicitLead = page.items.find((it) => it.span === 'lead') || null
  const nonBoxItems = page.items.filter((it) => it.span !== 'box' && it.span !== 'second-lead')
  const effectiveLead = explicitLead || nonBoxItems[0] || null

  const secondLeadItem = page.items.find((it) => it.span === 'second-lead') || null
  const boxItems = page.items.filter((it) => it.span === 'box')
  const allRegularItems = page.items.filter(
    (it) => it.id !== effectiveLead?.id && it.id !== secondLeadItem?.id && it.span !== 'box'
  )

  const regularRows = useMemo(() => {
    const rows: EpaperArticleItem[][] = []
    for (let i = 0; i < allRegularItems.length; i += 4) {
      rows.push(allRegularItems.slice(i, i + 4))
    }
    return rows
  }, [allRegularItems])

  const shouldTuckUnderLead =
    !isVisualIndexPage &&
    !isCustomGridMode &&
    !isMobileReader &&
    !isEditorial &&
    Boolean(effectiveLead) &&
    ((effectiveLead?.excerpt || effectiveLead?.fullExcerpt || '').length < 1100) &&
    Boolean(secondLeadItem && boxItems.length > 0) &&
    allRegularItems.length >= 6

  const tuckedUnderLeadItem = shouldTuckUnderLead
    ? allRegularItems[allRegularItems.length - 1]
    : null
  const flowItems = tuckedUnderLeadItem
    ? allRegularItems.slice(0, allRegularItems.length - 1)
    : allRegularItems

  const flowChars = flowItems.reduce(
    (sum, it) => sum + (it.excerpt || it.fullExcerpt || '').length,
    0
  )
  const dynamicFlowCols =
    flowItems.length <= 1
      ? 1
      : flowItems.length === 2
        ? flowChars > 2200
          ? 3
          : 2
        : flowItems.length === 3
          ? 3
          : 4

  const otherPagesIndex = edition.pages.filter((p) => p.pageNumber !== 1).slice(0, 7)

  return (
    <div
      style={{ backgroundColor: tpl.paperTintHex, color: '#1A1A1A' }}
      className={`w-full border border-slate-700 shadow-md font-sans print:shadow-none ${
        isMobileReader ? 'p-3.5 sm:p-5' : 'p-3.5'
      }`}
    >
      {isFrontPage
        ? renderMasthead(
            activeTemplate,
            edition,
            orgNameBn,
            orgLogoUrl,
            dates,
            isMobileReader,
            onJumpToPage
          )
        : renderInnerHeader(activeTemplate, page, orgNameBn, orgLogoUrl, dates)}

      {page.items.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-400 text-slate-500">
          <Newspaper className="size-10 mx-auto mb-2 opacity-40" />
          <p className="font-bold">এই পাতায় এখনো কোনো সংবাদ যুক্ত করা হয়নি।</p>
        </div>
      ) : isCustomGridMode ? (
        <div className="space-y-3">
          <CustomGridPageView
            page={page}
            activeTemplate={activeTemplate}
            isMobileReader={isMobileReader}
            onSelectArticle={onSelectArticle}
            onJumpToPage={onJumpToPage}
          />
        </div>
      ) : isVisualIndexPage ? (
        <div className="space-y-3">
          <div
            className={`grid gap-0 border-b-2 border-slate-900 pb-3 items-stretch ${
              isMobileReader ? 'grid-cols-1 gap-3' : 'grid-cols-12'
            }`}
          >
            {effectiveLead && (
              <div
                className={
                  isMobileReader
                    ? 'col-span-1 border-b border-[#d1d5db] pb-3'
                    : `${
                        secondLeadItem || boxItems.length > 0
                          ? 'col-span-7 border-r border-[#d1d5db] pr-3'
                          : 'col-span-12'
                      }`
                }
              >
                <VisualShowcaseCard
                  item={effectiveLead}
                  activeTemplate={activeTemplate}
                  variant="lead"
                  onSelectArticle={onSelectArticle}
                  onJumpToPage={onJumpToPage}
                />
              </div>
            )}

            {(secondLeadItem || boxItems.length > 0) && (
              <div
                className={
                  isMobileReader
                    ? 'col-span-1 flex flex-col gap-3'
                    : `${
                        effectiveLead ? 'col-span-5 pl-3' : 'col-span-12'
                      } flex flex-col justify-between gap-2.5`
                }
              >
                {secondLeadItem && (
                  <div className={boxItems.length > 0 ? 'border-b border-[#d1d5db] pb-2.5 flex-1' : 'flex-1'}>
                    <VisualShowcaseCard
                      item={secondLeadItem}
                      activeTemplate={activeTemplate}
                      variant="second-lead"
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                )}

                {boxItems.map((box) => (
                  <div key={box.id} className="flex-1">
                    <VisualShowcaseCard
                      item={box}
                      activeTemplate={activeTemplate}
                      variant="box"
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {regularRows.length > 0 && (
            <div className="space-y-3">
              {regularRows.map((rowItems, rIdx) => {
                const count = rowItems.length
                const colSpanClass =
                  count === 1
                    ? 'col-span-12'
                    : count === 2
                      ? 'col-span-6'
                      : count === 3
                        ? 'col-span-4'
                        : 'col-span-3'

                return (
                  <div
                    key={`row-${rIdx}`}
                    className={`grid gap-0 border-b border-[#d1d5db] pb-3 last:border-b-0 ${
                      isMobileReader ? 'grid-cols-1 sm:grid-cols-2 gap-3' : 'grid-cols-12'
                    }`}
                  >
                    {rowItems.map((item, cIdx) => {
                      const isRowEnd = cIdx === count - 1
                      return (
                        <div
                          key={item.id}
                          className={
                            isMobileReader
                              ? 'border-b sm:border-b-0 border-[#d1d5db] pb-2.5 sm:pb-0'
                              : `${colSpanClass} ${
                                  cIdx === 0
                                    ? !isRowEnd
                                      ? 'border-r border-[#d1d5db] pr-2.5'
                                      : ''
                                    : isRowEnd
                                      ? 'pl-2.5'
                                      : 'border-r border-[#d1d5db] px-2.5'
                                }`
                          }
                        >
                          <VisualShowcaseCard
                            item={item}
                            activeTemplate={activeTemplate}
                            variant="grid"
                            horizontalBanner={!isMobileReader && count === 1}
                            onSelectArticle={onSelectArticle}
                            onJumpToPage={onJumpToPage}
                          />
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )}

          {isFrontPage && (
            <div
              className={`grid gap-2.5 pt-2 border-t-2 border-slate-900 ${
                isMobileReader ? 'grid-cols-1' : 'grid-cols-3'
              }`}
            >
              <div className="border border-emerald-800/50 bg-emerald-50/75 p-1.5 text-[10px]">
                <p
                  style={{ backgroundColor: '#065f46' }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1 text-[10px]"
                >
                  নামাজের সময়সূচি (সন্তোষ, টাঙ্গাইল)
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-bold text-[#1A1A1A]">
                  {corner.prayerTimes.map((pt) => (
                    <div
                      key={pt.label}
                      className="flex justify-between border-b border-emerald-300/80 py-0.5"
                    >
                      <span>{pt.label}</span>
                      <span className="text-emerald-900">{pt.time}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-b border-emerald-300/80 py-0.5">
                    <span>সূর্যোদয়</span>
                    <span className="text-amber-800">{corner.sunrise}</span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-500 bg-white/80 p-1.5 text-[10px]">
                <p
                  style={{ backgroundColor: tpl.accentHex }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1 text-[10px]"
                >
                  ভেতরের পাতায় কী থাকছে
                </p>
                <ul className="space-y-0.5 font-bold text-[#1A1A1A]">
                  {otherPagesIndex.map((pg) => (
                    <li
                      key={pg.id}
                      className="flex justify-between gap-1 truncate border-b border-slate-300 pb-0.5 last:border-0"
                    >
                      <span className="truncate">{pg.sectionTitle}</span>
                      <span style={{ color: tpl.accentHex }} className="shrink-0">
                        পৃষ্ঠা {toBnDigits(pg.pageNumber)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-slate-500 bg-amber-50/55 p-1.5 text-[10px] flex flex-col justify-between text-[#1A1A1A]">
                <div>
                  <p
                    className="font-black text-[10.5px] flex items-center gap-1"
                    style={{ color: tpl.secondaryHex }}
                  >
                    <Clock className="size-3" />
                    <span>{orgNameBn}</span>
                  </p>
                  <p className="mt-0.5 font-normal leading-snug text-slate-700">
                    মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের সাংবাদিকদের ডিজিটাল ও মুদ্রিত সংস্করণ।
                  </p>
                </div>
                <p className="mt-1 pt-1 border-t border-amber-300 font-bold text-[9.5px] text-slate-700">
                  কক্ষ ২১৪, ছাত্র কল্যাণ ভবন, সন্তোষ, টাঙ্গাইল
                </p>
              </div>
            </div>
          )}
        </div>
      ) : isEditorial ? (
        <div className="space-y-2.5">
          {/* সম্পাদকীয় বিভাগ ব্যানার (পুরো প্রস্থ জুড়ে, তাই বাম পাশে লম্বা ফাঁকা থাকবে না) */}
          <aside className="bg-amber-50/85 border border-amber-400 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <span
              style={{ fontFamily: SERIF_STACK, color: tpl.accentHex }}
              className="text-sm font-black shrink-0"
            >
              ■ সম্পাদকীয় ও মতামত বিভাগ
            </span>
            <span className="text-[#1A1A1A] font-normal">
              প্রকাশিত সকল নিবন্ধ লেখকের নিজস্ব চিন্তাধারা।
            </span>
            <span className="font-bold text-[10px] text-slate-700">
              ইমেইল: mbstureportersunity@gmail.com
            </span>
          </aside>

          <div
            className={`grid gap-0 border-b border-slate-500 pb-2.5 items-start ${
              isMobileReader ? 'grid-cols-1 gap-3' : 'grid-cols-8'
            }`}
          >
            {effectiveLead && (
              <div
                className={
                  isMobileReader
                    ? 'col-span-1 border-b border-[#d1d5db] pb-2.5'
                    : `${
                        secondLeadItem || boxItems.length > 0
                          ? 'col-span-5 border-r border-[#d1d5db] pr-2.5'
                          : 'col-span-8'
                      }`
                }
              >
                <ArticleCell
                  item={effectiveLead}
                  activeTemplate={activeTemplate}
                  isEditorial
                  isMobileReader={isMobileReader}
                  forceLeadLook
                  onSelectArticle={onSelectArticle}
                  onJumpToPage={onJumpToPage}
                />
              </div>
            )}

            {(secondLeadItem || boxItems.length > 0) && (
              <div
                className={
                  isMobileReader
                    ? 'col-span-1 space-y-2.5'
                    : `${effectiveLead ? 'col-span-3 pl-2.5' : 'col-span-8'} flex flex-col gap-2.5`
                }
              >
                {secondLeadItem && (
                  <div className={boxItems.length > 0 ? 'border-b border-[#d1d5db] pb-2' : ''}>
                    <ArticleCell
                      item={secondLeadItem}
                      activeTemplate={activeTemplate}
                      isEditorial
                      isMobileReader={isMobileReader}
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                )}

                {boxItems.map((box) => (
                  <ArticleCell
                    key={box.id}
                    item={box}
                    activeTemplate={activeTemplate}
                    isEditorial
                    isMobileReader={isMobileReader}
                    onSelectArticle={onSelectArticle}
                    onJumpToPage={onJumpToPage}
                  />
                ))}
              </div>
            )}
          </div>

          {flowItems.length > 0 &&
            (isMobileReader ? (
              <div className="space-y-3">
                {flowItems.map((item) => (
                  <div key={item.id} className="border-b border-[#d1d5db] pb-3 last:border-0">
                    <ArticleCell
                      item={item}
                      activeTemplate={activeTemplate}
                      isEditorial
                      isMobileReader
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                ))}
              </div>
            ) : flowItems.length === 1 ? (
              <ArticleCell
                item={flowItems[0]}
                activeTemplate={activeTemplate}
                isEditorial
                isMobileReader={false}
                horizontalFull
                onSelectArticle={onSelectArticle}
                onJumpToPage={onJumpToPage}
              />
            ) : (
              <div
                style={{
                  columnCount: Math.min(3, flowItems.length),
                  columnGap: '24px',
                  columnRule: '1px solid #d1d5db',
                  columnFill: 'balance',
                }}
              >
                {flowItems.map((item) => (
                  <div key={item.id} className="border-b border-[#d1d5db] pb-2.5 mb-2.5">
                    <ArticleCell
                      item={item}
                      activeTemplate={activeTemplate}
                      isEditorial
                      isMobileReader={false}
                      inColumnFlow
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                ))}
              </div>
            ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {(effectiveLead || secondLeadItem || boxItems.length > 0) && (
            <div
              className={`grid gap-0 border-b border-slate-500 pb-2.5 ${
                isMobileReader ? 'grid-cols-1 gap-3' : 'grid-cols-8'
              }`}
            >
              {effectiveLead && (
                <div
                  className={
                    isMobileReader
                      ? 'col-span-1 border-b border-[#d1d5db] pb-2.5'
                      : `${
                          secondLeadItem || boxItems.length > 0
                            ? 'col-span-5 border-r border-[#d1d5db] pr-2.5'
                            : 'col-span-8'
                        } space-y-2.5`
                  }
                >
                  <ArticleCell
                    item={effectiveLead}
                    activeTemplate={activeTemplate}
                    isEditorial={false}
                    isMobileReader={isMobileReader}
                    forceLeadLook
                    onSelectArticle={onSelectArticle}
                    onJumpToPage={onJumpToPage}
                  />

                  {tuckedUnderLeadItem && (
                    <div className="border-t border-[#d1d5db] pt-2">
                      <ArticleCell
                        item={tuckedUnderLeadItem}
                        activeTemplate={activeTemplate}
                        isEditorial={false}
                        isMobileReader={false}
                        inColumnFlow
                        onSelectArticle={onSelectArticle}
                        onJumpToPage={onJumpToPage}
                      />
                    </div>
                  )}
                </div>
              )}

              {(secondLeadItem || boxItems.length > 0) && (
                <div
                  className={
                    isMobileReader
                      ? 'col-span-1 flex flex-col gap-2.5'
                      : `${effectiveLead ? 'col-span-3 pl-2.5' : 'col-span-8'} flex flex-col gap-2.5`
                  }
                >
                  {secondLeadItem && (
                    <div className={boxItems.length > 0 ? 'border-b border-[#d1d5db] pb-2' : ''}>
                      <ArticleCell
                        item={secondLeadItem}
                        activeTemplate={activeTemplate}
                        isEditorial={false}
                        isMobileReader={isMobileReader}
                        onSelectArticle={onSelectArticle}
                        onJumpToPage={onJumpToPage}
                      />
                    </div>
                  )}

                  {boxItems.map((box) => (
                    <ArticleCell
                      key={box.id}
                      item={box}
                      activeTemplate={activeTemplate}
                      isEditorial={false}
                      isMobileReader={isMobileReader}
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {flowItems.length > 0 &&
            (isMobileReader ? (
              <div className="space-y-3">
                {flowItems.map((item) => (
                  <div key={item.id} className="border-b border-[#d1d5db] pb-3 last:border-0">
                    <ArticleCell
                      item={item}
                      activeTemplate={activeTemplate}
                      isEditorial={false}
                      isMobileReader
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                ))}
              </div>
            ) : flowItems.length === 1 ? (
              <ArticleCell
                item={flowItems[0]}
                activeTemplate={activeTemplate}
                isEditorial={false}
                isMobileReader={false}
                horizontalFull
                onSelectArticle={onSelectArticle}
                onJumpToPage={onJumpToPage}
              />
            ) : (
              <div
                style={{
                  columnCount: dynamicFlowCols,
                  columnGap: '20px',
                  columnRule: '1px solid #d1d5db',
                  columnFill: 'balance',
                }}
              >
                {flowItems.map((item) => (
                  <div key={item.id} className="border-b border-[#d1d5db] pb-2.5 mb-2.5">
                    <ArticleCell
                      item={item}
                      activeTemplate={activeTemplate}
                      isEditorial={false}
                      isMobileReader={false}
                      inColumnFlow
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                ))}
              </div>
            ))}

          {isBackPage && (
            <div
              className={`grid gap-2.5 pt-2 border-t-2 border-slate-900 ${
                isMobileReader ? 'grid-cols-1' : 'grid-cols-3'
              }`}
            >
              <div className="border border-emerald-800/50 bg-emerald-50/75 p-1.5 text-[10px]">
                <p
                  style={{ backgroundColor: '#065f46' }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1 text-[10px]"
                >
                  নামাজের সময়সূচি (সন্তোষ, টাঙ্গাইল)
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-bold text-[#1A1A1A]">
                  {corner.prayerTimes.map((pt) => (
                    <div
                      key={pt.label}
                      className="flex justify-between border-b border-emerald-300/80 py-0.5"
                    >
                      <span>{pt.label}</span>
                      <span className="text-emerald-900">{pt.time}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-b border-emerald-300/80 py-0.5">
                    <span>সূর্যোদয়</span>
                    <span className="text-amber-800">{corner.sunrise}</span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-500 bg-white/80 p-1.5 text-[10px]">
                <p
                  style={{ backgroundColor: tpl.accentHex }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1 text-[10px]"
                >
                  সব পাতার সূচি
                </p>
                <ul className="space-y-0.5 font-bold text-[#1A1A1A]">
                  {edition.pages.slice(0, 6).map((pg) => (
                    <li
                      key={pg.id}
                      className="flex justify-between gap-1 truncate border-b border-slate-300 pb-0.5 last:border-0"
                    >
                      <span className="truncate">{pg.sectionTitle}</span>
                      <span style={{ color: tpl.accentHex }} className="shrink-0">
                        পৃষ্ঠা {toBnDigits(pg.pageNumber)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-slate-500 bg-amber-50/55 p-1.5 text-[10px] flex flex-col justify-between text-[#1A1A1A]">
                <div>
                  <p
                    className="font-black text-[10.5px] flex items-center gap-1"
                    style={{ color: tpl.secondaryHex }}
                  >
                    <Clock className="size-3" />
                    <span>{orgNameBn}</span>
                  </p>
                  <p className="mt-0.5 font-normal leading-snug text-slate-700">
                    মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের সাংবাদিকদের ডিজিটাল ও মুদ্রিত সংস্করণ।
                  </p>
                </div>
                <p className="mt-1 pt-1 border-t border-amber-300 font-bold text-[9.5px] text-slate-700">
                  কক্ষ ২১৪, ছাত্র কল্যাণ ভবন, সন্তোষ, টাঙ্গাইল
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <footer className="mt-2.5 pt-1.5 border-t-2 border-slate-900 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-800">
        <span>
          {orgNameBn} কর্তৃক প্রকাশিত · কার্যালয়: কক্ষ ২১৪, ছাত্র কল্যাণ ভবন, সন্তোষ, টাঙ্গাইল
        </span>
        <span>
          পৃষ্ঠা {toBnDigits(page.pageNumber)} / {toBnDigits(edition.pages.length)} · mbsturu.me
        </span>
      </footer>
    </div>
  )
}

export function EpaperBroadsheet({
  edition,
  page,
  orgNameBn = 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
  orgLogoUrl = '/logo.png',
  compact = false,
  forPrint = false,
  readMode = 'broadsheet',
  zoomLevel = 1,
  onSelectArticle,
  onSelectHotspot,
  onJumpToPage,
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn?: string
  orgNameEn?: string
  orgLogoUrl?: string
  compact?: boolean
  forPrint?: boolean
  readMode?: 'broadsheet' | 'reader'
  zoomLevel?: number
  onSelectArticle?: (item: EpaperArticleItem) => void
  onSelectHotspot?: (hotspot: EpaperHotspot, page: EpaperPage) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const outerRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [baseScale, setBaseScale] = useState<number>(1)
  const [naturalHeight, setNaturalHeight] = useState<number | null>(null)

  const shouldScale = !forPrint && (compact || readMode === 'broadsheet')
  const effectiveZoom = compact ? 1 : Math.max(1, Math.min(2.5, zoomLevel))

  useEffect(() => {
    if (!shouldScale) {
      setBaseScale(1)
      setNaturalHeight(null)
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

      setBaseScale(nextScale)
      const natH = sheet.offsetHeight
      if (natH > 0) {
        setNaturalHeight(natH)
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
  }, [
    shouldScale,
    compact,
    page.id,
    page.items.length,
    page.pageMode,
    page.pageImageUrl,
    page.gridColumns,
    page.gridRows,
    edition.templateId,
  ])

  if (forPrint) {
    return (
      <div
        style={{
          width: `${BROADSHEET_BASE_WIDTH}px`,
          zoom: 0.55,
        }}
        className="mx-auto bg-white"
      >
        <BroadsheetPaperInner
          edition={edition}
          page={page}
          orgNameBn={orgNameBn}
          orgLogoUrl={orgLogoUrl}
          isMobileReader={false}
        />
      </div>
    )
  }

  if (!shouldScale && page.pageMode !== 'image') {
    return (
      <BroadsheetPaperInner
        edition={edition}
        page={page}
        orgNameBn={orgNameBn}
        orgLogoUrl={orgLogoUrl}
        isMobileReader
        onSelectArticle={onSelectArticle}
        onSelectHotspot={onSelectHotspot}
        onJumpToPage={onJumpToPage}
      />
    )
  }

  const totalScale = baseScale * effectiveZoom
  const scaledWidth = Math.ceil(BROADSHEET_BASE_WIDTH * totalScale)
  const scaledHeight = naturalHeight ? Math.ceil(naturalHeight * totalScale) : undefined

  return (
    <div
      ref={outerRef}
      className={`relative w-full ${
        effectiveZoom > 1
          ? 'overflow-auto max-h-[82dvh] border border-slate-300 touch-pan-x touch-pan-y'
          : 'overflow-hidden'
      }`}
    >
      <div
        style={{
          width: effectiveZoom > 1 ? `${scaledWidth}px` : '100%',
          height: scaledHeight ? `${scaledHeight}px` : undefined,
        }}
        className="relative"
      >
        <div
          ref={sheetRef}
          style={{
            width: `${BROADSHEET_BASE_WIDTH}px`,
            transform: `scale(${totalScale})`,
            transformOrigin: 'top left',
          }}
        >
          <BroadsheetPaperInner
            edition={edition}
            page={page}
            orgNameBn={orgNameBn}
            orgLogoUrl={orgLogoUrl}
            isMobileReader={false}
            onSelectArticle={compact ? undefined : onSelectArticle}
            onSelectHotspot={compact ? undefined : onSelectHotspot}
            onJumpToPage={compact ? undefined : onJumpToPage}
          />
        </div>
      </div>
    </div>
  )
}

export function EpaperPageThumbnail({
  edition,
  page,
  orgNameBn = 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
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
        orgLogoUrl={orgLogoUrl}
        compact
      />
    </div>
  )
}
