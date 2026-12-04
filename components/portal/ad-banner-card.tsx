"use client"

import { useState } from "react"

export function AdBannerCard({
  title,
  imageUrl,
  href,
  external,
}: {
  title: string
  imageUrl: string
  href: string
  external: boolean
}) {
  const [failed, setFailed] = useState(false)

  if (failed || !imageUrl.trim()) return null

  return (
    <div className="mx-auto text-center">
      <p className="mb-1 text-[10px] font-medium text-[var(--theme-text-muted)]">
        বিজ্ঞাপন / স্পন্সর
      </p>
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        aria-label={title}
        className="block overflow-hidden"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={title}
          loading="lazy"
          onError={() => setFailed(true)}
          className="mx-auto h-auto max-h-60 w-full object-contain"
        />
      </a>
    </div>
  )
}
