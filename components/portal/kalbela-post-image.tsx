"use client"

import { useState } from "react"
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
  const fitClass = fit === "cover" ? "object-cover" : fit === "fill" ? "object-fill" : "object-contain"

  const image = src && !failed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`size-full ${fitClass} ${zoomOnHover ? "transition-transform duration-300 group-hover:scale-[1.01]" : ""}`}
      onError={() => setFailed(true)}
    />
  ) : (
    <span className="flex size-full min-h-28 items-center justify-center bg-slate-900/10">
      <Newspaper className="size-7 text-[var(--theme-text-body)] opacity-40" aria-hidden="true" />
    </span>
  )

  if (caption || credit) {
    return (
      <figure className="w-full overflow-hidden bg-[var(--theme-card-bg)]">
        <span className={`relative block overflow-hidden ${className}`}>
          {image}
        </span>
        <figcaption className="border-b border-[var(--theme-card-border)] px-3 py-2 text-center text-xs sm:text-sm font-medium text-[var(--theme-text-muted)]">
          {caption || alt || "ছবি : সংগৃহীত"}
          {credit ? ` · ${credit}` : ""}
        </figcaption>
      </figure>
    )
  }

  return (
    <span className={`relative block overflow-hidden ${className}`}>
      {image}
    </span>
  )
}
