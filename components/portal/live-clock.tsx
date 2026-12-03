'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Clock } from 'lucide-react'
import { useLang } from '@/lib/i18n'

function makeFormatters(lang: 'bn' | 'en') {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB'
  return {
    // মোবাইল ও ডেস্কটপে পূর্ণাঙ্গ তারিখ
    date: new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Dhaka',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    // সেকেন্ডসহ লাইভ রিয়েলটাইম ডায়নামিক ঘড়ি
    time: new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }),
  }
}

export function LiveClock({
  showDate = true,
  showTime = true,
}: {
  showDate?: boolean
  showTime?: boolean
} = {}) {
  const { lang } = useLang()
  const [now, setNow] = useState<Date | null>(null)
  const fmt = useMemo(() => makeFormatters(lang), [lang])

  useEffect(() => {
    // তাৎক্ষণিক লোড
    setNow(new Date())
    // প্রতি সেকেন্ডে ডায়নামিক টাইম রান করানোর টাইমার
    const id = setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div
      className="flex min-w-0 items-center gap-1.5 sm:gap-2 text-[var(--theme-text-body)] text-[11px] sm:text-xs font-semibold whitespace-nowrap"
      aria-live="off"
    >
      {/* পূর্ণাঙ্গ তারিখ — মোবাইল ও কম্পিউটারে উভয় জায়গাতেই দৃশ্যমান */}
      {showDate && (
        <span className="inline-flex min-w-0 items-center gap-1 text-[var(--theme-text-body)] font-bold">
          <CalendarDays className="size-3.5 text-[var(--theme-brand)] shrink-0" aria-hidden="true" />
          <span className="truncate">{now ? fmt.date.format(now) : '...'}</span>
        </span>
      )}

      {showDate && showTime && (
        <span className="text-[var(--theme-card-border)] opacity-60" aria-hidden="true">·</span>
      )}

      {/* সেকেন্ডসহ ডায়নামিক লাইভ ঘড়ি (প্রতি সেকেন্ডে রান করবে) */}
      {showTime && (
        <span className="inline-flex shrink-0 items-center gap-1 text-[var(--theme-text-title)] tabular-nums font-bold">
          <Clock className="size-3.5 text-[var(--theme-brand)] shrink-0" aria-hidden="true" />
          <time>{now ? fmt.time.format(now) : '--:--:--'}</time>
        </span>
      )}
    </div>
  )
}
