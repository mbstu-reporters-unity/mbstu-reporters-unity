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

  return (
    <Link
      href="/"
      aria-label={isEn ? "MBSTU Reporters' Unity" : "মাভাবিপ্রবি রিপোর্টার্স ইউনিটি"}
      className="inline-flex items-center justify-center gap-1.5 sm:gap-2.5 group select-none cursor-pointer py-1 max-w-full"
    >
      {/* প্রথম অংশ: মাভাবিপ্রবি / MBSTU */}
      <span
        className={cn(
          'font-serif font-black tracking-tight leading-none transition-colors whitespace-nowrap',
          compact
            ? 'text-[17px] sm:text-[23px]'
            : 'text-[19px] sm:text-[25px]',
          inverted
            ? 'text-white'
            : 'text-[#0f172a] group-hover:text-[#0b6e7d]'
        )}
      >
        {isEn ? 'MBSTU' : 'মাভাবিপ্রবি'}
      </span>

      {/* মাঝের অংশ: স্কয়ার আকৃতির স্বচ্ছ লোগো (আমার দেশের লোগো স্টাইল) */}
      <div
        className={cn(
          'relative shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-105',
          compact
            ? 'size-7 sm:size-9'
            : 'size-8 sm:size-10'
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={b.orgLogoUrl || '/logo.png'}
          alt="MBSTURU Logo"
          className="size-full object-contain bg-transparent filter drop-shadow-xs"
        />
      </div>

      {/* শেষ অংশ: রিপোর্টার্স ইউনিটি / Reporters' Unity */}
      <span
        className={cn(
          'font-serif font-black tracking-tight leading-none transition-colors whitespace-nowrap',
          compact
            ? 'text-[17px] sm:text-[23px]'
            : 'text-[19px] sm:text-[25px]',
          inverted
            ? 'text-cyan-300'
            : 'text-[#0b6e7d]'
        )}
      >
        {isEn ? "Reporters' Unity" : 'রিপোর্টার্স ইউনিটি'}
      </span>
    </Link>
  )
}
