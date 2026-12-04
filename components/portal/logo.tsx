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
  const { pick } = useLang()
  const b = settings.branding

  return (
    <Link
      href="/"
      aria-label={b.orgNameBn || "MBSTU Reporters' Unity"}
      className="flex items-center gap-2 sm:gap-2.5 group select-none cursor-pointer min-w-0"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={b.orgLogoUrl || '/logo.png'}
        alt={b.orgNameEn || "MBSTU Reporters' Unity"}
        className={cn(
          'object-contain shrink-0 select-none transition-transform group-hover:scale-105',
          compact ? 'h-9 w-9 sm:h-10 sm:w-10' : 'h-9 w-9 sm:h-11 sm:w-11'
        )}
      />
      <div className="flex flex-col min-w-0 leading-tight">
        <span
          className={cn(
            'font-serif text-[14px] sm:text-[17px] font-extrabold tracking-tight transition-colors truncate',
            inverted
              ? 'text-white group-hover:text-gold'
              : 'text-[var(--theme-text-title)] group-hover:text-[var(--theme-brand)]'
          )}
        >
          {pick(
            b.orgNameBn || 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
            b.orgNameEn || "MBSTU Reporters' Unity"
          )}
        </span>
        <span
          className={cn(
            'text-[10px] sm:text-[11px] font-semibold truncate',
            inverted ? 'text-white/80' : 'text-[var(--theme-brand)]'
          )}
        >
          {pick(
            b.orgNameEn || "MBSTU Reporters' Unity",
            b.orgNameBn || 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি'
          )}
        </span>
      </div>
    </Link>
  )
}
