"use client"

import { useEffect, useRef, useState } from "react"
import { Newspaper } from "lucide-react"

export function KalbelaPostImage({
  src,
  alt,
  className,
  fit = "contain",
  zoomOnHover = false,
  caption,
  credit,
}: {
  src: string | null
  alt: string
  className: string
  fit?: "contain" | "cover" | "fill"
  zoomOnHover?: boolean
  caption?: string | null
  credit?: string | null
}) {
  const [failed, setFailed] = useState(false)
  const [naturalAspect, setNaturalAspect] = useState<number | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  // ব্রাউজার ক্যাশে থাকা ছবি তাৎক্ষণিক অনুপাত নির্ধারণের জন্য
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth && imgRef.current.naturalHeight) {
      setNaturalAspect(imgRef.current.naturalWidth / imgRef.current.naturalHeight)
    }
  }, [src])

  // ছবি লোড হওয়ার পর অনুপাত যদি স্কয়ার, পোর্ট্রেট বা নন-ওয়াইড হয় (aspect < 1.45),
  // তখন fit="cover" দিলে লেখার অংশ কেটে যায়।
  // তাই কোনো অংশ যাতে না কাটে, সেজন্য object-contain নিশ্চিত করা হয়েছে।
  const isSquareOrPortrait = naturalAspect !== null && naturalAspect < 1.45
  const effectiveFit =
    fit === "contain" || isSquareOrPortrait
      ? "object-contain"
      : fit === "fill"
        ? "object-fill"
        : "object-cover"

  // কার্ডের সাইজ অনুযায়ী কনটেইনার স্বয়ংক্রিয়ভাবে সেই সাইজে প্রদর্শিত হবে
  const dynamicAspectStyle =
    naturalAspect !== null ? { aspectRatio: `${naturalAspect}` } : undefined

  const image = src && !failed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading="lazy"
      onLoad={(e) => {
        const { naturalWidth, naturalHeight } = e.currentTarget
        if (naturalWidth && naturalHeight) {
          setNaturalAspect(naturalWidth / naturalHeight)
        }
      }}
      className={`size-full ${effectiveFit} ${zoomOnHover ? "transition-transform duration-300 group-hover:scale-[1.01]" : ""}`}
      onError={() => setFailed(true)}
    />
  ) : (
    <span className="flex size-full min-h-28 items-center justify-center bg-slate-900/10">
      <Newspaper className="size-7 text-[var(--theme-text-body)] opacity-40" aria-hidden="true" />
    </span>
  )

  if (caption || credit) {
    return (
      <figure className="w-full overflow-hidden bg-transparent mb-4 sm:mb-5">
        <span
          className={`relative block overflow-hidden ${className}`}
          style={dynamicAspectStyle}
        >
          {image}
        </span>
        <figcaption className="pt-2.5 pb-1 text-center text-xs sm:text-sm font-normal text-[var(--theme-text-muted)] opacity-85">
          {caption || alt || "ছবি : সংগৃহীত"}
          {credit ? ` · ${credit}` : ""}
        </figcaption>
      </figure>
    )
  }

  return (
    <span
      className={`relative block overflow-hidden ${className}`}
      style={dynamicAspectStyle}
    >
      {image}
    </span>
  )
}
