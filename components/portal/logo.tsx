'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useLang } from '@/lib/i18n'
import { useSiteSettings } from './site-settings-context'

export function Logo({
  inverted = false,
  compact = false,
}: {
  inverted?: boolean
  compact?: boolean
}) {
  const settings = useSiteSettings()
  const { lang } = useLang()
  const b = settings.branding

  const isEn = lang === 'en'
  const logoSrc = (b.orgLogoUrl || '/logo.png').replace(/"/g, '%22')

  return (
    <Link
      href="/"
      aria-label={isEn ? "MBSTU Reporters' Unity" : 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি'}
      className="inline-flex items-center justify-center gap-1 sm:gap-1.5 group select-none cursor-pointer py-0 px-1 w-full max-w-full overflow-hidden"
    >
      {/* প্রথম অংশ: মাভাবিপ্রবি / MBSTU */}
      <span
        className={cn(
          'logo-wave-text logo-wave-step-1 font-serif font-black tracking-tight whitespace-nowrap leading-[1.18] py-0.5 select-none inline-block shrink-0',
          compact
            ? 'text-[clamp(17px,4.6vw,25px)] sm:text-[40px]'
            : 'text-[clamp(19px,5vw,28px)] sm:text-[46px]',
          inverted && 'logo-wave-text-inverted'
        )}
      >
        {isEn ? 'MBSTU' : 'মাভাবিপ্রবি'}
      </span>

      {/* মাঝের অংশ: লোগো (শুধু লোগোর আকৃতির ভেতরে ঢেউযুক্ত শাইন) */}
      <div
        className={cn(
          'relative shrink-0 flex items-center justify-center mx-0 px-0 transition-transform duration-300 group-hover:scale-105',
          compact
            ? 'size-9 sm:size-18'
            : 'size-11 sm:size-21'
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt="MBSTURU Logo"
          className="size-full object-contain bg-transparent filter drop-shadow-xs p-0 m-0"
        />
        <span
          aria-hidden="true"
          className="logo-wave-emblem-shine pointer-events-none absolute inset-0"
          style={{
            WebkitMaskImage: `url("${logoSrc}")`,
            maskImage: `url("${logoSrc}")`,
          }}
        />
      </div>

      {/* শেষ অংশ: রিপোর্টার্স ইউনিটি / Reporters' Unity */}
      <span
        className={cn(
          'logo-wave-text logo-wave-step-3 font-serif font-black tracking-tight whitespace-nowrap leading-[1.18] py-0.5 select-none inline-block shrink-0',
          compact
            ? 'text-[clamp(17px,4.6vw,25px)] sm:text-[40px]'
            : 'text-[clamp(19px,5vw,28px)] sm:text-[46px]',
          inverted && 'logo-wave-text-inverted'
        )}
      >
        {isEn ? "Reporters' Unity" : 'রিপোর্টার্স ইউনিটি'}
      </span>
    </Link>
  )
}
