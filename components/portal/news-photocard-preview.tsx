"use client"

import React from "react"
import { CalendarDays, Quote, ShieldCheck } from "lucide-react"
import {
  parseHighlightedHeadline,
  type NewsPhotocardDesign,
  type PhotocardPhotoItem,
} from "@/lib/news-photocard"
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/site-settings"
import { normalizeImageInputUrl } from "@/lib/emergency"

function PhotoTile({
  photo,
  radiusPx,
  className = "",
}: {
  photo: PhotocardPhotoItem
  radiusPx: number
  className?: string
}) {
  const src =
    photo.url.startsWith("data:") || photo.url.startsWith("blob:")
      ? photo.url
      : normalizeImageInputUrl(photo.url)

  return (
    <div
      className={`relative overflow-hidden bg-slate-900/20 ${className}`}
      style={{ borderRadius: `${radiusPx}px` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className="size-full object-cover select-none"
        style={{
          transform: `translate(${photo.offsetX || 0}%, ${photo.offsetY || 0}%) scale(${
            photo.zoom || 1
          })`,
          transformOrigin: "center center",
        }}
      />
    </div>
  )
}

function MultiPhotoBox({
  design,
  className = "",
}: {
  design: NewsPhotocardDesign
  className?: string
}) {
  const photos = design.photos.slice(0, 4)
  if (photos.length === 0) return null
  const r = design.photoBorderRadius ?? 12

  if (design.photoLayout === "inset_circle" && photos.length >= 2) {
    return (
      <div className={`relative ${className}`}>
        <PhotoTile photo={photos[0]} radiusPx={r} className="size-full" />
        <div
          className="absolute bottom-[1.5cqw] right-[1.5cqw] size-[18cqw] rounded-full p-[0.4cqw] bg-white shadow-xl border-2"
          style={{ borderColor: design.accentColor }}
        >
          <PhotoTile photo={photos[1]} radiusPx={999} className="size-full rounded-full" />
        </div>
      </div>
    )
  }

  if ((design.photoLayout === "split_2" || (design.photoLayout !== "single" && photos.length === 2)) && photos.length >= 2) {
    return (
      <div className={`grid grid-cols-2 gap-[0.8cqw] ${className}`}>
        <PhotoTile photo={photos[0]} radiusPx={r} className="size-full" />
        <PhotoTile photo={photos[1]} radiusPx={r} className="size-full" />
      </div>
    )
  }

  if (design.photoLayout === "stack_2" && photos.length >= 2) {
    return (
      <div className={`grid grid-rows-2 gap-[0.8cqw] ${className}`}>
        <PhotoTile photo={photos[0]} radiusPx={r} className="size-full" />
        <PhotoTile photo={photos[1]} radiusPx={r} className="size-full" />
      </div>
    )
  }

  if ((design.photoLayout === "collage_3" || photos.length === 3) && photos.length >= 3) {
    return (
      <div className={`grid grid-cols-12 gap-[0.8cqw] ${className}`}>
        <PhotoTile photo={photos[0]} radiusPx={r} className="col-span-7 size-full" />
        <div className="col-span-5 grid grid-rows-2 gap-[0.8cqw] h-full">
          <PhotoTile photo={photos[1]} radiusPx={r} className="size-full" />
          <PhotoTile photo={photos[2]} radiusPx={r} className="size-full" />
        </div>
      </div>
    )
  }

  if ((design.photoLayout === "grid_4" || photos.length >= 4) && photos.length >= 4) {
    return (
      <div className={`grid grid-cols-2 grid-rows-2 gap-[0.8cqw] ${className}`}>
        {photos.slice(0, 4).map((p) => (
          <PhotoTile key={p.id} photo={p} radiusPx={r} className="size-full" />
        ))}
      </div>
    )
  }

  return <PhotoTile photo={photos[0]} radiusPx={r} className={className} />
}

export function NewsPhotocardPreview({
  design,
  settings = DEFAULT_SITE_SETTINGS,
  maxWidthClass = "max-w-[440px]",
}: {
  design: NewsPhotocardDesign
  settings?: SiteSettings
  maxWidthClass?: string
}) {
  const isYoutube = design.aspect === "youtube"
  const isFullBleed = design.layoutStyle === "fullbleed_overlay"
  const isQuote = design.layoutStyle === "opinion_quote"
  const isFactCheck = design.layoutStyle === "factcheck_verdict"

  const b = settings.branding
  const orgLogo = b.orgLogoUrl || "/logo.png"
  const univLogo = b.univLogoUrl || ""
  const orgTitle = design.customOrgName?.trim() || b.orgNameBn || "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"

  const segments = parseHighlightedHeadline(design.headline)
  const scale = design.headlineScale || 1
  const alignCls =
    design.textAlign === "left"
      ? "text-left items-start"
      : design.textAlign === "right"
        ? "text-right items-end"
        : "text-center items-center"

  const bgGradient = `linear-gradient(${design.bgAngle ?? 180}deg, ${design.bgColor1 || "#ffffff"}, ${
    design.bgColor2 || design.bgColor1 || "#ffffff"
  })`

  return (
    <div
      className={`relative w-full ${maxWidthClass} mx-auto overflow-hidden shadow-2xl flex flex-col justify-between select-none ${
        isYoutube ? "aspect-video" : "aspect-square"
      }`}
      style={{
        containerType: "inline-size",
        background: bgGradient,
        fontFamily: design.fontFamily,
        border:
          design.borderWidth > 0
            ? `${Math.max(2, Math.round(design.borderWidth * 0.65))}px solid ${design.borderColor}`
            : undefined,
      }}
    >
      {/* ওয়াটারমার্ক */}
      {design.showWatermark && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.055] z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={orgLogo} alt="" className="w-[45%] object-contain" />
        </div>
      )}

      {/* ফুল-ব্লিড ব্যাকগ্রাউন্ড ছবি */}
      {isFullBleed && design.photos.length > 0 && (
        <div className="absolute inset-0 bottom-[7.2%] z-0">
          <MultiPhotoBox design={{ ...design, photoBorderRadius: 0 }} className="size-full" />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(2,6,23,0.12) 0%, rgba(2,6,23,${Math.min(
                0.95,
                (design.overlayOpacity || 75) / 100 + 0.15
              )}) 100%)`,
            }}
          />
        </div>
      )}

      {/* ১. টপ ব্র্যান্ডিং ও লোগো বার */}
      <header
        className={`relative z-20 flex items-center justify-between gap-[1.5cqw] px-[3.6cqw] ${
          isYoutube ? "pt-[1.8cqw]" : "pt-[2.4cqw]"
        } shrink-0`}
      >
        {design.logoPosition === "top-center" ? (
          <div className="w-full flex items-center justify-center gap-[1.4cqw]">
            {design.showOrgLogo && (
              <div
                className={`${isYoutube ? "size-[4.2cqw]" : "size-[6.2cqw]"} rounded-full bg-white p-[0.4cqw] shadow border shrink-0`}
                style={{ borderColor: design.accentColor }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={orgLogo} alt={orgTitle} className="size-full object-contain" />
              </div>
            )}
            <span
              className={`font-bold truncate ${isYoutube ? "text-[1.7cqw]" : "text-[2.5cqw]"}`}
              style={{ color: isFullBleed ? "#ffffff" : design.headlineColor }}
            >
              {orgTitle}
            </span>
          </div>
        ) : design.logoPosition === "top-right" ? (
          <>
            {design.showTopTag && design.topTagText.trim() ? (
              <span
                className="rounded-full px-[1.8cqw] py-[0.4cqw] font-bold text-white shadow shrink-0"
                style={{
                  backgroundColor: design.accentColor,
                  fontSize: isYoutube ? "1.35cqw" : "1.8cqw",
                }}
              >
                {design.topTagText}
              </span>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-[1.3cqw] min-w-0">
              <span
                className={`font-bold truncate ${isYoutube ? "text-[1.65cqw]" : "text-[2.4cqw]"}`}
                style={{ color: isFullBleed ? "#ffffff" : design.headlineColor }}
              >
                {orgTitle}
              </span>
              {design.showOrgLogo && (
                <div
                  className={`${isYoutube ? "size-[4.2cqw]" : "size-[6.2cqw]"} rounded-full bg-white p-[0.4cqw] shadow border shrink-0`}
                  style={{ borderColor: design.accentColor }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={orgLogo} alt={orgTitle} className="size-full object-contain" />
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-[1.3cqw] min-w-0">
              {design.showOrgLogo && (
                <div
                  className={`${isYoutube ? "size-[4.2cqw]" : "size-[6.2cqw]"} rounded-full bg-white p-[0.4cqw] shadow border shrink-0`}
                  style={{ borderColor: design.accentColor }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={orgLogo} alt={orgTitle} className="size-full object-contain" />
                </div>
              )}
              <span
                className={`font-bold truncate ${isYoutube ? "text-[1.65cqw]" : "text-[2.4cqw]"}`}
                style={{ color: isFullBleed ? "#ffffff" : design.headlineColor }}
              >
                {orgTitle}
              </span>
            </div>

            <div className="flex items-center gap-[1cqw] shrink-0">
              {design.showTopTag && design.topTagText.trim() && (
                <span
                  className="inline-flex items-center gap-[0.5cqw] rounded-full px-[1.8cqw] py-[0.4cqw] font-bold text-white shadow"
                  style={{
                    backgroundColor: design.accentColor,
                    fontSize: isYoutube ? "1.3cqw" : "1.75cqw",
                  }}
                >
                  {isFactCheck && <ShieldCheck className="size-[1.6cqw]" />}
                  <span>{design.topTagText}</span>
                </span>
              )}
              {design.showUnivLogo && univLogo && (
                <div
                  className={`${isYoutube ? "size-[4cqw]" : "size-[5.8cqw]"} rounded-full bg-white p-[0.4cqw] shadow border shrink-0`}
                  style={{ borderColor: design.borderColor }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={univLogo} alt="MBSTU" className="size-full object-contain" />
                </div>
              )}
            </div>
          </>
        )}
      </header>

      {/* ২. মধ্যভাগ (ছবি + শিরোনাম) */}
      {isYoutube && !isFullBleed ? (
        <div className="relative z-10 flex-1 grid grid-cols-12 gap-[2.4cqw] px-[3.6cqw] py-[1.4cqw] items-center min-h-0">
          {design.photos.length > 0 && (
            <div className="col-span-6 h-full max-h-[38cqw] relative">
              <MultiPhotoBox design={design} className="size-full shadow-lg" />
            </div>
          )}

          <div
            className={`${
              design.photos.length > 0 ? "col-span-6" : "col-span-12"
            } flex flex-col justify-center space-y-[1.2cqw] min-w-0 ${alignCls}`}
          >
            <span
              className="inline-block rounded-lg px-[1.8cqw] py-[0.45cqw] font-extrabold shadow-xs"
              style={{
                backgroundColor: design.badgeBg,
                color: design.badgeTextColor,
                fontSize: "1.8cqw",
              }}
            >
              {design.categoryText}
            </span>

            {isQuote && (
              <Quote
                className="size-[3.6cqw] opacity-80"
                style={{ color: design.accentColor }}
              />
            )}

            <h3
              className="font-bold leading-[1.25] break-words w-full"
              style={{
                color: design.headlineColor,
                fontSize: `${3.35 * scale}cqw`,
                textAlign: design.textAlign,
              }}
            >
              {segments.map((seg, i) => (
                <span
                  key={i}
                  style={seg.highlight ? { color: design.highlightColor } : undefined}
                >
                  {seg.text}
                </span>
              ))}
            </h3>

            {design.subtitle.trim() && (
              <p
                className="font-semibold leading-[1.35] line-clamp-2 w-full"
                style={{
                  color: design.subtitleColor,
                  fontSize: "1.8cqw",
                  textAlign: design.textAlign,
                }}
              >
                {design.subtitle}
              </p>
            )}

            {isQuote && design.authorLine.trim() && (
              <p
                className="font-bold"
                style={{ color: design.accentColor, fontSize: "1.65cqw" }}
              >
                — {design.authorLine}
                {design.authorRole ? ` (${design.authorRole})` : ""}
              </p>
            )}
          </div>
        </div>
      ) : isQuote && !isFullBleed ? (
        <div className="relative z-10 flex-1 px-[4.2cqw] py-[1.6cqw] flex flex-col items-center justify-center text-center space-y-[1.8cqw] min-h-0">
          <span
            className="inline-block rounded-full px-[2.4cqw] py-[0.55cqw] font-extrabold shadow-xs"
            style={{
              backgroundColor: design.badgeBg,
              color: design.badgeTextColor,
              fontSize: "2.3cqw",
            }}
          >
            {design.categoryText}
          </span>

          {design.photos.length > 0 && (
            <div
              className="size-[26cqw] rounded-full p-[0.6cqw] shadow-xl border-2 shrink-0"
              style={{ borderColor: design.accentColor, backgroundColor: "#ffffff" }}
            >
              <MultiPhotoBox
                design={{
                  ...design,
                  photoBorderRadius: design.photos.length === 1 ? 999 : 12,
                }}
                className="size-full rounded-full overflow-hidden"
              />
            </div>
          )}

          <Quote
            className="size-[5.2cqw] -mb-[1cqw]"
            style={{ color: design.accentColor }}
          />

          <h3
            className="font-bold leading-[1.28] break-words w-full"
            style={{
              color: design.headlineColor,
              fontSize: `${4.3 * scale}cqw`,
            }}
          >
            {segments.map((seg, i) => (
              <span
                key={i}
                style={seg.highlight ? { color: design.highlightColor } : undefined}
              >
                {seg.text}
              </span>
            ))}
          </h3>

          {design.authorLine.trim() && (
            <p
              className="font-bold"
              style={{ color: design.accentColor, fontSize: "2.4cqw" }}
            >
              — {design.authorLine}
              {design.authorRole ? ` (${design.authorRole})` : ""}
            </p>
          )}
        </div>
      ) : (
        <div
          className={`relative z-10 flex-1 px-[4cqw] py-[1.6cqw] flex flex-col ${
            isFullBleed ? "justify-end pb-[2.6cqw]" : "justify-center"
          } space-y-[1.8cqw] min-h-0`}
        >
          {!isFullBleed && design.photos.length > 0 && (
            <div className="relative w-full h-[45cqw] shrink-0">
              <MultiPhotoBox design={design} className="size-full shadow-md" />
              {design.overlayOpacity > 0 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    borderRadius: `${design.photoBorderRadius ?? 12}px`,
                    backgroundColor: `rgba(0,0,0,${Math.min(
                      0.85,
                      design.overlayOpacity / 240
                    )})`,
                  }}
                />
              )}
            </div>
          )}

          <div className={`flex flex-col space-y-[1.3cqw] w-full ${alignCls}`}>
            <span
              className="inline-block rounded-lg px-[2.2cqw] py-[0.5cqw] font-extrabold shadow-xs"
              style={{
                backgroundColor: design.badgeBg,
                color: design.badgeTextColor,
                fontSize: "2.2cqw",
              }}
            >
              {design.categoryText}
            </span>

            <h3
              className="font-bold leading-[1.28] break-words w-full"
              style={{
                color: design.headlineColor,
                fontSize: `${4.5 * scale}cqw`,
                textAlign: design.textAlign,
              }}
            >
              {segments.map((seg, i) => (
                <span
                  key={i}
                  style={seg.highlight ? { color: design.highlightColor } : undefined}
                >
                  {seg.text}
                </span>
              ))}
            </h3>

            {design.subtitle.trim() && (
              <p
                className="font-semibold leading-[1.4] line-clamp-2 w-full"
                style={{
                  color: design.subtitleColor,
                  fontSize: "2.3cqw",
                  textAlign: design.textAlign,
                }}
              >
                {design.subtitle}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ৩. নিচের ফুটার বার */}
      <footer
        className={`relative z-20 flex items-center justify-between gap-[1.5cqw] px-[3.6cqw] border-t-[0.4cqw] shrink-0 text-white font-bold ${
          isYoutube ? "h-[4.6cqw] text-[1.45cqw]" : "h-[7.4cqw] text-[2.1cqw]"
        }`}
        style={{
          backgroundColor: design.headerFooterBg,
          borderTopColor: design.accentColor,
        }}
      >
        <span className="inline-flex items-center gap-[0.6cqw] truncate">
          <CalendarDays className={isYoutube ? "size-[1.5cqw]" : "size-[2.1cqw]"} />
          <span>{design.dateText}</span>
        </span>
        <span className="text-amber-300 truncate">{design.footerSiteText || "mbsturu.me"}</span>
        <span className="truncate">{design.footerCtaText || "বিস্তারিত কমেন্টে"}</span>
      </footer>
    </div>
  )
}
