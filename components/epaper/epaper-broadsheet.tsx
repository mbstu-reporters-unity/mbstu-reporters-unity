'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Clock, Newspaper, Quote, User } from 'lucide-react'
import {
  FREQUENCY_LABELS,
  formatEpaperMastheadDates,
  getEpaperCornerInfo,
  getTemplateMeta,
  type EpaperArticleItem,
  type EpaperEdition,
  type EpaperHighlightColor,
  type EpaperHotspot,
  type EpaperPage,
  type EpaperTemplateId,
} from '@/lib/epaper'
import { toBnDigits } from '@/lib/calendar-engine'

const BROADSHEET_BASE_WIDTH = 1120

function highlightBoxClasses(color?: EpaperHighlightColor, templateId?: EpaperTemplateId): string {
  switch (color) {
    case 'sky':
      return templateId === 'jugantor'
        ? 'bg-[#e0f2fe] border-[#7dd3fc] text-[#0c4a6e]'
        : 'bg-[#eff6ff] border-[#93c5fd] text-[#0f172a]'
    case 'amber':
      return 'bg-[#fef9c3]/75 border-[#eab308]/60 text-[#422006]'
    case 'rose':
      return 'bg-[#fff1f2] border-[#fda4af] text-[#881337]'
    case 'emerald':
      return 'bg-[#ecfdf5] border-[#6ee7b7] text-[#064e3b]'
    default:
      return 'bg-[#f8fafc] border-[#cbd5e1] text-[#0f172a]'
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
  if (templateId === 'kaler-kantho') return isLead ? '#0f172a' : isSecond ? '#b91c1c' : '#0f172a'
  if (templateId === 'amar-desh') return isLead ? '#c8102e' : isSecond ? '#065f46' : '#0f172a'
  if (templateId === 'jugantor') return isLead ? '#0f172a' : isSecond ? '#991b1b' : '#111827'
  if (templateId === 'magazine-color') return isLead ? '#9d174d' : '#4c1d95'
  return '#111827'
}

function colSpanClass(cols: number, isMobileReader: boolean): string {
  if (isMobileReader) return 'col-span-1'
  switch (cols) {
    case 8:
      return 'col-span-8'
    case 7:
      return 'col-span-7'
    case 6:
      return 'col-span-6'
    case 5:
      return 'col-span-5'
    case 4:
      return 'col-span-4'
    case 3:
      return 'col-span-3'
    case 2:
      return 'col-span-2'
    default:
      return 'col-span-2'
  }
}

/** প্রতি সারির কলাম সংখ্যা সবসময় ঠিক ৮ কলামে ব্যালেন্স করার ফাংশন */
function packItemsInto8ColRows(
  items: EpaperArticleItem[]
): Array<Array<{ item: EpaperArticleItem; cols: number }>> {
  const rows: Array<Array<{ item: EpaperArticleItem; cols: number }>> = []
  let currentRow: Array<{ item: EpaperArticleItem; cols: number }> = []
  let currentSum = 0

  for (const item of items) {
    const desired =
      item.colSpan && [2, 3, 4, 5, 6, 8].includes(item.colSpan)
        ? item.colSpan
        : item.span === 'wide' || item.span === 'anchor'
          ? 4
          : 2

    if (currentSum + desired > 8 && currentRow.length > 0) {
      const rem = 8 - currentSum
      if (rem > 0) currentRow[currentRow.length - 1].cols += rem
      rows.push(currentRow)
      currentRow = []
      currentSum = 0
    }

    const clamped = Math.min(8, desired)
    currentRow.push({ item, cols: clamped })
    currentSum += clamped

    if (currentSum >= 8) {
      rows.push(currentRow)
      currentRow = []
      currentSum = 0
    }
  }

  if (currentRow.length > 0) {
    const rem = 8 - currentSum
    if (rem > 0) {
      if (currentRow.length === 1) {
        currentRow[0].cols = 8
      } else if (currentRow.length === 2) {
        currentRow[0].cols = 4
        currentRow[1].cols = 4
      } else if (currentRow.length === 3) {
        currentRow[0].cols = 3
        currentRow[1].cols = 3
        currentRow[2].cols = 2
      } else {
        currentRow[currentRow.length - 1].cols += rem
      }
    }
    rows.push(currentRow)
  }

  return rows
}

function renderMasthead(
  activeTemplate: EpaperTemplateId,
  edition: EpaperEdition,
  orgNameBn: string,
  orgNameEn: string,
  orgLogoUrl: string,
  dates: ReturnType<typeof formatEpaperMastheadDates>,
  isMobileReader: boolean
) {
  const tpl = getTemplateMeta(activeTemplate)
  const isDailyStar = activeTemplate === 'daily-star'
  const isAmarDesh = activeTemplate === 'amar-desh'
  const isJugantor = activeTemplate === 'jugantor'
  const isKalerKantho = activeTemplate === 'kaler-kantho'

  return (
    <header
      style={{ backgroundColor: tpl.headerBgHex }}
      className="border-b-[3px] border-double border-slate-900 pb-1.5 mb-2.5"
    >
      {/* আমার দেশ স্টাইল সবুজ-লাল টপ বার */}
      {isAmarDesh && (
        <div className="h-1.5 w-full mb-1.5 flex">
          <div className="flex-1 bg-[#065f46]" />
          <div className="w-28 bg-[#c8102e]" />
          <div className="flex-1 bg-[#065f46]" />
        </div>
      )}

      {/* যুগান্তর স্টাইল টপ কুইক সেকশন বার */}
      {isJugantor && (
        <div className="bg-slate-900 text-white px-2.5 py-0.5 mb-1.5 flex items-center justify-between text-[10px] font-bold">
          <span>সত্যের সন্ধানে নির্ভীক · mbsturu.me</span>
          <span>{dates.fullLineBn}</span>
          <span>
            {FREQUENCY_LABELS[edition.frequency]} · {toBnDigits(edition.pages.length)} পৃষ্ঠা
          </span>
        </div>
      )}

      {/* মূল ম্যাস্টহেড: বাম কানের বক্স + বড় শিরোনাম + ডান কানের বক্স */}
      <div className="flex items-stretch justify-between gap-3 py-0.5">
        {/* বাম কানের বক্স */}
        <div
          className={`w-48 shrink-0 border border-slate-400 bg-slate-50/90 px-2.5 py-1.5 text-[10px] leading-snug text-slate-800 flex-col justify-between ${
            isMobileReader ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <div>
            <p className="font-black uppercase tracking-wide" style={{ color: tpl.accentHex }}>
              {isDailyStar ? 'CAMPUS BROADSHEET' : `${FREQUENCY_LABELS[edition.frequency]} সংস্করণ`}
            </p>
            <p className="font-bold text-slate-900 mt-0.5">{edition.editionLabel}</p>
            <p className="text-[9.5px] text-slate-600">{edition.volumeLabel || 'বর্ষ ১ • সংখ্যা ১'}</p>
          </div>
          <p className="text-[9.5px] font-bold text-slate-700 border-t border-slate-300 pt-0.5 mt-1">
            সন্তোষ · টাঙ্গাইল-১৯০২
          </p>
        </div>

        {/* কেন্দ্রের আসল পত্রিকার মতো বড় শিরোনাম */}
        <div className="flex-1 text-center flex flex-col items-center justify-center">
          <div className="inline-flex items-center gap-2 text-[10px] font-extrabold text-slate-700 mb-0.5">
            {isKalerKantho ? (
              <span className="border-b border-slate-400 px-2 pb-0.5 text-[#b91c1c]">
                আংশিক নয় পুরো সত্য
              </span>
            ) : (
              <span>{edition.tagline || 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা'}</span>
            )}
          </div>

          <div className="inline-flex items-center justify-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={orgLogoUrl || '/logo.png'}
              alt=""
              className={`${isMobileReader ? 'size-9 sm:size-12' : 'size-12'} object-contain shrink-0`}
            />
            <h2
              style={{
                color: isDailyStar || isKalerKantho || isJugantor ? '#0f172a' : tpl.accentHex,
              }}
              className={`font-serif font-black tracking-tight leading-none ${
                isMobileReader ? 'text-2xl sm:text-4xl' : 'text-[46px]'
              }`}
            >
              {isDailyStar ? orgNameEn : orgNameBn}
            </h2>
          </div>

          <p className="text-[10.5px] font-bold text-slate-700 mt-1">
            {dates.fullLineBn}
          </p>
        </div>

        {/* ডান কানের বক্স */}
        <div
          className={`w-48 shrink-0 border border-slate-400 bg-slate-50/90 px-2.5 py-1.5 text-right text-[10px] leading-snug text-slate-800 flex-col justify-between ${
            isMobileReader ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <div>
            <p className="font-black text-[11px]" style={{ color: tpl.secondaryHex }}>
              {dates.weekdayBn}
            </p>
            <p className="font-bold text-slate-900">
              আজ {toBnDigits(edition.pages.length)} পৃষ্ঠা
            </p>
          </div>
          <p className="text-[9.5px] font-bold text-slate-700 border-t border-slate-300 pt-0.5 mt-1">
            ওয়েব: mbsturu.me
          </p>
        </div>
      </div>

      {/* ভেতরের পাতার কুইক সেকশন স্ট্রিপ */}
      <div className="mt-1.5 pt-1 border-t border-slate-400 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-800">
        {edition.pages.slice(0, 6).map((pg) => (
          <span key={pg.id} className="inline-flex items-center gap-1">
            <span style={{ color: tpl.accentHex }}>▪</span>
            <span>
              {pg.sectionTitle} ({toBnDigits(pg.pageNumber)})
            </span>
          </span>
        ))}
      </div>
    </header>
  )
}

function renderInnerHeader(
  activeTemplate: EpaperTemplateId,
  page: EpaperPage,
  orgNameBn: string,
  orgNameEn: string,
  dates: ReturnType<typeof formatEpaperMastheadDates>
) {
  const tpl = getTemplateMeta(activeTemplate)
  const isDailyStar = activeTemplate === 'daily-star'
  const isMagazine = activeTemplate === 'magazine-color' || page.layout === 'feature'
  const isJugantor = activeTemplate === 'jugantor'

  if (isMagazine) {
    return (
      <header className="mb-2.5">
        <div
          style={{
            background: `linear-gradient(90deg, ${tpl.accentHex} 0%, ${tpl.secondaryHex} 100%)`,
          }}
          className="hero-daylight-dark-surface flex flex-wrap items-center justify-between gap-2 text-white px-4 py-1.5"
        >
          <span className="font-serif text-lg font-black tracking-wide">{page.sectionTitle}</span>
          <span className="text-[10.5px] font-semibold opacity-95">
            {dates.weekdayBn} • {dates.gregorianBn} • {dates.bengaliBn}
          </span>
          <span className="text-xs font-bold">
            {orgNameBn} • পাতা {toBnDigits(page.pageNumber)}
          </span>
        </div>
      </header>
    )
  }

  if (isDailyStar) {
    return (
      <header className="mb-2.5 border-t-2 border-b-[3px] border-slate-900 py-1 flex items-center justify-between text-xs font-bold text-slate-900">
        <span className="uppercase tracking-widest font-serif text-lg font-black">
          {page.sectionTitle}
        </span>
        <span className="text-[11px] font-normal text-slate-700">
          {orgNameEn} | {dates.gregorianBn}
        </span>
        <span className="bg-slate-900 text-white px-2.5 py-0.5 font-black">
          PAGE {toBnDigits(page.pageNumber)}
        </span>
      </header>
    )
  }

  // কালের কণ্ঠ / যুগান্তর / আমার দেশ আসল ইনার পেজ ফোলিও বার
  return (
    <header className="mb-2.5">
      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 border-b border-slate-300 pb-0.5 mb-1">
        <span>
          {dates.weekdayBn} · {dates.gregorianBn} · {dates.bengaliBn}
        </span>
        <span>{orgNameBn} · mbsturu.me</span>
      </div>
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1">
        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: isJugantor ? tpl.secondaryHex : tpl.accentHex }}
            className="hero-daylight-dark-surface px-2.5 py-0.5 text-white font-black text-sm leading-none"
          >
            {toBnDigits(page.pageNumber)}
          </span>
          <h3
            style={{ color: isJugantor ? '#0f172a' : tpl.accentHex }}
            className="font-serif text-[22px] font-black leading-none"
          >
            {page.sectionTitle}
          </h3>
        </div>
        <span className="font-serif text-xs font-black text-slate-800">{orgNameBn}</span>
      </div>
    </header>
  )
}

function ArticleCell({
  item,
  activeTemplate,
  isEditorial,
  isMobileReader,
  assignedCols,
  onSelectArticle,
}: {
  item: EpaperArticleItem
  activeTemplate: EpaperTemplateId
  isEditorial: boolean
  isMobileReader: boolean
  assignedCols?: number
  onSelectArticle?: (item: EpaperArticleItem) => void
}) {
  const tpl = getTemplateMeta(activeTemplate)
  const isLead = item.span === 'lead'
  const isSecondLead = item.span === 'second-lead'
  const isWide = item.span === 'wide' || item.span === 'anchor' || (assignedCols ?? 0) >= 3
  const isBox = item.span === 'box'

  const headlineColor = getHeadlineColor(activeTemplate, item.span, isBox)

  // ১. কালের কণ্ঠ / যুগান্তর আসল লিড নিউজ লেআউট (শিরোনাম ওপরে, নিচে বামে ২-কলাম লেখা ও ডানে ছবি+বুলেট বক্স)
  if (isLead && !isMobileReader) {
    return (
      <article
        onClick={() => onSelectArticle?.(item)}
        className={`print:break-inside-avoid flex flex-col justify-between h-full ${
          onSelectArticle ? 'cursor-pointer hover:bg-amber-50/40 transition' : ''
        }`}
      >
        <div>
          {(item.kicker || item.category) && (
            <span
              style={{ color: tpl.accentHex }}
              className="inline-block text-[10px] font-black uppercase tracking-wider mb-0.5"
            >
              ■ {item.kicker || item.category}
            </span>
          )}

          <h3
            style={{ color: headlineColor }}
            className="font-serif font-black text-[34px] leading-[1.12] mb-2"
          >
            {item.title}
          </h3>

          <div className="grid grid-cols-5 gap-3 items-start">
            {/* বাম ২ কলাম: প্রতিবেদক + ঘন প্রিন্ট টেক্সট */}
            <div className={item.imageUrl || (item.highlights && item.highlights.length > 0) ? 'col-span-2' : 'col-span-5 columns-2 gap-3.5'}>
              {item.subtitle && (
                <p className="text-[11.5px] font-bold text-slate-700 mb-1 leading-snug">
                  {item.subtitle}
                </p>
              )}
              {item.author && (
                <p className="text-[10px] font-bold text-slate-600 mb-1 inline-flex items-center gap-1">
                  <User className="size-2.5" />
                  <span>{item.author} ▸</span>
                </p>
              )}
              <div className="font-normal text-justify text-[11.5px] leading-[1.38] text-slate-900 whitespace-pre-line">
                {item.excerpt}
              </div>
            </div>

            {/* ডান ৩ কলাম: ছবি + ক্যাপশন + বুলেট বক্স */}
            {(item.imageUrl || (item.highlights && item.highlights.length > 0)) && (
              <div className="col-span-3 space-y-1.5">
                {item.imageUrl && (
                  <figure className="border border-slate-300 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-[176px] object-cover"
                    />
                    {item.imageCaption && (
                      <figcaption className="px-1.5 py-0.5 text-[9.5px] font-normal text-slate-700 bg-slate-50 border-t border-slate-200 leading-tight">
                        {item.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                {item.highlights && item.highlights.length > 0 && (
                  <ul
                    className={`border p-2 space-y-0.5 text-[10.5px] font-bold leading-snug ${
                      activeTemplate === 'jugantor'
                        ? 'bg-[#e0f2fe]/80 border-[#7dd3fc] text-slate-900'
                        : 'bg-[#f1f5f9] border-slate-300 text-slate-900'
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
          </div>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-bold">
          {item.jumpNote ? (
            <span style={{ color: tpl.accentHex }}>{item.jumpNote}</span>
          ) : (
            <span />
          )}
          {onSelectArticle && (
            <span
              style={{ color: tpl.secondaryHex }}
              className="inline-flex items-center gap-0.5 hover:underline"
            >
              <span>পড়ুন</span>
              <ArrowRight className="size-2.5" />
            </span>
          )}
        </div>
      </article>
    )
  }

  // ২. ৮-কলাম পূর্ণ প্রস্থের বটম অ্যাঙ্কর রিপোর্ট
  if (!isMobileReader && (assignedCols ?? 0) >= 6 && item.imageUrl && !isBox) {
    return (
      <article
        onClick={() => onSelectArticle?.(item)}
        className={`print:break-inside-avoid grid grid-cols-8 gap-3 ${
          onSelectArticle ? 'cursor-pointer hover:bg-amber-50/40 transition' : ''
        }`}
      >
        <div className="col-span-3">
          <figure className="border border-slate-300 bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.imageUrl} alt={item.title} className="w-full h-36 object-cover" />
            {item.imageCaption && (
              <figcaption className="px-1.5 py-0.5 text-[9.5px] font-normal text-slate-600 bg-slate-50 border-t border-slate-200 leading-tight">
                {item.imageCaption}
              </figcaption>
            )}
          </figure>
        </div>

        <div className="col-span-5 flex flex-col justify-between">
          <div>
            {(item.kicker || item.category) && (
              <span
                style={{ color: tpl.accentHex }}
                className="inline-block text-[10px] font-black uppercase tracking-wider mb-0.5"
              >
                ■ {item.kicker || item.category}
              </span>
            )}
            <h3
              style={{ color: headlineColor }}
              className="font-serif font-black text-[20px] leading-[1.18] mb-1"
            >
              {item.title}
            </h3>
            {item.author && (
              <p className="text-[10px] font-bold text-slate-600 mb-0.5 inline-flex items-center gap-1">
                <User className="size-2.5" />
                <span>{item.author} ▸</span>
              </p>
            )}
            <div className="font-normal text-justify text-[11.5px] leading-[1.38] text-slate-900 columns-2 gap-3.5 whitespace-pre-line">
              {item.excerpt}
            </div>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-bold">
            {item.jumpNote ? (
              <span style={{ color: tpl.accentHex }}>{item.jumpNote}</span>
            ) : (
              <span />
            )}
            {onSelectArticle && (
              <span
                style={{ color: tpl.secondaryHex }}
                className="inline-flex items-center gap-0.5 hover:underline"
              >
                <span>পড়ুন</span>
                <ArrowRight className="size-2.5" />
              </span>
            )}
          </div>
        </div>
      </article>
    )
  }

  // ৩. সাধারণ কলাম, সেকেন্ড লিড ও হাইলাইট বক্স
  // ২-কলাম ছোট খবরে ছবি টেক্সটের বাম পাশে ফ্লোট করা (যাতে আসল পত্রিকার মতো ঘন কলাম হয়)
  const useFloatedThumb = !isMobileReader && !isSecondLead && !isWide && !isBox && (assignedCols ?? 2) <= 2

  return (
    <article
      onClick={() => onSelectArticle?.(item)}
      className={`print:break-inside-avoid flex flex-col justify-between h-full ${
        isBox
          ? `border p-2.5 ${highlightBoxClasses(item.highlightColor, activeTemplate)}`
          : 'bg-transparent'
      } ${onSelectArticle ? 'cursor-pointer hover:bg-amber-50/40 transition' : ''}`}
    >
      <div>
        {(item.kicker || item.category) && (
          <span
            style={{ color: isBox ? 'inherit' : tpl.accentHex }}
            className="inline-block text-[9.5px] font-black uppercase tracking-wider mb-0.5 opacity-90"
          >
            ■ {item.kicker || item.category}
          </span>
        )}

        <h3
          style={{ color: headlineColor }}
          className={`font-serif font-black leading-[1.16] mb-1 ${
            isLead
              ? 'text-[24px] sm:text-[30px]'
              : isSecondLead
                ? isMobileReader
                  ? 'text-[19px] sm:text-[22px]'
                  : 'text-[21px]'
                : isWide
                  ? 'text-[17.5px]'
                  : isBox
                    ? 'text-[15.5px]'
                    : 'text-[15px]'
          }`}
        >
          {item.title}
        </h3>

        {item.subtitle && (
          <p className="text-[11px] font-bold text-slate-700 mb-1 leading-snug">
            {item.subtitle}
          </p>
        )}

        {isEditorial && !isBox && item.highlights && item.highlights.length > 0 && (
          <div className="my-1.5 border-l-2 border-slate-800 pl-2 italic text-[11px] font-semibold text-slate-700 flex items-start gap-1">
            <Quote className="size-3 shrink-0 mt-0.5 opacity-60" />
            <span>{item.highlights[0]}</span>
          </div>
        )}

        {item.imageUrl && !useFloatedThumb && (
          <figure className="mb-1.5 border border-slate-300 bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.title}
              className={`w-full object-cover ${
                isLead
                  ? 'max-h-56'
                  : isSecondLead
                    ? 'h-[120px]'
                    : isWide
                      ? 'h-[108px]'
                      : 'h-[92px]'
              }`}
            />
            {item.imageCaption && !isBox && (
              <figcaption className="px-1.5 py-0.5 text-[9px] font-normal text-slate-600 bg-slate-50 border-t border-slate-200 leading-tight line-clamp-1">
                {item.imageCaption}
              </figcaption>
            )}
          </figure>
        )}

        {!isEditorial && item.highlights && item.highlights.length > 0 && (
          <ul
            className={`my-1.5 border p-1.5 space-y-0.5 text-[10px] font-bold leading-snug ${
              activeTemplate === 'jugantor'
                ? 'bg-sky-50/80 border-sky-300 text-slate-900'
                : 'bg-slate-100/90 border-slate-300 text-slate-900'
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
          <p className="text-[10px] font-bold text-slate-600 mb-0.5 inline-flex items-center gap-1">
            <User className="size-2.5" />
            <span>{item.author} ▸</span>
          </p>
        )}

        <div
          className={`font-normal whitespace-pre-line text-slate-900 ${
            isMobileReader
              ? 'text-[13.5px] leading-[1.68] text-left'
              : `text-[11px] leading-[1.36] text-justify ${
                  isWide ? 'columns-2 gap-3' : ''
                }`
          }`}
        >
          {useFloatedThumb && item.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt={item.title}
              className="float-left w-[94px] h-[72px] object-cover border border-slate-300 mr-2 mb-1"
            />
          )}
          {item.excerpt}
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-bold clear-both">
        {item.jumpNote ? (
          <span style={{ color: tpl.accentHex }} className="inline-flex items-center gap-0.5">
            {item.jumpNote}
          </span>
        ) : (
          <span />
        )}
        {onSelectArticle && (
          <span
            style={{ color: tpl.secondaryHex }}
            className="inline-flex items-center gap-0.5 hover:underline"
          >
            <span>পড়ুন</span>
            <ArrowRight className="size-2.5" />
          </span>
        )}
      </div>
    </article>
  )
}

function BroadsheetPaperInner({
  edition,
  page,
  orgNameBn,
  orgNameEn,
  orgLogoUrl,
  isMobileReader,
  onSelectArticle,
  onSelectHotspot,
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn: string
  orgNameEn: string
  orgLogoUrl: string
  isMobileReader: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
  onSelectHotspot?: (hotspot: EpaperHotspot, page: EpaperPage) => void
}) {
  const activeTemplate: EpaperTemplateId = page.templateId || edition.templateId || 'kaler-kantho'
  const tpl = getTemplateMeta(activeTemplate)
  const dates = formatEpaperMastheadDates(edition.date)
  const corner = useMemo(() => getEpaperCornerInfo(edition.date), [edition.date])
  const isFrontPage = page.pageNumber === 1 || page.layout === 'front'
  const isBackPage = page.layout === 'back' || page.pageNumber === edition.pages.length
  const isEditorial = page.layout === 'editorial'

  if (page.pageMode === 'image' && page.pageImageUrl) {
    const hotspots = page.hotspots || []
    return (
      <div className="relative w-full bg-white border border-slate-400 shadow-md print:shadow-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={page.pageImageUrl}
          alt={`পাতা ${toBnDigits(page.pageNumber)} — ${page.sectionTitle}`}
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

  const leadItem = page.items.find((it) => it.span === 'lead') || null
  const secondLeadItem = page.items.find((it) => it.span === 'second-lead') || null
  const boxItems = page.items.filter((it) => it.span === 'box')
  const regularItems = page.items.filter(
    (it) => it.id !== leadItem?.id && it.id !== secondLeadItem?.id && it.span !== 'box'
  )

  const packedRows = useMemo(() => packItemsInto8ColRows(regularItems), [regularItems])
  const otherPagesIndex = edition.pages.filter((p) => p.pageNumber !== 1).slice(0, 7)

  return (
    <div
      style={{ backgroundColor: tpl.paperTintHex, color: '#111827' }}
      className={`w-full border border-slate-600 shadow-md font-sans print:shadow-none ${
        isMobileReader ? 'p-3.5 sm:p-5' : 'p-3.5'
      }`}
    >
      {isFrontPage
        ? renderMasthead(activeTemplate, edition, orgNameBn, orgNameEn, orgLogoUrl, dates, isMobileReader)
        : renderInnerHeader(activeTemplate, page, orgNameBn, orgNameEn, dates)}

      {page.items.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-300 text-slate-500">
          <Newspaper className="size-10 mx-auto mb-2 opacity-40" />
          <p className="font-bold">এই পাতায় এখনো কোনো সংবাদ যুক্ত করা হয়নি।</p>
        </div>
      ) : isEditorial ? (
        <div className="space-y-2.5">
          <div
            className={`grid gap-0 border-b border-slate-400 pb-2.5 ${
              isMobileReader ? 'grid-cols-1 gap-3' : 'grid-cols-8'
            }`}
          >
            <aside
              className={`${
                isMobileReader
                  ? 'col-span-1'
                  : 'col-span-2 border-r border-slate-300 pr-2.5'
              } bg-amber-50/75 border border-amber-300 p-2 text-[10.5px] flex flex-col justify-between space-y-2`}
            >
              <div className="space-y-1.5">
                <p
                  style={{ borderColor: tpl.accentHex, color: tpl.accentHex }}
                  className="font-serif text-base font-black border-b-2 pb-1"
                >
                  সম্পাদকীয় বিভাগ
                </p>
                <p className="font-normal text-slate-800 leading-snug">
                  {orgNameBn}-এর মতামত ও বিশ্লেষণ পাতায় প্রকাশিত সকল নিবন্ধ লেখকের নিজস্ব
                  চিন্তাধারা। ক্যাম্পাস ও জাতীয় বিভিন্ন বিষয়ে মতামত পাঠাতে ইমেইল করুন।
                </p>
              </div>
              <p className="font-bold text-[9.5px] text-slate-700 pt-1 border-t border-amber-200">
                ইমেইল: mbstureportersunity@gmail.com
              </p>
            </aside>

            {leadItem && (
              <div
                className={
                  isMobileReader
                    ? 'col-span-1 border-b border-slate-300 pb-2.5'
                    : `${boxItems.length > 0 ? 'col-span-4 border-r border-slate-300 pr-2.5' : 'col-span-6'} pl-2.5`
                }
              >
                <ArticleCell
                  item={leadItem}
                  activeTemplate={activeTemplate}
                  isEditorial
                  isMobileReader={isMobileReader}
                  onSelectArticle={onSelectArticle}
                />
              </div>
            )}

            {boxItems.length > 0 && (
              <div
                className={
                  isMobileReader ? 'col-span-1 space-y-2.5' : 'col-span-2 pl-2.5 space-y-2.5'
                }
              >
                {boxItems.map((box) => (
                  <ArticleCell
                    key={box.id}
                    item={box}
                    activeTemplate={activeTemplate}
                    isEditorial
                    isMobileReader={isMobileReader}
                    onSelectArticle={onSelectArticle}
                  />
                ))}
              </div>
            )}
          </div>

          {regularItems.length > 0 && (
            <div className={`grid gap-2.5 ${isMobileReader ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {regularItems.map((item, idx) => (
                <div
                  key={item.id}
                  className={
                    isMobileReader
                      ? 'border-b border-slate-300 pb-2.5 last:border-0'
                      : `border-b border-slate-300 pb-2.5 ${
                          idx % 2 === 0 ? 'border-r pr-2.5' : 'pl-1'
                        }`
                  }
                >
                  <ArticleCell
                    item={item}
                    activeTemplate={activeTemplate}
                    isEditorial
                    isMobileReader={isMobileReader}
                    onSelectArticle={onSelectArticle}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* ১. ওপরের লিড সেকশন */}
          {(leadItem || secondLeadItem || boxItems.length > 0) && (
            <div
              className={`grid gap-0 border-b border-slate-400 pb-2.5 ${
                isMobileReader ? 'grid-cols-1 gap-3' : 'grid-cols-8'
              }`}
            >
              {leadItem && (
                <div
                  className={
                    isMobileReader
                      ? 'col-span-1 border-b border-slate-300 pb-2.5'
                      : `${
                          secondLeadItem || boxItems.length > 0
                            ? 'col-span-5 border-r border-slate-300 pr-2.5'
                            : 'col-span-8'
                        }`
                  }
                >
                  <ArticleCell
                    item={leadItem}
                    activeTemplate={activeTemplate}
                    isEditorial={false}
                    isMobileReader={isMobileReader}
                    onSelectArticle={onSelectArticle}
                  />
                </div>
              )}

              {(secondLeadItem || boxItems.length > 0) && (
                <div
                  className={
                    isMobileReader
                      ? 'col-span-1 space-y-2.5'
                      : `${leadItem ? 'col-span-3 pl-2.5' : 'col-span-8'} space-y-2.5`
                  }
                >
                  {secondLeadItem && (
                    <div className={boxItems.length > 0 ? 'border-b border-slate-300 pb-2' : ''}>
                      <ArticleCell
                        item={secondLeadItem}
                        activeTemplate={activeTemplate}
                        isEditorial={false}
                        isMobileReader={isMobileReader}
                        onSelectArticle={onSelectArticle}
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
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ২. ব্যালেন্সড ৮-কলাম সারিবদ্ধ গ্রিড */}
          {isMobileReader ? (
            <div className="space-y-3">
              {regularItems.map((item) => (
                <div key={item.id} className="border-b border-slate-300 pb-3 last:border-0">
                  <ArticleCell
                    item={item}
                    activeTemplate={activeTemplate}
                    isEditorial={false}
                    isMobileReader
                    onSelectArticle={onSelectArticle}
                  />
                </div>
              ))}
            </div>
          ) : (
            packedRows.map((row, rowIdx) => (
              <div
                key={rowIdx}
                className={`grid grid-cols-8 gap-0 ${
                  rowIdx < packedRows.length - 1 ? 'border-b border-slate-300 pb-2.5' : ''
                }`}
              >
                {row.map(({ item, cols }, cellIdx) => {
                  const isFirst = cellIdx === 0
                  const isLast = cellIdx === row.length - 1
                  return (
                    <div
                      key={item.id}
                      className={`${colSpanClass(cols, false)} ${
                        isFirst ? 'pr-2.5' : isLast ? 'pl-2.5' : 'px-2.5'
                      } ${!isLast ? 'border-r border-slate-300' : ''}`}
                    >
                      <ArticleCell
                        item={item}
                        activeTemplate={activeTemplate}
                        isEditorial={false}
                        isMobileReader={false}
                        assignedCols={cols}
                        onSelectArticle={onSelectArticle}
                      />
                    </div>
                  )
                })}
              </div>
            ))
          )}

          {/* ৩. প্রথম ও শেষ পাতার নিচের তথ্য বক্স */}
          {(isFrontPage || isBackPage) && (
            <div
              className={`print:break-inside-avoid grid gap-2.5 pt-2 border-t-2 border-slate-800 ${
                isMobileReader ? 'grid-cols-1' : 'grid-cols-3'
              }`}
            >
              <div className="border border-emerald-800/40 bg-emerald-50/70 p-1.5 text-[10px]">
                <p
                  style={{ backgroundColor: '#065f46' }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1 text-[10px]"
                >
                  নামাজের সময়সূচি (সন্তোষ, টাঙ্গাইল)
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-bold text-slate-800">
                  {corner.prayerTimes.map((pt) => (
                    <div
                      key={pt.label}
                      className="flex justify-between border-b border-emerald-200/80 py-0.5"
                    >
                      <span>{pt.label}</span>
                      <span className="text-emerald-900">{pt.time}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-b border-emerald-200/80 py-0.5">
                    <span>সূর্যোদয়</span>
                    <span className="text-amber-800">{corner.sunrise}</span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-400 bg-slate-50 p-1.5 text-[10px]">
                <p
                  style={{ backgroundColor: tpl.accentHex }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1 text-[10px]"
                >
                  ভেতরের পাতায় কী থাকছে
                </p>
                <ul className="space-y-0.5 font-bold text-slate-800">
                  {otherPagesIndex.map((pg) => (
                    <li
                      key={pg.id}
                      className="flex justify-between gap-1 truncate border-b border-slate-200 pb-0.5 last:border-0"
                    >
                      <span className="truncate">{pg.sectionTitle}</span>
                      <span style={{ color: tpl.accentHex }} className="shrink-0">
                        পাতা {toBnDigits(pg.pageNumber)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-slate-400 bg-amber-50/50 p-1.5 text-[10px] flex flex-col justify-between text-slate-800">
                <div>
                  <p
                    className="font-black text-[10.5px] flex items-center gap-1"
                    style={{ color: tpl.secondaryHex }}
                  >
                    <Clock className="size-3" />
                    <span>{orgNameBn}</span>
                  </p>
                  <p className="mt-0.5 font-normal leading-snug text-slate-700">
                    মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ক্যাম্পাস সাংবাদিকদের
                    প্রতিদিনের ডিজিটাল ও প্রিন্ট সংস্করণ।
                  </p>
                </div>
                <p className="mt-1 pt-1 border-t border-amber-200 font-bold text-[9.5px] text-slate-700">
                  কক্ষ ২১৪, ছাত্র কল্যাণ ভবন, মাভাবিপ্রবি · mbsturu.me
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* প্রিন্ট ইমপ্রিন্ট ফুটার */}
      <footer className="mt-2.5 pt-1 border-t-2 border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-bold text-slate-700">
        <span>
          প্রকাশক: {orgNameBn} ({orgNameEn}) • {FREQUENCY_LABELS[edition.frequency]} সংস্করণ
        </span>
        <span>
          পৃষ্ঠা {toBnDigits(page.pageNumber)} / {toBnDigits(edition.pages.length)} · বিস্তারিত পড়তে
          যেকোনো সংবাদে ক্লিক করুন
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
  forPrint = false,
  readMode = 'broadsheet',
  zoomLevel = 1,
  onSelectArticle,
  onSelectHotspot,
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
  }, [shouldScale, compact, page.id, page.items.length, page.pageMode, page.pageImageUrl, edition.templateId])

  // প্রিন্ট / PDF মোড: সম্পূর্ণ ১১২০px ব্রডশিট জুম-স্কেলে (০.৬১) সরাসরি ১ পাতায় ফিট করা
  if (forPrint) {
    return (
      <div
        style={{
          width: `${BROADSHEET_BASE_WIDTH}px`,
          zoom: 0.61,
        }}
        className="mx-auto bg-white"
      >
        <BroadsheetPaperInner
          edition={edition}
          page={page}
          orgNameBn={orgNameBn}
          orgNameEn={orgNameEn}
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
        orgNameEn={orgNameEn}
        orgLogoUrl={orgLogoUrl}
        isMobileReader
        onSelectArticle={onSelectArticle}
        onSelectHotspot={onSelectHotspot}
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
            orgNameEn={orgNameEn}
            orgLogoUrl={orgLogoUrl}
            isMobileReader={false}
            onSelectArticle={compact ? undefined : onSelectArticle}
            onSelectHotspot={compact ? undefined : onSelectHotspot}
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
