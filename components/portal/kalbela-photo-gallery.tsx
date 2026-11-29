"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Camera, ArrowRight, Share2 } from "lucide-react"
import type { Post } from "@/lib/sb"

export function KalbelaPhotoGallery({ posts }: { posts: Post[] }) {
  const photos = posts.filter((post) => Boolean(post.image_url)).slice(0, 10)
  const [activeIndex, setActiveIndex] = useState(0)

  if (photos.length === 0) return null

  const active = photos[activeIndex]
  const select = (index: number) => setActiveIndex((index + photos.length) % photos.length)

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

        {/* মূল ফটো ভিউয়ার (তীক্ষ্ণ কোণা ও স্পষ্ট শিরোনামসহ) */}
        <div className="relative overflow-hidden rounded-none bg-black shadow-lg">
          <Link href={`/post/${active.id}`} className="group relative block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={active.id}
              src={active.image_url || ""}
              alt={active.title}
              className="mx-auto aspect-[16/9] max-h-[60vh] w-full object-contain"
              onError={(event) => {
                event.currentTarget.style.visibility = "hidden"
              }}
            />
            {/* কালবেলা স্টাইল টাইটেল ও আলোকচিত্রীর ক্রেডিট বার */}
            <div className="hero-daylight-dark-surface absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent px-3 pb-3 pt-12 sm:px-5 sm:pb-5">
              <span className="mb-1.5 inline-block rounded-none bg-[#c8102e] px-2.5 py-0.5 text-xs font-black text-white">
                {active.category || "ফটোগ্যালারি"}
              </span>
              <p className="line-clamp-3 font-sans text-base sm:text-xl font-black tracking-tight leading-snug text-white transition-colors group-hover:text-amber-300">
                {active.title}
              </p>
              <div className="mt-2 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-200">
                <span>ছবি: {active.author || "মাভাবিপ্রবি প্রতিনিধি"}</span>
                <span className="inline-flex items-center gap-1 text-cyan-300 font-extrabold text-xs">
                  <Share2 className="size-3.5" /> শেয়ার
                </span>
              </div>
            </div>
          </Link>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => select(activeIndex - 1)}
                aria-label="আগের ছবি"
                className="absolute left-2 top-1/2 flex size-8 sm:size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/90 active:scale-95"
              >
                <ChevronLeft className="size-4.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => select(activeIndex + 1)}
                aria-label="পরের ছবি"
                className="absolute right-2 top-1/2 flex size-8 sm:size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/90 active:scale-95"
              >
                <ChevronRight className="size-4.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* নিচের ছোট থাম্বনেইল স্ট্রিপ */}
        {photos.length > 1 && (
          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 scrollbar-none" aria-label="গ্যালারির ছবিসমূহ">
            {photos.map((post, index) => (
              <button
                key={post.id}
                type="button"
                onClick={() => select(index)}
                aria-label={`${index + 1}. ${post.title}`}
                className={`relative aspect-[16/10] w-20 sm:w-28 shrink-0 cursor-pointer overflow-hidden rounded-none transition ${
                  activeIndex === index
                    ? "border-2 border-amber-400 opacity-100"
                    : "border border-slate-800 opacity-60 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.image_url || ""}
                  alt=""
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
