'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useSiteSettings } from './site-settings-context'

export function Logo({
  inverted = false,
  compact = false,
}: {
  inverted?: boolean
  compact?: boolean
}) {
  const settings = useSiteSettings()
  const b = settings.branding

  return (
    <Link
      href="/"
      aria-label="MBSTU Reporters' Unity"
      className="inline-flex items-center justify-center gap-2.5 sm:gap-3 group select-none cursor-pointer py-1"
    >
      {/* স্বচ্ছ ও হাই-রেজ্যুলেশন লোগো আইকন */}
      <div className="relative shrink-0 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={b.orgLogoUrl || '/logo.png'}
          alt="MBSTU Reporters' Unity"
          className={cn(
            'object-contain bg-transparent transition-transform duration-300 group-hover:scale-105 filter drop-shadow-xs',
            compact ? 'h-10 w-auto max-w-[42px] sm:h-12 sm:max-w-[48px]' : 'h-11 w-auto max-w-[46px] sm:h-13 sm:max-w-[54px]'
          )}
        />
      </div>

      {/* আমার দেশ স্টাইলে পরিচ্ছন্ন টাইপোগ্রাফি */}
      <div className="flex flex-col justify-center text-left leading-none tracking-tight">
        {/* প্রধান ব্র্যান্ড শিরোনাম */}
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span
            className={cn(
              'font-serif text-[18px] sm:text-[23px] font-black tracking-tight transition-colors',
              inverted
                ? 'text-white'
                : 'text-[#0f172a] group-hover:text-[#0b6e7d]'
            )}
          >
            মাভাবিপ্রবি
          </span>
          <span
            className={cn(
              'font-serif text-[18px] sm:text-[23px] font-black tracking-tight transition-colors',
              inverted
                ? 'text-[#22d3ee]'
                : 'text-[#0b6e7d]'
            )}
          >
            রিপোর্টার্স ইউনিটি
          </span>
        </div>

        {/* ইংরেজি সাব-ব্র্যান্ড ও স্লোগান */}
        <div className="flex items-center gap-1.5 mt-1 sm:mt-1.5">
          <span
            className={cn(
              'font-sans text-[10px] sm:text-[11.5px] font-extrabold uppercase tracking-[0.14em]',
              inverted ? 'text-white/80' : 'text-[#475569]'
            )}
          >
            MBSTU Reporters' Unity
          </span>
          <span
            className={cn(
              'text-[10px] font-bold opacity-40',
              inverted ? 'text-white' : 'text-slate-400'
            )}
          >
            |
          </span>
          <span
            className={cn(
              'text-[9.5px] sm:text-[10.5px] font-semibold italic',
              inverted ? 'text-cyan-200/90' : 'text-[#0b6e7d]'
            )}
          >
            স্বাধীনতার কথা বলে
          </span>
        </div>
      </div>
    </Link>
  )
}
