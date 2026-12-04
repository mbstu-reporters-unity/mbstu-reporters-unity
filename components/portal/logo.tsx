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
      className="inline-flex items-center justify-center gap-0 group select-none cursor-pointer py-0 w-full max-w-full"
    >
      {/* প্রথম অংশ: মাভাবিপ্রবি / MBSTU (খুব বড় ও গাঢ়) */}
      <span
        className={cn(
          'font-serif font-black tracking-tight whitespace-nowrap leading-none select-none transition-colors',
          compact
            ? 'text-[26px] sm:text-[38px]'
            : 'text-[30px] sm:text-[42px]',
          inverted
            ? 'text-white'
            : 'text-[#000000] group-hover:text-black'
        )}
        style={{ color: inverted ? '#ffffff' : '#000000' }}
      >
        {isEn ? 'MBSTU' : 'মাভাবিপ্রবি'}
      </span>

      {/* মাঝের অংশ: বিশাল ও স্পষ্ট স্কয়ার লোগো (লেখার সাথে একেবারে গায়ে লাগানো) */}
      <div
        className={cn(
          'relative shrink-0 flex items-center justify-center mx-0 px-0 transition-transform duration-300 group-hover:scale-105',
          compact
            ? 'size-14 sm:size-20'
            : 'size-16 sm:size-24'
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={b.orgLogoUrl || '/logo.png'}
          alt="MBSTURU Logo"
          className="size-full object-contain bg-transparent filter drop-shadow-sm p-0 m-0"
        />
      </div>

      {/* শেষ অংশ: রিপোর্টার্স ইউনিটি / Reporters' Unity (খুব বড় ও গাঢ়) */}
      <span
        className={cn(
          'font-serif font-black tracking-tight whitespace-nowrap leading-none select-none transition-colors',
          compact
            ? 'text-[26px] sm:text-[38px]'
            : 'text-[30px] sm:text-[42px]',
          inverted
            ? 'text-white'
            : 'text-[#000000] group-hover:text-black'
        )}
        style={{ color: inverted ? '#ffffff' : '#000000' }}
      >
        {isEn ? "Reporters' Unity" : 'রিপোর্টার্স ইউনিটি'}
      </span>
    </Link>
  )
}
