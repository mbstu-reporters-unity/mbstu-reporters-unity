"use client"

import React, { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { Play, Film, Share2, ExternalLink, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Eye } from "lucide-react"
import { getLiveReels, type ReelItem } from "@/lib/reels"
import { useLang } from "@/lib/i18n"
import { useSiteSettings } from "./site-settings-context"
import { HomepageCompactCarousel } from "./homepage-transition-sections"

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|(?:embed|v)\/|shorts\/))([^?&"'>]+)/i
  )
  return match ? match[1] : null
}

export function FbReelsSection({
  standalone = false,
  compact = false,
  prefetchedReels,
  showHeading = true,
  sectionId = "reels-hub",
  displayMode = "default",
  newspaper = false,
}: {
  standalone?: boolean
  compact?: boolean
  prefetchedReels?: ReelItem[]
  showHeading?: boolean
  sectionId?: string
  displayMode?: "default" | "portrait" | "landscape"
  newspaper?: boolean
}) {
  const settings = useSiteSettings()
  const { pick } = useLang()
  const [reels, setReels] = useState<ReelItem[]>(prefetchedReels || [])
  const [loaded, setLoaded] = useState(Boolean(prefetchedReels))
  const [currentIndex, setCurrentIndex] = useState<number | null>(null)
  const [mounted, setMounted] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const reelTrayRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const savedScrollYRef = useRef<number | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (prefetchedReels) {
      setReels(prefetchedReels)
      setLoaded(true)
      return
    }

    getLiveReels().then((items) => {
      setReels(items)
      setLoaded(true)
    })
  }, [prefetchedReels])

  const restoreHomeScroll = () => {
    const y = savedScrollYRef.current
    if (y === null || typeof window === "undefined") return
    savedScrollYRef.current = null
    const apply = () => {
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior })
    }
    requestAnimationFrame(() => {
      apply()
      setTimeout(apply, 60)
    })
  }

  useEffect(() => {
    const handlePopState = () => {
      setCurrentIndex(null)
      restoreHomeScroll()
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  useEffect(() => {
    if (currentIndex === null) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [currentIndex !== null])

  const openReelAt = (index: number) => {
    if (currentIndex === null && typeof window !== "undefined") {
      savedScrollYRef.current = window.scrollY
    }
    setCurrentIndex(index)
    window.history.pushState({ reelOpen: true }, "")
  }

  const closeReel = () => {
    setCurrentIndex(null)
    if (window.history.state?.reelOpen) {
      window.history.back()
    } else {
      restoreHomeScroll()
    }
  }

  useEffect(() => {
    if (currentIndex !== null && containerRef.current && itemRefs.current[currentIndex]) {
      const box = containerRef.current
      const target = itemRefs.current[currentIndex]
      setTimeout(() => {
        if (target) {
          box.scrollTo({ top: target.offsetTop, behavior: "instant" as ScrollBehavior })
        }
      }, 50)
    }
  }, [currentIndex === null])

  useEffect(() => {
    if (currentIndex === null || !containerRef.current) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-index"))
            if (!isNaN(idx)) {
              setCurrentIndex(idx)
            }
          }
        })
      },
      {
        root: containerRef.current,
        threshold: 0.65,
      }
    )

    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [currentIndex === null, reels.length])

  const scrollToIndex = (idx: number) => {
    if (idx >= 0 && idx < reels.length) {
      const box = containerRef.current
      const target = itemRefs.current[idx]
      if (box && target) {
        box.scrollTo({ top: target.offsetTop, behavior: "smooth" })
      }
      setCurrentIndex(idx)
    }
  }

  const scrollReels = (direction: -1 | 1) => {
    reelTrayRef.current?.scrollBy({ left: direction * 260, behavior: "smooth" })
  }

  if (reels.length === 0) {
    if (!standalone) return null
    return (
      <section id={sectionId} className="mx-auto w-full max-w-7xl px-3 py-6">
        <div
          className="rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-6 text-center text-sm font-semibold text-[var(--theme-text-body)]"
          aria-live="polite"
        >
          {loaded ? pick("এখনো কোনো ভিডিও প্রকাশিত হয়নি।", "No videos have been published yet.") : pick("ভিডিও লোড হচ্ছে…", "Loading videos…")}
        </div>
      </section>
    )
  }

  const sec = settings.homeSections.sections.find((s) => s.key === "reels")
  const headingText = pick(sec?.titleBn || "ভিডিও গ্যালারি", sec?.titleEn || "Video Gallery")
  const badgeText = sec?.eyebrow || "LIVE"

  const compactContent = (
    <section className="my-6 border-b border-[var(--theme-card-border)] py-6 sm:py-8">
      <div className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-8">
        {showHeading && (
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <Film className="size-5 shrink-0 text-rose-500" aria-hidden="true" />
              <h2 className="font-serif text-lg font-black text-[var(--theme-text-title)] sm:text-xl">
                {headingText}
                {badgeText && (
                  <span className="hero-daylight-dark-surface ml-2 rounded-none bg-red-600 px-2 py-0.5 align-middle text-xs font-black text-white">
                    {badgeText}
                  </span>
                )}
              </h2>
            </div>
            <Link href="/reels" className="shrink-0 text-xs sm:text-sm font-extrabold text-[var(--theme-brand)] hover:underline">
              {pick("সকল ভিডিও দেখুন", "View all videos")}
            </Link>
          </div>
        )}
        <HomepageCompactCarousel
          title={headingText}
          interval={7500}
          className="max-w-none"
          slides={reels.map((reel, idx) => {
            const ytId = extractYouTubeId(reel.video_url)
            const thumb =
              reel.thumbnail_url ||
              (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null)

            return (
              <button
                key={reel.id}
                type="button"
                onClick={() => openReelAt(idx)}
                aria-label={pick(`ভিডিও চালান: ${reel.title}`, `Play video: ${reel.title}`)}
                className="group grid w-full overflow-hidden rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-left sm:grid-cols-[minmax(0,0.9fr)_1fr] cursor-pointer"
              >
                <div className="hero-daylight-dark-surface relative aspect-video min-h-40 bg-slate-950 sm:aspect-auto sm:min-h-52">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt="" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full min-h-40 items-center justify-center">
                      <Film className="size-10 text-white/40" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-red-600 text-white">
                    <Play className="ml-0.5 size-5 fill-current" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex flex-col justify-center gap-2 p-3.5 sm:p-5">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--theme-brand)]">
                    {badgeText}
                  </span>
                  <h3 className="font-sans text-base font-extrabold leading-snug text-[var(--theme-text-title)] sm:text-xl">
                    {reel.title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--theme-text-body)]">
                    <span>{reel.author_name}</span>
                  </div>
                </div>
              </button>
            )
          })}
        />
      </div>
    </section>
  )

  const landscapeContent = (
    <section className={`w-full min-w-0 ${newspaper ? "py-0" : "my-6 border-b border-[var(--theme-card-border)] py-6 sm:py-8"}`}>
      <div className={`w-full min-w-0 ${newspaper ? "px-0" : "mx-auto max-w-7xl px-3 sm:px-6 lg:px-8"}`}>
        {showHeading && (
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Film className="size-5 text-[#c8102e]" aria-hidden="true" />
              <h2 className="font-serif text-lg font-black text-[var(--theme-text-title)] sm:text-xl">ভিডিও</h2>
            </div>
            <Link href="/reels" className="text-xs sm:text-sm font-extrabold text-[#c8102e] hover:underline">
              সকল ভিডিও দেখুন →
            </Link>
          </div>
        )}
        <div className="mb-3 flex flex-wrap gap-x-2.5 gap-y-1 text-xs sm:text-sm font-bold text-[var(--theme-text-body)] opacity-90">
          {["ক্যাম্পাস বুলেটিন", "সাক্ষাৎকার", "বিশেষ অনুষ্ঠান", "পডকাস্ট", "আয়োজন"].map((tag) => (
            <span key={tag} className="inline-flex items-center gap-2">
              <span>{tag}</span>
              {tag !== "আয়োজন" && <span className="text-[var(--theme-card-border)]" aria-hidden="true">|</span>}
            </span>
          ))}
        </div>

        <div className="relative w-full min-w-0">
          <div
            ref={reelTrayRef}
            className="flex w-full max-w-full gap-3 overflow-x-auto pb-2 scrollbar-none touch-pan-x scroll-smooth"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {reels.map((reel, idx) => {
              const ytId = extractYouTubeId(reel.video_url)
              const thumb = reel.thumbnail_url || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null)
              return (
                <button
                  key={reel.id}
                  type="button"
                  onClick={() => openReelAt(idx)}
                  style={{ touchAction: "pan-x pan-y" }}
                  aria-label={pick(`ভিডিও চালান: ${reel.title}`, `Play video: ${reel.title}`)}
                  className="group w-[235px] sm:w-[270px] shrink-0 overflow-hidden rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-left shadow-2xs transition hover:border-[var(--theme-brand)] cursor-pointer"
                >
                  <span className="hero-daylight-dark-surface relative block aspect-video bg-slate-950">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" className="size-full object-cover" />
                    ) : (
                      <span className="flex size-full items-center justify-center">
                        <Film className="size-8 text-white/40" aria-hidden="true" />
                      </span>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition group-hover:bg-black/30">
                      <span className="flex size-10 items-center justify-center rounded-full bg-red-600 text-white shadow">
                        <Play className="ml-0.5 size-4.5 fill-current" aria-hidden="true" />
                      </span>
                    </span>
                  </span>
                  <span className="line-clamp-3 block px-2 py-2.5 font-sans text-[15px] sm:text-base font-extrabold tracking-tight leading-[1.35] text-[var(--theme-text-title)] transition-colors group-hover:text-[#c8102e]">
                    {reel.title}
                  </span>
                </button>
              )
            })}
          </div>

          {reels.length > 1 && (
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => scrollReels(-1)}
                aria-label="আগের ভিডিও"
                className="flex size-8.5 items-center justify-center rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] shadow-2xs transition hover:border-[#c8102e] hover:text-[#c8102e] cursor-pointer active:scale-95"
              >
                <ChevronLeft className="size-4.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollReels(1)}
                aria-label="পরের ভিডিও"
                className="flex size-8.5 items-center justify-center rounded-none border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] shadow-2xs transition hover:border-[#c8102e] hover:text-[#c8102e] cursor-pointer active:scale-95"
              >
                <ChevronRight className="size-4.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )

  return (
    <div id={sectionId} className={`w-full min-w-0 ${newspaper ? "my-0" : "my-5"} ${compact ? "" : "space-y-3"}`}>
      {displayMode === "landscape" ? (
        landscapeContent
      ) : compact ? (
        compactContent
      ) : (
        <>
          {showHeading && (
            <div className="flex items-center justify-between px-3 sm:px-4">
              <div className="flex items-center gap-2">
                <Film className="size-5 text-rose-500" />
                <h3 className="flex items-center gap-1.5 font-serif text-lg sm:text-xl font-black text-[var(--theme-text-title)]">
                  <span>{headingText}</span>
                  {badgeText && (
                    <span className="hero-daylight-dark-surface rounded-none bg-red-600 px-2 py-0.5 text-xs font-black text-white">
                      {badgeText}
                    </span>
                  )}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                {!standalone && (
                  <Link href="/reels" className="text-xs sm:text-sm font-extrabold text-[var(--theme-brand)] hover:underline">
                    {pick("সকল ভিডিও দেখুন", "All videos")}
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="relative w-full min-w-0">
            <div
              ref={reelTrayRef}
              className={`flex w-full max-w-full gap-2.5 overflow-x-auto pb-2 scrollbar-none select-none touch-pan-x scroll-smooth ${newspaper ? "px-0" : "px-3 sm:px-4"}`}
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              {reels.map((reel, idx) => {
                const ytId = extractYouTubeId(reel.video_url)
                const thumb = reel.thumbnail_url || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null)

                return (
                  <div
                    key={reel.id}
                    onClick={() => openReelAt(idx)}
                    role="button"
                    tabIndex={0}
                    style={{ touchAction: "pan-x pan-y" }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        openReelAt(idx)
                      }
                    }}
                    aria-label={pick(`ভিডিও চালান: ${reel.title}`, `Play video: ${reel.title}`)}
                    className={`hero-daylight-dark-surface group relative shrink-0 cursor-pointer overflow-hidden rounded-none bg-slate-950 shadow-sm transition-all active:scale-95 ${
                      displayMode === "portrait"
                        ? "aspect-[9/16] w-[155px] sm:w-[185px]"
                        : "h-[220px] w-[140px] sm:h-[260px] sm:w-[165px]"
                    }`}
                  >
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb}
                        alt=""
                        className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="size-full bg-slate-950 flex flex-col items-center justify-center p-2 text-center">
                        <Film className="size-8 text-white/30 mb-1" />
                        <span className="text-xs font-bold text-white/75 line-clamp-3">{reel.title}</span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-black/30 pointer-events-none" />

                    {typeof reel.view_count === "number" && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-none bg-black/70 px-2 py-0.5 font-mono text-xs font-bold text-white">
                        <Eye className="size-3.5" aria-hidden="true" />
                        {reel.view_count.toLocaleString("bn-BD")}
                      </span>
                    )}

                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="size-10.5 rounded-full bg-black/60 border border-white/40 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="size-4.5 fill-current text-white ml-0.5" />
                      </span>
                    </div>

                    <div className="absolute bottom-2 inset-x-2 space-y-1">
                      <p className="line-clamp-3 font-sans text-xs sm:text-sm font-extrabold tracking-tight leading-snug text-white drop-shadow">
                        {reel.title}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
            {newspaper && displayMode === "portrait" && reels.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => scrollReels(-1)}
                  aria-label="আগের ভিডিও স্টোরি"
                  className="absolute left-1 top-1/2 z-10 flex size-8.5 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)]/95 text-[var(--theme-text-title)] shadow-md transition hover:text-[#c8102e] cursor-pointer"
                >
                  <ChevronLeft className="size-4.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollReels(1)}
                  aria-label="পরের ভিডিও স্টোরি"
                  className="absolute right-1 top-1/2 z-10 flex size-8.5 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)]/95 text-[var(--theme-text-title)] shadow-md transition hover:text-[#c8102e] cursor-pointer"
                >
                  <ChevronRight className="size-4.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </>
      )}

      {currentIndex !== null && mounted && createPortal(
        <div className="hero-daylight-dark-surface fixed inset-0 z-[999999] bg-black text-white select-none">
          <div className="fixed top-0 inset-x-0 z-50 flex items-center justify-between p-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-none">
            <button
              type="button"
              onClick={closeReel}
              className="px-4 py-1.5 rounded-none bg-white/20 hover:bg-white/30 text-white text-xs sm:text-sm font-extrabold border border-white/25 backdrop-blur-md cursor-pointer pointer-events-auto active:scale-95 transition"
            >
              {pick("✕ বন্ধ করুন", "✕ Close")}
            </button>

            <div className="flex items-center gap-2 pointer-events-auto">
              <span className="text-xs sm:text-sm font-black bg-red-600 px-3 py-1 rounded-none shadow text-white">Reels</span>
              <span className="text-xs sm:text-sm font-mono font-bold bg-white/10 px-2.5 py-1 rounded-none border border-white/20 text-white">
                {currentIndex + 1} / {reels.length}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex fixed right-4 top-1/2 -translate-y-1/2 z-50 flex-col gap-3">
            <button
              type="button"
              disabled={currentIndex <= 0}
              onClick={() => scrollToIndex(currentIndex - 1)}
              className="p-3 rounded-full bg-white/15 hover:bg-white/30 border border-white/20 text-white disabled:opacity-20 cursor-pointer shadow-xl transition"
              title={pick("পূর্ববর্তী ভিডিও", "Previous video")}
            >
              <ChevronUp className="size-5" />
            </button>
            <button
              type="button"
              disabled={currentIndex >= reels.length - 1}
              onClick={() => scrollToIndex(currentIndex + 1)}
              className="p-3 rounded-full bg-white/15 hover:bg-white/30 border border-white/20 text-white disabled:opacity-20 cursor-pointer shadow-xl transition"
              title={pick("পরবর্তী ভিডিও", "Next video")}
            >
              <ChevronDown className="size-5" />
            </button>
          </div>

          <div
            ref={containerRef}
            className="w-full h-[100dvh] overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {reels.map((reel, idx) => {
              const isActive = idx === currentIndex
              const isNearby = Math.abs((currentIndex ?? 0) - idx) <= 1
              const ytId = extractYouTubeId(reel.video_url)

              return (
                <div
                  key={reel.id}
                  data-index={idx}
                  ref={(el) => { itemRefs.current[idx] = el }}
                  className="w-full h-[100dvh] snap-start snap-always relative flex flex-col justify-between overflow-hidden bg-black"
                >
                  <div className="relative w-full flex-1 flex items-center justify-center bg-black my-auto">
                    {isActive ? (
                      ytId ? (
                        <iframe
                          src={`https://www.youtube.com/embed/${ytId}?autoplay=1&controls=1&rel=0&playsinline=1&enablejsapi=1`}
                          className="w-full aspect-video max-h-[85vh] border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      ) : reel.video_url.includes("facebook.com") ? (
                        <iframe
                          src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(reel.video_url)}&show_text=false&autoplay=true`}
                          className="w-full aspect-video max-h-[85vh] border-0"
                          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={reel.video_url}
                          controls
                          autoPlay
                          playsInline
                          loop
                          className="w-full max-h-[85vh] object-contain"
                        />
                      )
                    ) : isNearby && reel.thumbnail_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={reel.thumbnail_url}
                        alt=""
                        className="w-full max-h-[85vh] object-contain opacity-50"
                      />
                    ) : (
                      <div className="size-full bg-black" />
                    )}
                  </div>

                  <div className="p-4 pb-6 bg-gradient-to-t from-black via-slate-950/80 to-transparent space-y-2 z-20">
                    <p className="font-serif text-base sm:text-lg font-black text-white drop-shadow leading-snug">
                      {reel.title}
                    </p>

                    <div className="flex items-center justify-between text-xs sm:text-sm text-slate-300 border-t border-white/10 pt-2">
                      <div className="flex items-center gap-2">
                        {reel.author_avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={reel.author_avatar} alt="" className="size-6 rounded-full object-cover border border-cyan-400" />
                        ) : (
                          <div className="size-6 rounded-full bg-cyan-600 text-xs text-white flex items-center justify-center font-bold">
                            {reel.author_name.charAt(0)}
                          </div>
                        )}
                        <span className="font-extrabold text-white">{reel.author_name}</span>
                      </div>

                      <div className="flex items-center gap-3 font-bold">
                        {reel.link_url && (
                          <a
                            href={reel.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-cyan-300 font-extrabold hover:underline"
                          >
                            <span>{pick("সংবাদ প্রতিবেদন", "News report")}</span>
                            <ExternalLink className="size-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.share) {
                              navigator.share({
                                title: reel.title,
                                url: reel.link_url || reel.video_url,
                              })
                            }
                          }}
                          className="inline-flex items-center gap-1 text-white hover:text-cyan-300 cursor-pointer font-bold"
                        >
                          <Share2 className="size-4" />
                          <span>{pick("শেয়ার করুন", "Share")}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
