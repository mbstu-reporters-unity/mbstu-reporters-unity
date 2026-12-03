'use client'

import { useEffect, useState } from 'react'
import { CalendarDays, Clock } from 'lucide-react'

const BANGLA_DAYS = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
]

const BANGLA_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
]

function toBanglaDigits(str: string | number): string {
  return String(str).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
}

function formatBanglaFullDate(now: Date): string {
  const dhakaDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Dhaka' }))
  const weekday = BANGLA_DAYS[dhakaDate.getDay()]
  const day = toBanglaDigits(dhakaDate.getDate())
  const month = BANGLA_MONTHS[dhakaDate.getMonth()]
  const year = toBanglaDigits(dhakaDate.getFullYear())
  return `${weekday}, ${day} ${month} ${year}`
}

function formatBanglaTime(now: Date): string {
  const dhakaDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Dhaka' }))
  let hours = dhakaDate.getHours()
  const minutes = toBanglaDigits(String(dhakaDate.getMinutes()).padStart(2, '0'))
  const seconds = toBanglaDigits(String(dhakaDate.getSeconds()).padStart(2, '0'))
  const isPm = hours >= 12
  hours = hours % 12 || 12
  const hoursBn = toBanglaDigits(String(hours).padStart(2, '0'))
  const period = isPm ? 'পিএম' : 'এএম'
  return `${hoursBn}:${minutes}:${seconds} ${period}`
}

export function LiveClock({
  showDate = true,
  showTime = true,
}: {
  showDate?: boolean
  showTime?: boolean
} = {}) {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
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
      {/* পূর্ণাঙ্গ বাংলা তারিখ */}
      {showDate && (
        <span className="inline-flex min-w-0 items-center gap-1 text-[var(--theme-text-body)] font-bold">
          <CalendarDays className="size-3.5 text-[var(--theme-brand)] shrink-0" aria-hidden="true" />
          <span className="truncate">{now ? formatBanglaFullDate(now) : '...'}</span>
        </span>
      )}

      {showDate && showTime && (
        <span className="text-[var(--theme-card-border)] opacity-60" aria-hidden="true">·</span>
      )}

      {/* সেকেন্ডসহ বাংলা লাইভ ঘড়ি */}
      {showTime && (
        <span className="inline-flex shrink-0 items-center gap-1 text-[var(--theme-text-title)] tabular-nums font-bold">
          <Clock className="size-3.5 text-[var(--theme-brand)] shrink-0" aria-hidden="true" />
          <time>{now ? formatBanglaTime(now) : '--:--:--'}</time>
        </span>
      )}
    </div>
  )
}
