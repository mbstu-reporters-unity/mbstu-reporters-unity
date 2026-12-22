'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Clock, Newspaper, Quote, Sparkles, User } from 'lucide-react'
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

function highlightBoxClasses(color?: EpaperHighlightColor): string {
  switch (color) {
    case 'sky':
      return 'bg-[#eff6ff] border-[#93c5fd] text-[#0c4a6e]'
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

function getHeadlineColor(
  templateId: EpaperTemplateId,
  span: EpaperArticleItem['span'],
  isBox: boolean
): string {
  if (isBox) return 'inherit'
  const isLead = span === 'lead'
  const isSecond = span === 'second-lead'
  if (templateId === 'kaler-kantho') return isLead ? '#b91c1c' : isSecond ? '#0f172a' : '#111827'
  if (templateId === 'amar-desh') return isLead ? '#c8102e' : isSecond ? '#065f46' : '#0f172a'
  if (templateId === 'jugantor') return isLead ? '#0f172a' : isSecond ? '#991b1b' : '#1e293b'
  if (templateId === 'magazine-color') return isLead ? '#9d174d' : '#4c1d95'
  return '#111827'
}

function colSpanClass(cols: number, isMobileReader: boolean): string {
  if (isMobileReader) {
    if (cols >= 5) return 'md:col-span-8'
    if (cols === 4) return 'sm:col-span-4'
    if (cols === 3) return 'sm:col-span-4'
    return 'sm:col-span-2'
  }
  switch (cols) {
    case 8:
      return 'col-span-8'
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

function renderMasthead(
  activeTemplate: EpaperTemplateId,
  edition: EpaperEdition,
  orgNameBn: string,
  orgNameEn: string,
  orgLogoUrl: string,
  dates: ReturnType<typeof formatEpaperMastheadDates>
) {
  const tpl = getTemplateMeta(activeTemplate)
  const isDailyStar = activeTemplate === 'daily-star'
  const isAmarDesh = activeTemplate === 'amar-desh'
  const isJugantor = activeTemplate === 'jugantor'
  const isKalerKantho = activeTemplate === 'kaler-kantho'

  return (
    <header
      style={{ backgroundColor: tpl.headerBgHex }}
      className="border-b-[3px] border-slate-900 pb-2.5 mb-3"
    >
      {/* আমার দেশ / ডেইলি স্টার স্টাইল টপ স্ট্রিপ */}
      {isAmarDesh && (
        <div className="h-1.5 w-full mb-1.5 flex">
          <div className="flex-1 bg-[#065f46]" />
          <div className="w-24 bg-[#c8102e]" />
          <div className="flex-1 bg-[#065f46]" />
        </div>
      )}

      {/* প্রি-হেডার মেটা লাইন */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-400 pb-1 mb-2 text-[11px] font-bold text-slate-800">
        <span>{edition.volumeLabel || 'বর্ষ ১ • অনলাইন প্রিন্ট সংস্করণ'}</span>
        <span>{dates.fullLineBn}</span>
        <span>
          {FREQUENCY_LABELS[edition.frequency]} • {edition.editionLabel} • মোট{' '}
          {toBnDigits(edition.pages.length)} পৃষ্ঠা
        </span>
      </div>

      {/* মূল সংবাদপত্র শিরোনাম + বাম ও ডান কানের বক্স */}
      <div className="flex items-stretch justify-between gap-3 py-0.5">
        {/* বাম কানের বক্স */}
        <div className="w-48 shrink-0 border border-slate-400 bg-slate-50/90 p-2 text-[10.5px] leading-snug text-slate-800 hidden sm:flex flex-col justify-between">
          <div>
            <p className="font-black uppercase tracking-wide" style={{ color: tpl.accentHex }}>
              {isDailyStar ? 'CAMPUS DAILY' : `${FREQUENCY_LABELS[edition.frequency]} ই-পেপার`}
            </p>
            <p className="font-bold text-slate-900 mt-0.5">{edition.editionLabel}</p>
          </div>
          <p className="text-[10px] font-semibold text-slate-600 border-t border-slate-200 pt-1 mt-1">
            মাভাবিপ্রবি · সন্তোষ, টাঙ্গাইল
          </p>
        </div>

        {/* কেন্দ্রের ম্যাস্টহেড */}
        <div className="flex-1 text-center flex flex-col items-center justify-center">
          {isKalerKantho && (
            <p className="text-[10.5px] font-extrabold tracking-widest text-slate-600 mb-0.5">
              আংশিক নয় পুরো সত্য
            </p>
          )}
          <div className="inline-flex items-center justify-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={orgLogoUrl || '/logo.png'}
              alt=""
              className="size-11 sm:size-12 object-contain shrink-0"
            />
            <h2
              style={{ color: isDailyStar ? '#111827' : tpl.accentHex }}
              className="font-serif text-3xl sm:text-5xl font-black tracking-tight leading-none"
            >
              {isDailyStar ? orgNameEn : orgNameBn}
            </h2>
          </div>
          <p
            style={{ color: tpl.secondaryHex }}
            className="text-[11.5px] font-bold mt-1 tracking-wide"
          >
            {edition.tagline || 'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা'}
          </p>
        </div>

        {/* ডান কানের বক্স */}
        <div className="w-48 shrink-0 border border-slate-400 bg-slate-50/90 p-2 text-right text-[10.5px] leading-snug text-slate-800 hidden sm:flex flex-col justify-between">
          <div>
            <p className="font-black" style={{ color: tpl.secondaryHex }}>
              {dates.weekdayBn}
            </p>
            <p className="font-bold">{dates.gregorianBn}</p>
          </div>
          <p className="text-[10px] font-semibold text-slate-600 border-t border-slate-200 pt-1 mt-1">
            {isJugantor ? 'mbsturu.me' : dates.bengaliBn}
          </p>
        </div>
      </div>

      {/* ভেতরের পাতার কুইক পয়েন্টার স্ট্রিপ (যুগান্তর/কালের কণ্ঠের মতো) */}
      <div className="mt-2 pt-1 border-t border-slate-400 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold text-slate-700">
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
  edition: EpaperEdition,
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
      <header className="mb-3">
        <div
          style={{
            background: `linear-gradient(90deg, ${tpl.accentHex} 0%, ${tpl.secondaryHex} 100%)`,
          }}
          className="hero-daylight-dark-surface flex flex-wrap items-center justify-between gap-2 text-white px-4 py-2"
        >
          <span className="font-serif text-xl font-black tracking-wide">{page.sectionTitle}</span>
          <span className="text-[11px] font-semibold opacity-95">
            {dates.weekdayBn} • {dates.gregorianBn} • {dates.bengaliBn}
          </span>
          <span className="text-xs font-bold">
            {orgNameBn} • পৃষ্ঠা {toBnDigits(page.pageNumber)}
          </span>
        </div>
      </header>
    )
  }

  if (isDailyStar) {
    return (
      <header className="mb-3 border-t-2 border-b-[3px] border-slate-900 py-1.5 flex items-center justify-between text-xs font-bold text-slate-900">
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

  return (
    <header className="mb-3 border-b-2 border-slate-900 pb-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-800">
        <span className="flex items-center gap-2">
          <span
            style={{ backgroundColor: isJugantor ? tpl.secondaryHex : tpl.accentHex }}
            className="hero-daylight-dark-surface px-2.5 py-0.5 text-white font-black text-sm"
          >
            {toBnDigits(page.pageNumber)}
          </span>
          <span
            className="font-serif text-xl font-black tracking-tight"
            style={{ color: tpl.accentHex }}
          >
            {page.sectionTitle}
          </span>
        </span>
        <span className="text-[11px] font-semibold text-slate-600">
          {dates.weekdayBn} • {dates.gregorianBn} • {dates.bengaliBn}
        </span>
        <span className="font-serif text-sm font-black text-slate-900">
          {orgNameBn} · mbsturu.me
        </span>
      </div>
    </header>
  )
}

function ArticleCell({
  item,
  activeTemplate,
  isEditorial,
  onSelectArticle,
}: {
  item: EpaperArticleItem
  activeTemplate: EpaperTemplateId
  isEditorial: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
}) {
  const tpl = getTemplateMeta(activeTemplate)
  const isLead = item.span === 'lead'
  const isSecondLead = item.span === 'second-lead'
  const isWide = item.span === 'wide' || item.span === 'anchor'
  const isBox = item.span === 'box'

  const headlineColor = getHeadlineColor(activeTemplate, item.span, isBox)

  return (
    <article
      onClick={() => onSelectArticle?.(item)}
      className={`print:break-inside-avoid flex flex-col justify-between ${
        isBox
          ? `border p-2.5 ${highlightBoxClasses(item.highlightColor)}`
          : 'bg-transparent'
      } ${onSelectArticle ? 'cursor-pointer hover:bg-amber-50/40 transition' : ''}`}
    >
      <div>
        {/* কিকার / শোল্ডার */}
        {(item.kicker || item.category) && (
          <span
            style={{ color: isBox ? 'inherit' : tpl.accentHex }}
            className="inline-block text-[10px] font-black uppercase tracking-wider mb-0.5 opacity-90"
          >
            ■ {item.kicker || item.category}
          </span>
        )}

        {/* শিরোনাম */}
        <h3
          style={{ color: headlineColor }}
          className={`font-serif font-black leading-[1.18] mb-1 ${
            isLead
              ? 'text-[28px] sm:text-[32px]'
              : isSecondLead
                ? 'text-[20px] sm:text-[22px]'
                : isWide
                  ? 'text-[18px]'
                  : isBox
                    ? 'text-[16px]'
                    : 'text-[15px]'
          }`}
        >
          {item.title}
        </h3>

        {item.subtitle && (
          <p className="text-[12px] font-bold text-slate-700 mb-1.5 leading-snug">
            {item.subtitle}
          </p>
        )}

        {/* সম্পাদকীয় কোটেশন স্টাইল */}
        {isEditorial && !isBox && item.highlights && item.highlights.length > 0 && (
          <div className="my-1.5 border-l-2 border-slate-800 pl-2 italic text-[11.5px] font-semibold text-slate-700 flex items-start gap-1">
            <Quote className="size-3 shrink-0 mt-0.5 opacity-60" />
            <span>{item.highlights[0]}</span>
          </div>
        )}

        {/* ছবি */}
        {item.imageUrl && (
          <figure className="mb-1.5 border border-slate-300 bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.title}
              className={`w-full object-cover ${
                isLead ? 'max-h-64' : isSecondLead ? 'h-40' : isWide ? 'h-36' : 'h-28'
              }`}
            />
            {item.imageCaption && (
              <figcaption className="px-1.5 py-0.5 text-[9.5px] font-normal text-slate-600 bg-slate-50 border-t border-slate-200 leading-tight">
                {item.imageCaption}
              </figcaption>
            )}
          </figure>
        )}

        {/* কালের কণ্ঠ / যুগান্তর স্টাইল বুলেট হাইলাইট বক্স */}
        {!isEditorial && item.highlights && item.highlights.length > 0 && (
          <ul
            className={`my-2 border p-2 space-y-1 text-[11px] font-bold leading-snug ${
              activeTemplate === 'jugantor'
                ? 'bg-sky-50/80 border-sky-300 text-slate-900'
                : 'bg-slate-100/90 border-slate-300 text-slate-900'
            }`}
          >
            {item.highlights.map((pt, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span style={{ color: tpl.accentHex }} className="shrink-0 leading-none mt-0.5">
                  ■
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        )}

        {/* প্রতিবেদক বাইলাইন */}
        {item.author && (
          <p className="text-[10.5px] font-bold text-slate-600 mb-0.5 inline-flex items-center gap-1">
            <User className="size-2.5" />
            <span>{item.author} ▸</span>
          </p>
        )}

        {/* মূল কলাম টেক্সট (অবশ্যই font-normal যাতে আসল পত্রিকার মতো ঝকঝকে দেখায়) */}
        <div
          className={`font-normal text-justify text-[12px] leading-[1.46] text-slate-900 whitespace-pre-line ${
            isLead || isWide ? 'columns-2 gap-3.5' : ''
          }`}
        >
          {item.excerpt}
        </div>
      </div>

      {/* জাম্প-লাইন ও বিস্তারিত লিংক */}
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] font-bold">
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

  // ==================== অপশন ২: আপলোডকৃত পূর্ণ পাতার ছবি + কালবেলা-স্টাইল হটস্পট ====================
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
        {/* ক্লিকেবল হটস্পট ওভারলে */}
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

  // ==================== অপশন ১: ৮-কলাম ক্লাসিক প্রিন্ট ব্রডশিট ====================
  const leadItem = page.items.find((it) => it.span === 'lead') || null
  const secondLeadItem = page.items.find((it) => it.span === 'second-lead') || null
  const boxItems = page.items.filter((it) => it.span === 'box')
  const regularItems = page.items.filter(
    (it) => it.id !== leadItem?.id && it.id !== secondLeadItem?.id && it.span !== 'box'
  )

  const otherPagesIndex = edition.pages.filter((p) => p.pageNumber !== 1).slice(0, 7)

  return (
    <div
      style={{ backgroundColor: tpl.paperTintHex, color: '#111827' }}
      className={`w-full border border-slate-500 shadow-md font-sans print:shadow-none print:border-slate-300 ${
        isMobileReader ? 'p-3.5 sm:p-5' : 'p-5'
      }`}
    >
      {isFrontPage
        ? renderMasthead(activeTemplate, edition, orgNameBn, orgNameEn, orgLogoUrl, dates)
        : renderInnerHeader(activeTemplate, edition, page, orgNameBn, orgNameEn, dates)}

      {page.items.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-300 text-slate-500">
          <Newspaper className="size-10 mx-auto mb-2 opacity-40" />
          <p className="font-bold">এই পাতায় এখনো কোনো সংবাদ যুক্ত করা হয়নি।</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* ১. ওপরের অংশ (লিড + সেকেন্ড লিড / বক্স): ৮-কলাম গ্রিড */}
          {(leadItem || secondLeadItem || boxItems.length > 0) && (
            <div
              className={`grid gap-0 border-b border-slate-400 pb-3 ${
                isMobileReader ? 'grid-cols-1 md:grid-cols-8' : 'grid-cols-8'
              }`}
            >
              {leadItem && (
                <div
                  className={`${
                    secondLeadItem || boxItems.length > 0
                      ? colSpanClass(5, isMobileReader) +
                        (isMobileReader ? ' md:border-r md:border-slate-300 md:pr-3' : ' border-r border-slate-300 pr-3')
                      : colSpanClass(8, isMobileReader)
                  }`}
                >
                  <ArticleCell
                    item={leadItem}
                    activeTemplate={activeTemplate}
                    isEditorial={isEditorial}
                    onSelectArticle={onSelectArticle}
                  />
                </div>
              )}

              {(secondLeadItem || boxItems.length > 0) && (
                <div
                  className={`${
                    leadItem
                      ? colSpanClass(3, isMobileReader) +
                        (isMobileReader ? ' md:pl-3 mt-3 md:mt-0' : ' pl-3')
                      : colSpanClass(8, isMobileReader)
                  } space-y-3`}
                >
                  {secondLeadItem && (
                    <div className={boxItems.length > 0 ? 'border-b border-slate-300 pb-2.5' : ''}>
                      <ArticleCell
                        item={secondLeadItem}
                        activeTemplate={activeTemplate}
                        isEditorial={isEditorial}
                        onSelectArticle={onSelectArticle}
                      />
                    </div>
                  )}

                  {boxItems.map((box) => (
                    <ArticleCell
                      key={box.id}
                      item={box}
                      activeTemplate={activeTemplate}
                      isEditorial={isEditorial}
                      onSelectArticle={onSelectArticle}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ২. সম্পাদকীয় পাতায় বামপাশে প্রিন্টের মতো ‘সম্পাদকীয় স্তম্ভ’ পরিচিতি বক্স + কলাম */}
          {isEditorial && (
            <div
              className={`grid gap-3 border-b border-slate-400 pb-3 ${
                isMobileReader ? 'grid-cols-1 md:grid-cols-8' : 'grid-cols-8'
              }`}
            >
              <aside
                className={`${
                  isMobileReader
                    ? 'md:col-span-2 md:border-r md:border-slate-300 md:pr-3'
                    : 'col-span-2 border-r border-slate-300 pr-3'
                } bg-amber-50/60 border border-amber-200 p-2.5 text-[11px] space-y-2`}
              >
                <p
                  style={{ borderColor: tpl.accentHex, color: tpl.accentHex }}
                  className="font-serif text-sm font-black border-b-2 pb-1"
                >
                  সম্পাদকীয় বিভাগ
                </p>
                <p className="font-normal text-slate-700 leading-relaxed">
                  {orgNameBn}-এর মতামত ও বিশ্লেষণ পাতায় প্রকাশিত সকল নিবন্ধ লেখকের নিজস্ব
                  চিন্তাধারা। ক্যাম্পাস ও জাতীয় বিভিন্ন বিষয়ে মতামত পাঠাতে ইমেইল করুন।
                </p>
                <p className="font-bold text-[10px] text-slate-700 pt-1 border-t border-amber-200">
                  ইমেইল: mbstureportersunity@gmail.com
                </p>
              </aside>

              <div
                className={`${
                  isMobileReader ? 'md:col-span-6' : 'col-span-6'
                } grid gap-3 ${isMobileReader ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'}`}
              >
                {regularItems.map((item) => (
                  <div
                    key={item.id}
                    className="border-b sm:border-b-0 sm:border-r border-slate-300 pb-2.5 sm:pb-0 sm:pr-3 last:border-0"
                  >
                    <ArticleCell
                      item={item}
                      activeTemplate={activeTemplate}
                      isEditorial
                      onSelectArticle={onSelectArticle}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ৩. নিচের সাধারণ ৮-কলাম গ্রিড (কলাম রুলসহ ঘন প্রিন্ট বিন্যাস) */}
          {!isEditorial && regularItems.length > 0 && (
            <div
              className={`grid gap-y-3 ${
                isMobileReader
                  ? 'grid-cols-1 sm:grid-cols-4 md:grid-cols-8'
                  : 'grid-cols-8'
              }`}
            >
              {regularItems.map((item, idx) => {
                const spanCols =
                  item.colSpan ||
                  (item.span === 'wide' || item.span === 'anchor' ? 4 : 2)
                const isLastInRow = (idx + 1) % 4 === 0

                return (
                  <div
                    key={item.id}
                    className={`${colSpanClass(spanCols, isMobileReader)} ${
                      isMobileReader
                        ? 'border-b sm:border-b-0 sm:border-r border-slate-300 pb-2.5 sm:pb-0 sm:px-2.5 first:sm:pl-0'
                        : `border-b border-slate-300 pb-2.5 ${
                            isLastInRow ? 'pl-2.5' : 'border-r border-slate-300 px-2.5 first:pl-0'
                          }`
                    }`}
                  >
                    <ArticleCell
                      item={item}
                      activeTemplate={activeTemplate}
                      isEditorial={false}
                      onSelectArticle={onSelectArticle}
                    />
                  </div>
                )
              })}
            </div>
          )}

          {/* ৪. প্রথম ও শেষ পাতার নিচে জাতীয় দৈনিকের মতো তথ্য বক্স */}
          {(isFrontPage || isBackPage) && (
            <div
              className={`print:break-inside-avoid grid gap-3 pt-2.5 border-t-2 border-slate-800 ${
                isMobileReader ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-3'
              }`}
            >
              {/* নামাজের সময়সূচি */}
              <div className="border border-emerald-800/40 bg-emerald-50/70 p-2 text-[10.5px]">
                <p
                  style={{ backgroundColor: '#065f46' }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1.5 text-[10.5px]"
                >
                  নামাজের সময়সূচি (সন্তোষ, টাঙ্গাইল)
                </p>
                <div className="grid grid-cols-2 gap-x-2.5 gap-y-0.5 font-bold text-slate-800">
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

              {/* ভেতরের পাতার সূচিপত্র */}
              <div className="border border-slate-400 bg-slate-50 p-2 text-[10.5px]">
                <p
                  style={{ backgroundColor: tpl.accentHex }}
                  className="hero-daylight-dark-surface text-white font-black text-center py-0.5 mb-1.5 text-[10.5px]"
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

              {/* ইমপ্রিন্ট ও সম্পাদকীয় তথ্য */}
              <div className="border border-slate-400 bg-amber-50/50 p-2 text-[10.5px] flex flex-col justify-between text-slate-800">
                <div>
                  <p
                    className="font-black text-[11px] flex items-center gap-1"
                    style={{ color: tpl.secondaryHex }}
                  >
                    <Clock className="size-3" />
                    <span>{orgNameBn}</span>
                  </p>
                  <p className="mt-1 font-normal leading-snug text-slate-700">
                    মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ক্যাম্পাস সাংবাদিকদের
                    প্রতিদিনের ডিজিটাল ও প্রিন্ট সংস্করণ।
                  </p>
                </div>
                <p className="mt-1.5 pt-1 border-t border-amber-200 font-bold text-[10px] text-slate-700">
                  কক্ষ ২১৪, ছাত্র কল্যাণ ভবন, মাভাবিপ্রবি · mbsturu.me
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== প্রিন্ট ইমপ্রিন্ট ফুটার ==================== */}
      <footer className="mt-3 pt-1.5 border-t-2 border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-700">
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
  readMode?: 'broadsheet' | 'reader'
  zoomLevel?: number
  onSelectArticle?: (item: EpaperArticleItem) => void
  onSelectHotspot?: (hotspot: EpaperHotspot, page: EpaperPage) => void
}) {
  const outerRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [baseScale, setBaseScale] = useState<number>(1)
  const [naturalHeight, setNaturalHeight] = useState<number | null>(null)

  const shouldScale = compact || readMode === 'broadsheet'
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
      } print:!overflow-visible print:!max-h-none`}
    >
      <div
        style={{
          width: effectiveZoom > 1 ? `${scaledWidth}px` : '100%',
          height: scaledHeight ? `${scaledHeight}px` : undefined,
        }}
        className="relative print:!w-full print:!h-auto"
      >
        <div
          ref={sheetRef}
          style={{
            width: `${BROADSHEET_BASE_WIDTH}px`,
            transform: `scale(${totalScale})`,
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
