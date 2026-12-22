'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Clock, Newspaper, Quote, User } from 'lucide-react'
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
const SERIF_STACK = "'Noto Serif Bengali', 'SolaimanLipi', Georgia, serif"

function parseJumpPageNumber(item: EpaperArticleItem): number | null {
  if (item.jumpTargetPage && item.jumpTargetPage > 0) return item.jumpTargetPage
  if (!item.jumpNote) return null
  const bnToEn = item.jumpNote.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
  const m = bnToEn.match(/(\d+)/)
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) && n > 0 ? n : null
}

function highlightBoxClasses(color?: EpaperHighlightColor, templateId?: EpaperTemplateId): string {
  switch (color) {
    case 'sky':
      return templateId === 'jugantor'
        ? 'bg-[#e0f2fe] border-[#38bdf8] text-[#0c4a6e]'
        : 'bg-[#eff6ff] border-[#60a5fa] text-[#1A1A1A]'
    case 'amber':
      return 'bg-[#fef9c3]/85 border-[#eab308]/75 text-[#422006]'
    case 'rose':
      return 'bg-[#fff1f2] border-[#fb7185] text-[#881337]'
    case 'emerald':
      return 'bg-[#ecfdf5] border-[#34d399] text-[#064e3b]'
    default:
      return 'bg-[#f8fafc] border-[#94a3b8] text-[#1A1A1A]'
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
  if (templateId === 'prothom-alo') return isLead ? '#1A1A1A' : isSecond ? '#b91c1c' : '#1A1A1A'
  if (templateId === 'kaler-kantho') return isLead ? '#1A1A1A' : isSecond ? '#b91c1c' : '#1A1A1A'
  if (templateId === 'amar-desh') return isLead ? '#c8102e' : isSecond ? '#065f46' : '#1A1A1A'
  if (templateId === 'jugantor') return isLead ? '#1A1A1A' : isSecond ? '#991b1b' : '#1A1A1A'
  if (templateId === 'magazine-color') return isLead ? '#9d174d' : '#4c1d95'
  return '#1A1A1A'
}

function renderMasthead(
  activeTemplate: EpaperTemplateId,
  edition: EpaperEdition,
  orgNameBn: string,
  orgNameEn: string,
  orgLogoUrl: string,
  dates: ReturnType<typeof formatEpaperMastheadDates>,
  isMobileReader: boolean,
  onJumpToPage?: (pageIdx: number) => void
) {
  const tpl = getTemplateMeta(activeTemplate)
  const isDailyStar = activeTemplate === 'daily-star'
  const isAmarDesh = activeTemplate === 'amar-desh'
  const isJugantor = activeTemplate === 'jugantor'
  const isKalerKantho = activeTemplate === 'kaler-kantho'
  const isProthomAlo = activeTemplate === 'prothom-alo'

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
      className="border-b-[3px] border-double border-slate-900 pb-2 mb-2.5"
    >
      {isAmarDesh && (
        <div className="h-1.5 w-full mb-1.5 flex">
          <div className="flex-1 bg-[#065f46]" />
          <div className="w-28 bg-[#c8102e]" />
          <div className="flex-1 bg-[#065f46]" />
        </div>
      )}

      {(isJugantor || isProthomAlo) && (
        <div
          className={`px-2.5 py-0.5 mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold border-b border-slate-400 ${
            isProthomAlo ? 'bg-[#F4F1EA] text-[#1A1A1A]' : 'bg-slate-900 text-white'
          }`}
        >
          <span>{isProthomAlo ? 'সংস্করণ: ক্যাম্পাস ও জাতীয়' : 'সত্যের সন্ধানে নির্ভীক · mbsturu.me'}</span>
          <span>{dates.fullLineBn}</span>
          <span>
            {FREQUENCY_LABELS[edition.frequency]} · {toBnDigits(edition.pages.length)} পৃষ্ঠা
          </span>
        </div>
      )}

      <div className="flex items-stretch justify-between gap-2.5 py-0.5">
        <div
          className={`w-48 shrink-0 border border-slate-400 bg-white/80 text-[10px] leading-snug text-[#1A1A1A] flex-col justify-between ${
            isMobileReader ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <div
            style={{ backgroundColor: tpl.accentHex }}
            className="hero-daylight-dark-surface text-white px-2 py-0.5 font-black text-[9.5px] uppercase tracking-wide flex items-center justify-between"
          >
            <span>{isDailyStar ? 'CAMPUS EDITION' : `${FREQUENCY_LABELS[edition.frequency]} সংস্করণ`}</span>
            <span>mbsturu.me</span>
          </div>
          <div className="px-2 py-1">
            <p className="font-black text-[11px]">{edition.editionLabel}</p>
            <p className="text-[9.5px] font-semibold text-slate-600">
              {edition.volumeLabel || 'বর্ষ ১ • সংখ্যা ১'}
            </p>
          </div>
          <p className="text-[9.5px] font-bold text-slate-700 bg-slate-100/80 border-t border-slate-300 px-2 py-0.5">
            সন্তোষ · টাঙ্গাইল-১৯০২
          </p>
        </div>

        <div className="flex-1 text-center flex flex-col items-center justify-center px-1">
          <div className="inline-flex items-center gap-2 text-[10px] font-black text-slate-700 mb-0.5">
            {isKalerKantho ? (
              <span className="border-b-2 border-[#b91c1c] px-2 pb-0.5 text-[#b91c1c] tracking-wide">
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
              className={`${isMobileReader ? 'size-9 sm:size-12' : 'size-13'} object-contain shrink-0`}
            />
            <h2
              style={{
                fontFamily: SERIF_STACK,
                color:
                  isDailyStar || isKalerKantho || isJugantor || isProthomAlo
                    ? '#1A1A1A'
                    : tpl.accentHex,
              }}
              className={`font-black tracking-tight leading-none ${
                isMobileReader ? 'text-2xl sm:text-4xl' : 'text-[54px]'
              }`}
            >
              {isDailyStar ? orgNameEn : orgNameBn}
            </h2>
          </div>

          <p className="text-[10.5px] font-bold text-slate-800 mt-1 border-t border-slate-400 pt-0.5 px-3">
            {dates.fullLineBn}
          </p>
        </div>

        <div
          className={`w-48 shrink-0 border border-slate-400 bg-white/80 text-right text-[10px] leading-snug text-[#1A1A1A] flex-col justify-between ${
            isMobileReader ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <div
            style={{ backgroundColor: tpl.secondaryHex }}
            className="hero-daylight-dark-surface text-white px-2 py-0.5 font-black text-[9.5px] flex items-center justify-between"
          >
            <span>ডিজিটাল প্রিন্ট</span>
            <span>আজ {toBnDigits(edition.pages.length)} পৃষ্ঠা</span>
          </div>
          <div className="px-2 py-1">
            <p className="font-black text-[11.5px]" style={{ color: tpl.accentHex }}>
              {dates.weekdayBn}
            </p>
            <p className="font-bold text-slate-800">{dates.gregorianBn}</p>
          </div>
          <p className="text-[9.5px] font-bold text-slate-700 bg-slate-100/80 border-t border-slate-300 px-2 py-0.5">
            {dates.bengaliBn}
          </p>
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
  orgNameEn: string,
  orgLogoUrl: string,
  dates: ReturnType<typeof formatEpaperMastheadDates>
) {
  const tpl = getTemplateMeta(activeTemplate)
  const isDailyStar = activeTemplate === 'daily-star'
  const isMagazine = activeTemplate === 'magazine-color' || page.layout === 'feature'
  const isJugantor = activeTemplate === 'jugantor'
  const isProthomAlo = activeTemplate === 'prothom-alo'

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
            {dates.weekdayBn} • {dates.gregorianBn} • {dates.bengaliBn}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={orgLogoUrl || '/logo.png'}
              alt=""
              className="size-5 object-contain bg-white rounded-xs p-0.5 shrink-0"
            />
            <span>
              {orgNameBn} • পাতা {toBnDigits(page.pageNumber)}
            </span>
          </span>
        </div>
      </header>
    )
  }

  if (isDailyStar) {
    return (
      <header className="mb-2.5 border-t-2 border-b-[3px] border-slate-900 py-1 flex items-center justify-between text-xs font-bold text-[#1A1A1A]">
        <span style={{ fontFamily: SERIF_STACK }} className="uppercase tracking-widest text-lg font-black">
          {page.sectionTitle}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-normal text-slate-700">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={orgLogoUrl || '/logo.png'} alt="" className="size-5 object-contain shrink-0" />
          <span>
            {orgNameEn} | {dates.gregorianBn}
          </span>
        </span>
        <span className="bg-slate-900 text-white px-2.5 py-0.5 font-black">
          PAGE {toBnDigits(page.pageNumber)}
        </span>
      </header>
    )
  }

  return (
    <header className="mb-2.5">
      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700 border-b border-slate-400 pb-0.5 mb-1">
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
            style={{
              fontFamily: SERIF_STACK,
              color: isJugantor || isProthomAlo ? '#1A1A1A' : tpl.accentHex,
            }}
            className="text-[23px] font-black leading-none"
          >
            {page.sectionTitle}
          </h3>
        </div>
        <div className="inline-flex items-center gap-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={orgLogoUrl || '/logo.png'}
            alt=""
            className="size-6 object-contain shrink-0"
          />
          <span style={{ fontFamily: SERIF_STACK }} className="text-sm font-black text-[#1A1A1A]">
            {orgNameBn}
          </span>
        </div>
      </div>
    </header>
  )
}

/** ১ম পাতা ও ২য় পাতার ওপরের ওভারফ্লো কার্ড: শুধুমাত্র শিরোনাম + সম্পূর্ণ ছবি + পৃষ্ঠা ও কলাম নম্বর */
function VisualShowcaseCard({
  item,
  activeTemplate,
  variant,
  onSelectArticle,
  onJumpToPage,
}: {
  item: EpaperArticleItem
  activeTemplate: EpaperTemplateId
  variant: 'lead' | 'second-lead' | 'box' | 'grid'
  onSelectArticle?: (item: EpaperArticleItem) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const tpl = getTemplateMeta(activeTemplate)
  const isLead = variant === 'lead'
  const isSecond = variant === 'second-lead'
  const isBox = variant === 'box'
  const headlineColor = getHeadlineColor(activeTemplate, variant === 'grid' ? 'normal' : variant, isBox)
  const jumpPageNum = parseJumpPageNumber(item)

  const openModalWithFullText = () => {
    if (!onSelectArticle) return
    onSelectArticle({
      ...item,
      excerpt: item.fullExcerpt || item.excerpt,
    })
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
      <div className="space-y-1.5">
        {(item.kicker || item.category) && (
          <span
            style={{ color: isBox ? 'inherit' : tpl.accentHex }}
            className="inline-block text-[10px] font-black tracking-wide"
          >
            ▪ {item.kicker || item.category}
          </span>
        )}

        {isLead || isSecond || isBox ? (
          <>
            <h3
              style={{ fontFamily: SERIF_STACK, color: headlineColor }}
              className={`font-black leading-[1.14] ${
                isLead ? 'text-[34px]' : isSecond ? 'text-[21px]' : 'text-[16.5px]'
              }`}
            >
              {item.title}
            </h3>

            {item.imageUrl && (
              <figure className="border border-slate-400 w-fit max-w-full mx-auto overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className={`block max-w-full h-auto object-contain ${
                    isLead ? 'max-h-[370px]' : isSecond ? 'max-h-[185px]' : 'max-h-[145px]'
                  }`}
                />
              </figure>
            )}
          </>
        ) : (
          <>
            {item.imageUrl && (
              <figure className="border border-slate-400 w-fit max-w-full mx-auto overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="block max-w-full h-auto max-h-[140px] object-contain"
                />
              </figure>
            )}

            <h3
              style={{ fontFamily: SERIF_STACK, color: headlineColor }}
              className="font-black text-[15px] leading-[1.2] text-[#1A1A1A]"
            >
              {item.title}
            </h3>
          </>
        )}
      </div>

      <div className="mt-2 pt-1 border-t border-slate-300/80 flex items-center justify-between gap-2 text-[10px] font-bold">
        {item.author && <span className="text-slate-600 truncate">{item.author}</span>}
        {item.jumpNote &&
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
              {item.jumpNote}
            </button>
          ) : (
            <span style={{ color: tpl.accentHex }} className="shrink-0 font-black">
              {item.jumpNote}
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
  onSelectArticle,
  onJumpToPage,
}: {
  item: EpaperArticleItem
  activeTemplate: EpaperTemplateId
  isEditorial: boolean
  isMobileReader: boolean
  forceLeadLook?: boolean
  inColumnFlow?: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const tpl = getTemplateMeta(activeTemplate)
  const isLead = forceLeadLook || item.span === 'lead'
  const isSecondLead = !forceLeadLook && item.span === 'second-lead'
  const isBox = !forceLeadLook && item.span === 'box'

  const headlineColor = getHeadlineColor(activeTemplate, isLead ? 'lead' : item.span, isBox)
  const jumpPageNum = parseJumpPageNumber(item)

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

  if (isLead && !isMobileReader) {
    const hasRightMedia = Boolean(item.imageUrl || (item.highlights && item.highlights.length > 0))
    return (
      <article
        onClick={() => onSelectArticle?.(item)}
        className={
          onSelectArticle
            ? 'cursor-pointer hover:bg-amber-50/45 hover:outline hover:outline-1 hover:outline-slate-400 transition p-0.5 -m-0.5'
            : ''
        }
      >
        {(item.kicker || item.category) && (
          <span
            style={{ color: tpl.accentHex }}
            className="inline-block text-[10px] font-black tracking-wide mb-0.5 border-b border-slate-300 pb-0.5"
          >
            {item.kicker || item.category}
          </span>
        )}

        <h3
          style={{ fontFamily: SERIF_STACK, color: headlineColor }}
          className="font-black text-[34px] leading-[1.12] mb-2"
        >
          {item.title}
        </h3>

        <div className="font-normal text-justify text-[11.5px] leading-[1.38] text-[#1A1A1A]">
          {hasRightMedia && (
            <div className="float-right w-[55%] ml-3 mb-1.5 space-y-1.5">
              {item.imageUrl && (
                <figure className="border border-slate-400 w-fit max-w-full ml-auto overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="block max-w-full h-auto max-h-[215px] object-contain"
                  />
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

          {item.subtitle && (
            <p className="text-[11.5px] font-bold text-slate-800 mb-1 leading-snug">
              {item.subtitle}
            </p>
          )}
          {item.author && (
            <p className="text-[10px] font-bold text-slate-700 mb-1 inline-flex items-center gap-1">
              <User className="size-2.5" />
              <span>{item.author} ▸</span>
            </p>
          )}
          <div className="whitespace-pre-line">{item.excerpt}</div>
        </div>

        {renderJumpLink('clear-both')}
      </article>
    )
  }

  const useFloatedThumb = !isMobileReader && !isSecondLead && !isBox && Boolean(inColumnFlow)

  return (
    <article
      onClick={() => onSelectArticle?.(item)}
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
        {(item.kicker || item.category) && (
          <span
            style={{ color: isBox ? 'inherit' : tpl.secondaryHex }}
            className="inline-block text-[9.5px] font-black tracking-wide mb-0.5 opacity-95"
          >
            {isBox ? `■ ${item.kicker || item.category}` : item.kicker || item.category}
          </span>
        )}

        <h3
          style={{ fontFamily: SERIF_STACK, color: headlineColor }}
          className={`font-black leading-[1.16] mb-1 ${
            isLead
              ? 'text-[24px] sm:text-[30px]'
              : isSecondLead
                ? isMobileReader
                  ? 'text-[19px] sm:text-[22px]'
                  : 'text-[20px]'
                : isBox
                  ? 'text-[15.5px]'
                  : 'text-[15px]'
          }`}
        >
          {item.title}
        </h3>

        {item.subtitle && (
          <p className="text-[11px] font-bold text-slate-700 mb-1 leading-snug">{item.subtitle}</p>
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
          style={{ breakInside: 'avoid' }}
          className="mb-1.5 border border-slate-400 w-fit max-w-full mx-auto overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.imageUrl}
            alt={item.title}
            className={`block max-w-full h-auto object-contain ${
              isLead ? 'max-h-[220px]' : isSecondLead ? 'max-h-[155px]' : 'max-h-[135px]'
            }`}
          />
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
          <User className="size-2.5" />
          <span>{item.author} ▸</span>
        </p>
      )}

      <div
        className={`font-normal whitespace-pre-line text-[#1A1A1A] ${
          isMobileReader
            ? 'text-[13.5px] leading-[1.68] text-left'
            : 'text-[11px] leading-[1.36] text-justify'
        }`}
      >
        {useFloatedThumb && item.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt={item.title}
            style={{ breakInside: 'avoid' }}
            className="float-left w-[94px] h-auto max-h-[115px] object-contain border border-slate-400 mr-2 mb-1"
          />
        )}
        {item.excerpt}
      </div>

      {renderJumpLink('clear-both')}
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
  isForPrint,
  onSelectArticle,
  onSelectHotspot,
  onJumpToPage,
}: {
  edition: EpaperEdition
  page: EpaperPage
  orgNameBn: string
  orgNameEn: string
  orgLogoUrl: string
  isMobileReader: boolean
  isForPrint?: boolean
  onSelectArticle?: (item: EpaperArticleItem) => void
  onSelectHotspot?: (hotspot: EpaperHotspot, page: EpaperPage) => void
  onJumpToPage?: (pageIdx: number) => void
}) {
  const activeTemplate: EpaperTemplateId = page.templateId || edition.templateId || 'prothom-alo'
  const tpl = getTemplateMeta(activeTemplate)
  const dates = formatEpaperMastheadDates(edition.date)
  const corner = useMemo(() => getEpaperCornerInfo(edition.date), [edition.date])
  const isFrontPage = page.pageNumber === 1 || page.layout === 'front'
  const isBackPage = page.layout === 'back' || page.pageNumber === edition.pages.length
  const isEditorial = page.layout === 'editorial'

  if (page.pageMode === 'image' && page.pageImageUrl) {
    const hotspots = page.hotspots || []
    return (
      <div className="relative w-full bg-white border border-slate-500 shadow-md print:shadow-none">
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

  const isVisualIndexPage =
    page.items.length > 0 && page.items.every((it) => Boolean(it.isHeadlineOnly))

  const explicitLead = page.items.find((it) => it.span === 'lead') || null
  const nonBoxItems = page.items.filter((it) => it.span !== 'box' && it.span !== 'second-lead')
  const effectiveLead = explicitLead || nonBoxItems[0] || null

  const secondLeadItem = page.items.find((it) => it.span === 'second-lead') || null
  const boxItems = page.items.filter((it) => it.span === 'box')
  const allRegularItems = page.items.filter(
    (it) => it.id !== effectiveLead?.id && it.id !== secondLeadItem?.id && it.span !== 'box'
  )

  const shouldTuckUnderLead =
    !isVisualIndexPage &&
    !isMobileReader &&
    !isEditorial &&
    Boolean(effectiveLead) &&
    (effectiveLead?.excerpt.length || 0) < 1100 &&
    Boolean(secondLeadItem && boxItems.length > 0) &&
    allRegularItems.length >= 6

  const tuckedUnderLeadItem = shouldTuckUnderLead
    ? allRegularItems[allRegularItems.length - 1]
    : null
  const flowItems = tuckedUnderLeadItem
    ? allRegularItems.slice(0, allRegularItems.length - 1)
    : allRegularItems

  const overflowHeadlines = page.overflowHeadlineItems || []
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
            orgNameEn,
            orgLogoUrl,
            dates,
            isMobileReader,
            onJumpToPage
          )
        : renderInnerHeader(activeTemplate, page, orgNameBn, orgNameEn, orgLogoUrl, dates)}

      {overflowHeadlines.length > 0 && (
        <section className="mb-3 pb-2.5 border-b-2 border-slate-900">
          <div className="flex items-center justify-between mb-2">
            <span
              style={{ backgroundColor: tpl.accentHex, color: '#ffffff' }}
              className="hero-daylight-dark-surface px-2.5 py-0.5 text-[10.5px] font-black"
            >
              প্রথম পাতার পর · আরও প্রধান শিরোনাম ও ছবি
            </span>
          </div>
          <div
            className={`grid gap-3 ${
              isMobileReader ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-4'
            }`}
          >
            {overflowHeadlines.map((item, idx) => (
              <div
                key={item.id}
                className={
                  !isMobileReader && idx < overflowHeadlines.length - 1
                    ? 'border-r border-[#d1d5db] pr-3'
                    : ''
                }
              >
                <VisualShowcaseCard
                  item={item}
                  activeTemplate={activeTemplate}
                  variant="grid"
                  onSelectArticle={onSelectArticle}
                  onJumpToPage={onJumpToPage}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {page.items.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-400 text-slate-500">
          <Newspaper className="size-10 mx-auto mb-2 opacity-40" />
          <p className="font-bold">এই পাতায় এখনো কোনো সংবাদ যুক্ত করা হয়নি।</p>
        </div>
      ) : isVisualIndexPage ? (
        <div className="space-y-3">
          <div
            className={`grid gap-0 border-b-2 border-slate-900 pb-3 ${
              isMobileReader ? 'grid-cols-1 gap-3' : 'grid-cols-8'
            }`}
          >
            {effectiveLead && (
              <div
                className={
                  isMobileReader
                    ? 'col-span-1 border-b border-[#d1d5db] pb-3'
                    : `${
                        secondLeadItem || boxItems.length > 0
                          ? 'col-span-5 border-r border-[#d1d5db] pr-3'
                          : 'col-span-8'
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
                    : `${effectiveLead ? 'col-span-3 pl-3' : 'col-span-8'} flex flex-col gap-3`
                }
              >
                {secondLeadItem && (
                  <div className={boxItems.length > 0 ? 'border-b border-[#d1d5db] pb-2.5' : ''}>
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
                  <VisualShowcaseCard
                    key={box.id}
                    item={box}
                    activeTemplate={activeTemplate}
                    variant="box"
                    onSelectArticle={onSelectArticle}
                    onJumpToPage={onJumpToPage}
                  />
                ))}
              </div>
            )}
          </div>

          {allRegularItems.length > 0 && (
            <div
              className={`grid gap-x-0 gap-y-3 ${
                isMobileReader ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-4'
              }`}
            >
              {allRegularItems.map((item, idx) => {
                const isRowEnd = isMobileReader ? idx % 2 === 1 : idx % 4 === 3
                return (
                  <div
                    key={item.id}
                    className={`border-b border-[#d1d5db] pb-2.5 ${
                      isMobileReader
                        ? !isRowEnd
                          ? 'sm:border-r sm:pr-2.5'
                          : 'sm:pl-2.5'
                        : idx % 4 === 0
                          ? 'border-r pr-2.5'
                          : isRowEnd
                            ? 'pl-2.5'
                            : 'border-r px-2.5'
                    }`}
                  >
                    <VisualShowcaseCard
                      item={item}
                      activeTemplate={activeTemplate}
                      variant="grid"
                      onSelectArticle={onSelectArticle}
                      onJumpToPage={onJumpToPage}
                    />
                  </div>
                )
              })}
            </div>
          )}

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
                      পাতা {toBnDigits(pg.pageNumber)}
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
                  মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ক্যাম্পাস সাংবাদিকদের
                  প্রতিদিনের ডিজিটাল ও প্রিন্ট সংস্করণ।
                </p>
              </div>
              <p className="mt-1 pt-1 border-t border-amber-300 font-bold text-[9.5px] text-slate-700">
                কক্ষ ২১৪, ছাত্র কল্যাণ ভবন, মাভাবিপ্রবি · mbsturu.me
              </p>
            </div>
          </div>
        </div>
      ) : isEditorial ? (
        <div className="space-y-2.5">
          <div
            className={`grid gap-0 border-b border-slate-500 pb-2.5 items-start ${
              isMobileReader ? 'grid-cols-1 gap-3' : 'grid-cols-8'
            }`}
          >
            <aside
              className={`${
                isMobileReader
                  ? 'col-span-1'
                  : 'col-span-2 border-r border-[#d1d5db] pr-2.5'
              } bg-amber-50/80 border border-amber-400 p-2 text-[10.5px] space-y-2`}
            >
              <p
                style={{ fontFamily: SERIF_STACK, borderColor: tpl.accentHex, color: tpl.accentHex }}
                className="text-base font-black border-b-2 pb-1"
              >
                সম্পাদকীয় বিভাগ
              </p>
              <p className="font-normal text-[#1A1A1A] leading-snug">
                {orgNameBn}-এর মতামত ও বিশ্লেষণ পাতায় প্রকাশিত সকল নিবন্ধ লেখকের নিজস্ব
                চিন্তাধারা। ক্যাম্পাস ও জাতীয় বিভিন্ন বিষয়ে মতামত পাঠাতে ইমেইল করুন।
              </p>
              <p className="font-bold text-[9.5px] text-slate-700 pt-1 border-t border-amber-300">
                ইমেইল: mbstureportersunity@gmail.com
              </p>
            </aside>

            {effectiveLead && (
              <div
                className={
                  isMobileReader
                    ? 'col-span-1 border-b border-[#d1d5db] pb-2.5'
                    : `${boxItems.length > 0 ? 'col-span-4 border-r border-[#d1d5db] pr-2.5' : 'col-span-6'} pl-2.5`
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

            {boxItems.length > 0 && (
              <div
                className={
                  isMobileReader ? 'col-span-1 space-y-2.5' : 'col-span-2 pl-2.5 flex flex-col gap-2.5'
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
            ) : (
              <div
                style={{
                  columnCount: 2,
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
            ) : (
              <div
                style={{
                  columnCount: 4,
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

          {(isFrontPage || isBackPage) && (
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
                        পাতা {toBnDigits(pg.pageNumber)}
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
                    মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ের ক্যাম্পাস সাংবাদিকদের
                    প্রতিদিনের ডিজিটাল ও প্রিন্ট সংস্করণ।
                  </p>
                </div>
                <p className="mt-1 pt-1 border-t border-amber-300 font-bold text-[9.5px] text-slate-700">
                  কক্ষ ২১৪, ছাত্র কল্যাণ ভবন, মাভাবিপ্রবি · mbsturu.me
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <footer className="mt-2.5 pt-1 border-t-2 border-slate-900 flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-bold text-slate-800">
        <span>
          প্রকাশক: {orgNameBn} ({orgNameEn}) • {FREQUENCY_LABELS[edition.frequency]} সংস্করণ
        </span>
        <span>
          {isForPrint
            ? `পৃষ্ঠা ${toBnDigits(page.pageNumber)} / ${toBnDigits(edition.pages.length)} · ওয়েব: mbsturu.me`
            : `পৃষ্ঠা ${toBnDigits(page.pageNumber)} / ${toBnDigits(edition.pages.length)} · বিস্তারিত বা ক্লিপিং দেখতে সংবাদে টাচ করুন`}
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
  }, [shouldScale, compact, page.id, page.items.length, page.pageMode, page.pageImageUrl, edition.templateId])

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
          orgNameEn={orgNameEn}
          orgLogoUrl={orgLogoUrl}
          isMobileReader={false}
          isForPrint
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
            orgNameEn={orgNameEn}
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
