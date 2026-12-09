"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import {
  ChevronLeft,
  ChevronRight,
  Camera,
  ArrowRight,
  Share2,
  Check,
  ZoomIn,
  X,
} from "lucide-react"
import type { Post } from "@/lib/sb"

export function KalbelaPhotoGallery({ posts }: { posts: Post[] }) {
  const photos = posts.filter((post) => Boolean(post.image_url)).slice(0, 10)
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [mounted, setMounted] = useState(false)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!lightboxOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false)
      if (photos.length > 1) {
        if (e.key === "ArrowLeft") {
          setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length)
        } else if (e.key === "ArrowRight") {
          setActiveIndex((idx) => (idx + 1) % photos.length)
        }
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [lightboxOpen, photos.length])

  if (photos.length === 0) return null

  const active = photos[activeIndex] || photos[0]
  const select = (index: number) => setActiveIndex((index + photos.length) % photos.length)

  async function handleShare(post: Post) {
    const url = `${window.location.origin}/post/${post.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, text: post.title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <section
      className="hero-daylight-dark-surface border-b border-slate-800 bg-[#0b0f19] py-6 text-white sm:py-9"
      aria-labelledby="homepage-photo-gallery-title"
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="mb-3.5 flex items-center justify-between gap-4 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-7.5 items-center justify-center rounded-none bg-amber-500/20 text-amber-400">
              <Camera className="size-4.5" aria-hidden="true" />
            </span>
            <h2 id="homepage-photo-gallery-title" className="font-serif text-lg sm:text-2xl font-black text-white">
              ফটোগ্যালারি
            </h2>
          </div>
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-amber-400 hover:text-amber-300 hover:underline"
          >
            <span>সকল ছবি দেখুন</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* মূল ফটো ভিউয়ার: ছবির ওপর কোনো লেখা থাকবে না — ছবি সম্পূর্ণ পরিষ্কার দেখাবে */}
        <div className="overflow-hidden rounded-none border border-slate-800 bg-slate-950 shadow-lg">
          <div className="relative bg-slate-950">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={`বড় করে দেখুন: ${active.title}`}
              className="block w-full cursor-zoom-in focus:outline-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={active.id}
                src={active.image_url || ""}
                alt={active.title}
                className="mx-auto h-[340px] sm:h-[440px] md:h-[520px] w-full object-contain bg-slate-950"
                onError={(event) => {
                  event.currentTarget.style.visibility = "hidden"
                }}
              />
            </button>

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="hero-daylight-dark-surface absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/75 hover:bg-black/90 border border-white/25 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs cursor-pointer transition"
            >
              <ZoomIn className="size-3.5 text-amber-400" aria-hidden="true" />
              <span>বড় করে দেখুন</span>
            </button>

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => select(activeIndex - 1)}
                  aria-label="আগের ছবি"
                  className="absolute left-2 top-1/2 z-10 flex size-8 sm:size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white border border-white/20 transition hover:bg-black/90 active:scale-95"
                >
                  <ChevronLeft className="size-4.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => select(activeIndex + 1)}
                  aria-label="পরের ছবি"
                  className="absolute right-2 top-1/2 z-10 flex size-8 sm:size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white border border-white/20 transition hover:bg-black/90 active:scale-95"
                >
                  <ChevronRight className="size-4.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* ছবির নিচে আলাদা ও পরিষ্কার ক্যাপশন বার */}
          <div className="hero-daylight-dark-surface border-t border-slate-800 bg-[#111827] px-3.5 py-3 sm:px-5 sm:py-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-none bg-[#c8102e] px-2.5 py-0.5 text-xs font-black text-white">
                {active.category || "ফটোগ্যালারি"}
              </span>
              <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                {(activeIndex + 1).toLocaleString("bn-BD")} / {photos.length.toLocaleString("bn-BD")}
              </span>
            </div>

            <Link href={`/post/${active.id}`} className="group block">
              <h3 className="font-serif text-base sm:text-xl font-black leading-snug text-white transition-colors group-hover:text-amber-300">
                {active.title}
              </h3>
            </Link>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80 text-xs sm:text-sm font-bold text-slate-200">
              <span>ছবি: {active.author || "মাভাবিপ্রবি প্রতিনিধি"}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleShare(active)}
                  className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-extrabold text-xs cursor-pointer"
                >
                  {copied ? <Check className="size-3.5 text-emerald-400" /> : <Share2 className="size-3.5" />}
                  <span>{copied ? "কপি হয়েছে" : "শেয়ার"}</span>
                </button>
                <Link
                  href={`/post/${active.id}`}
                  className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-extrabold text-xs"
                >
                  <span>বিস্তারিত</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* নিচের থাম্বনেইল স্ট্রিপ: পুরো ছবি বোঝার জন্য object-contain */}
        {photos.length > 1 && (
          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 scrollbar-none" aria-label="গ্যালারির ছবিসমূহ">
            {photos.map((post, index) => (
              <button
                key={post.id}
                type="button"
                onClick={() => select(index)}
                aria-label={`${index + 1}. ${post.title}`}
                className={`relative aspect-[4/3] w-20 sm:w-28 shrink-0 cursor-pointer overflow-hidden rounded-none bg-slate-900 transition ${
                  activeIndex === index
                    ? "border-2 border-amber-400 opacity-100"
                    : "border border-slate-800 opacity-65 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.image_url || ""}
                  alt=""
                  className="size-full object-contain"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ফুল-স্ক্রিন বড় ছবি দেখার লাইটবক্স */}
      {lightboxOpen &&
        mounted &&
        createPortal(
          <div
            className="hero-daylight-dark-surface fixed inset-0 z-[999999] bg-black/95 text-white flex flex-col justify-between select-none animate-in fade-in"
            onClick={() => setLightboxOpen(false)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || photos.length <= 1) return
              const dx = e.changedTouches[0].clientX - touchStartX.current
              touchStartX.current = null
              if (Math.abs(dx) > 40) {
                select(dx > 0 ? activeIndex - 1 : activeIndex + 1)
              }
            }}
          >
            <div
              className="flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs font-bold bg-white/15 px-3 py-1 rounded-full border border-white/20">
                {(activeIndex + 1).toLocaleString("bn-BD")} / {photos.length.toLocaleString("bn-BD")}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="বন্ধ করুন"
                className="flex size-10 items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="relative flex-1 min-h-0 flex items-center justify-center p-2 sm:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={active.image_url || ""}
                alt={active.title}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      select(activeIndex - 1)
                    }}
                    aria-label="আগের ছবি"
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex size-10 sm:size-12 items-center justify-center rounded-full bg-black/70 hover:bg-black/90 border border-white/20 cursor-pointer"
                  >
                    <ChevronLeft className="size-6" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      select(activeIndex + 1)
                    }}
                    aria-label="পরের ছবি"
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex size-10 sm:size-12 items-center justify-center rounded-full bg-black/70 hover:bg-black/90 border border-white/20 cursor-pointer"
                  >
                    <ChevronRight className="size-6" />
                  </button>
                </>
              )}
            </div>

            <div
              className="p-4 text-center bg-gradient-to-t from-black via-black/85 to-transparent space-y-2"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-serif text-sm sm:text-base font-bold text-white max-w-2xl mx-auto">
                {active.title}
              </p>
              <div className="flex items-center justify-center gap-3 text-xs">
                <span className="text-cyan-300 font-semibold">
                  ছবি: {active.author || "মাভাবিপ্রবি প্রতিনিধি"}
                </span>
                <Link
                  href={`/post/${active.id}`}
                  onClick={() => setLightboxOpen(false)}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-3.5 py-1 font-bold"
                >
                  <span>বিস্তারিত</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}
