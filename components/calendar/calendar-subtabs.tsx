'use client'

import React, { useMemo, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react'
import {
  BN_MONTHS_GREGORIAN,
  BN_WEEKDAYS_SHORT,
  calculatePrayerTimes,
  formatHourToBn12,
  formatIsoDate,
  generateRamadanSchedule,
  getBengaliDate,
  getHijriDate,
  getUpcomingIslamicMilestones,
  toBnDigits,
  type AsrMethod,
} from '@/lib/calendar-engine'
import {
  EVENT_TYPE_META,
  RAMADAN_DUAS,
  type CalendarEventItem,
  type CalendarEventType,
} from '@/lib/mbstu-calendar-data'

export type PrayerLogDay = {
  fajr?: boolean
  dhuhr?: boolean
  asr?: boolean
  maghrib?: boolean
  isha?: boolean
}

export type QazaCounts = {
  fajr: number
  dhuhr: number
  asr: number
  maghrib: number
  isha: number
  witr: number
}

/* ==================== ১. নামাজের চিরস্থায়ী সময়সূচি ==================== */

export function NamazTimetableView({
  lat,
  lng,
  locationLabel,
  todayIso,
  asrMethod,
  sehriBufferMin,
  onChangeAsr,
  onOpenLocation,
}: {
  lat: number
  lng: number
  locationLabel: string
  todayIso: string
  asrMethod: AsrMethod
  sehriBufferMin: number
  onChangeAsr: (m: AsrMethod) => void
  onOpenLocation: () => void
}) {
  const initNow = useMemo(() => new Date(), [])
  const [year, setYear] = useState(initNow.getFullYear())
  const [month, setMonth] = useState(initNow.getMonth())

  const rows = useMemo(() => {
    const days = new Date(year, month + 1, 0).getDate()
    const out = []
    for (let d = 1; d <= days; d++) {
      const dt = new Date(year, month, d, 12, 0, 0)
      const p = calculatePrayerTimes(dt, lat, lng, asrMethod, sehriBufferMin)
      out.push({
        day: d,
        iso: formatIsoDate(dt),
        weekday: BN_WEEKDAYS_SHORT[dt.getDay()],
        fajr: formatHourToBn12(p.fajr),
        sunrise: formatHourToBn12(p.sunrise),
        dhuhr: formatHourToBn12(p.dhuhr),
        asr: formatHourToBn12(p.asr),
        maghrib: formatHourToBn12(p.maghrib),
        isha: formatHourToBn12(p.isha),
      })
    }
    return out
  }, [year, month, lat, lng, asrMethod, sehriBufferMin])

  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-black text-white">নামাজের সময়সূচি</h1>
          <p className="text-xs text-emerald-300">চিরস্থায়ী • যেকোনো মাস ও বছর</p>
        </div>
        <button
          type="button"
          onClick={onOpenLocation}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-emerald-950/70 px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
        >
          <MapPin className="size-3.5" />
          {locationLabel} পরিবর্তন
        </button>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-950/60 px-3 py-2.5">
        <button
          type="button"
          onClick={() => {
            if (month === 0) {
              setMonth(11)
              setYear((y) => y - 1)
            } else setMonth((m) => m - 1)
          }}
          className="flex size-8 items-center justify-center rounded-full bg-emerald-900/80 text-white cursor-pointer"
          aria-label="আগের মাস"
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="text-center">
          <p className="text-sm sm:text-base font-black text-white">
            {BN_MONTHS_GREGORIAN[month]} {toBnDigits(year)}
          </p>
          <p className="text-[11px] text-emerald-300">
            সাহরি = ফজর - {toBnDigits(sehriBufferMin)} মি.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (month === 11) {
              setMonth(0)
              setYear((y) => y + 1)
            } else setMonth((m) => m + 1)
          }}
          className="flex size-8 items-center justify-center rounded-full bg-emerald-900/80 text-white cursor-pointer"
          aria-label="পরের মাস"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChangeAsr('hanafi')}
          className={`rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
            asrMethod === 'hanafi'
              ? 'border-emerald-400 bg-emerald-600 text-white'
              : 'border-emerald-500/30 bg-emerald-950/60 text-emerald-200'
          }`}
        >
          হানাফি মাজহাব (বাংলাদেশ)
        </button>
        <button
          type="button"
          onClick={() => onChangeAsr('shafi')}
          className={`rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
            asrMethod === 'shafi'
              ? 'border-emerald-400 bg-emerald-600 text-white'
              : 'border-emerald-500/30 bg-emerald-950/60 text-emerald-200'
          }`}
        >
          শাফেয়ী / সাধারণ আসর
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-emerald-500/20">
        <table className="w-full text-center text-xs">
          <thead className="bg-emerald-950 text-emerald-300">
            <tr>
              <th className="py-2.5 px-2">তারিখ</th>
              <th className="py-2.5 px-1.5">ফজর</th>
              <th className="py-2.5 px-1.5">সূর্যোদয়</th>
              <th className="py-2.5 px-1.5">যোহর</th>
              <th className="py-2.5 px-1.5">আসর</th>
              <th className="py-2.5 px-1.5">মাগরিব</th>
              <th className="py-2.5 px-1.5">এশা</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-500/15">
            {rows.map((r) => {
              const isToday = r.iso === todayIso
              return (
                <tr
                  key={r.iso}
                  className={
                    isToday
                      ? 'bg-emerald-700/50 font-bold text-amber-300'
                      : 'bg-emerald-950/35 text-emerald-100 hover:bg-emerald-900/35'
                  }
                >
                  <td className="py-2 px-2">
                    <span className="font-bold">{toBnDigits(r.day)}</span>{' '}
                    <span className="text-[10px] opacity-75">{r.weekday}</span>
                  </td>
                  <td className="py-2 px-1.5">{r.fajr}</td>
                  <td className="py-2 px-1.5 opacity-80">{r.sunrise}</td>
                  <td className="py-2 px-1.5">{r.dhuhr}</td>
                  <td className="py-2 px-1.5">{r.asr}</td>
                  <td className="py-2 px-1.5">{r.maghrib}</td>
                  <td className="py-2 px-1.5">{r.isha}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ==================== ২. রমজান ক্যালেন্ডার ও দোয়া ==================== */

export function RamadanView({
  now,
  lat,
  lng,
  locationLabel,
  todayIso,
  hijriOffset,
  asrMethod,
  sehriBufferMin,
  todaySehri,
  todayIftar,
}: {
  now: Date
  lat: number
  lng: number
  locationLabel: string
  todayIso: string
  hijriOffset: number
  asrMethod: AsrMethod
  sehriBufferMin: number
  todaySehri: string
  todayIftar: string
}) {
  const initialHijri = useMemo(() => getHijriDate(now, hijriOffset), [now, hijriOffset])
  const [ramadanYear, setRamadanYear] = useState(() =>
    initialHijri.month > 9 ? initialHijri.year + 1 : initialHijri.year
  )

  const schedule = useMemo(
    () => generateRamadanSchedule(ramadanYear, lat, lng, hijriOffset, asrMethod, sehriBufferMin),
    [ramadanYear, lat, lng, hijriOffset, asrMethod, sehriBufferMin]
  )

  const countdownDays = useMemo(() => {
    if (schedule.length === 0) return 0
    const start = schedule[0].date.getTime()
    const todayNoon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0).getTime()
    return Math.max(0, Math.round((start - todayNoon) / 86400000))
  }, [schedule, now])

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-[#0d3b2b] to-[#062017] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h1 className="text-lg font-black text-white">রমজান {toBnDigits(ramadanYear)} হিজরি</h1>
            <p className="text-xs text-emerald-200">{locationLabel}-এর সাহরি ও ইফতারের সময়সূচি</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRamadanYear((y) => y - 1)}
              className="rounded-lg border border-emerald-400/30 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
            >
              {toBnDigits(ramadanYear - 1)}
            </button>
            <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-black text-[#052016]">
              {toBnDigits(ramadanYear)}
            </span>
            <button
              type="button"
              onClick={() => setRamadanYear((y) => y + 1)}
              className="rounded-lg border border-emerald-400/30 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
            >
              {toBnDigits(ramadanYear + 1)}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/60 p-4 text-center">
          <p className="text-xs text-emerald-200">রমজান শুরু হতে আনুমানিক</p>
          <p className="mt-1 text-3xl font-black text-white">
            {countdownDays === 0 ? 'চলমান / সম্পন্ন' : `${toBnDigits(countdownDays)} দিন`}
          </p>
          {schedule.length > 0 && (
            <p className="mt-1 text-xs text-amber-300">
              {toBnDigits(schedule[0].date.getDate())} {BN_MONTHS_GREGORIAN[schedule[0].date.getMonth()]}{' '}
              {toBnDigits(schedule[0].date.getFullYear())} –{' '}
              {toBnDigits(schedule[schedule.length - 1].date.getDate())}{' '}
              {BN_MONTHS_GREGORIAN[schedule[schedule.length - 1].date.getMonth()]}{' '}
              {toBnDigits(schedule[schedule.length - 1].date.getFullYear())} (চাঁদ দেখা সাপেক্ষে)
            </p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-900/40 p-3">
              <p className="text-[11px] text-emerald-200">আজকের সাহরির শেষ</p>
              <p className="text-xl font-black text-white">{todaySehri}</p>
            </div>
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-3">
              <p className="text-[11px] text-amber-200">আজকের ইফতার</p>
              <p className="text-xl font-black text-amber-300">{todayIftar}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4">
        <h2 className="text-sm sm:text-base font-bold text-white mb-3">
          সাহরি ও ইফতারের ৩০ দিনের সময়সূচি ({locationLabel})
        </h2>
        <div className="overflow-x-auto rounded-xl border border-emerald-500/20">
          <table className="w-full text-center text-xs">
            <thead className="bg-emerald-950 text-emerald-300">
              <tr>
                <th className="py-2.5 px-2">রোজা</th>
                <th className="py-2.5 px-2">তারিখ</th>
                <th className="py-2.5 px-2">সাহরি শেষ</th>
                <th className="py-2.5 px-2">ফজর</th>
                <th className="py-2.5 px-2">ইফতার</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-500/15">
              {schedule.map((row) => (
                <tr
                  key={row.roza}
                  className={
                    row.isoDate === todayIso
                      ? 'bg-emerald-700/50 font-bold text-amber-300'
                      : 'bg-emerald-950/35 text-emerald-100'
                  }
                >
                  <td className="py-2 px-2 font-bold">{toBnDigits(row.roza)}</td>
                  <td className="py-2 px-2">
                    {toBnDigits(row.date.getDate())} {BN_MONTHS_GREGORIAN[row.date.getMonth()]}, {row.weekdayBn}
                  </td>
                  <td className="py-2 px-2">{row.sehriEnd}</td>
                  <td className="py-2 px-2 opacity-80">{row.fajr}</td>
                  <td className="py-2 px-2 font-bold text-amber-300">{row.iftar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2.5 text-[11px] text-emerald-300/80">
          শেষ দশকের বেজোড় রাতগুলোতে (২১, ২৩, ২৫, ২৭, ২৯) লাইলাতুল কদর অনুসন্ধান করা হয়।
        </p>
      </div>

      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-3">
        <h2 className="text-sm sm:text-base font-bold text-white">রমজানের দোয়া</h2>
        {RAMADAN_DUAS.map((d) => (
          <div key={d.title} className="rounded-xl border border-emerald-500/20 bg-emerald-950/55 p-3.5">
            <p className="text-xs font-bold text-amber-300 mb-1.5">{d.title}</p>
            <p className="text-right text-lg sm:text-xl font-bold text-white leading-loose" dir="rtl">
              {d.arabic}
            </p>
            <p className="mt-2 text-xs text-emerald-100">{d.bn}</p>
            <p className="mt-1 text-[10px] text-emerald-300/75">— {d.ref}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ==================== ৩. হিজরি ও বাংলা ক্যালেন্ডার ==================== */

export function HijriView({
  now,
  todayIso,
  hijriOffset,
}: {
  now: Date
  todayIso: string
  hijriOffset: number
}) {
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())

  const todayHijri = useMemo(() => getHijriDate(now, hijriOffset), [now, hijriOffset])
  const todayBengali = useMemo(() => getBengaliDate(now), [now])
  const milestones = useMemo(() => getUpcomingIslamicMilestones(now, hijriOffset), [now, hijriOffset])

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1, 12, 0, 0)
    const startW = first.getDay()
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate()
    const out: Array<{ iso: string; gDay?: number; hDay?: number; bDay?: number }> = []
    for (let i = 0; i < startW; i++) out.push({ iso: `e-${i}` })
    for (let d = 1; d <= totalDays; d++) {
      const dt = new Date(viewYear, viewMonth, d, 12, 0, 0)
      out.push({
        iso: formatIsoDate(dt),
        gDay: d,
        hDay: getHijriDate(dt, hijriOffset).day,
        bDay: getBengaliDate(dt).day,
      })
    }
    return out
  }, [viewYear, viewMonth, hijriOffset])

  const midMonthHijri = getHijriDate(new Date(viewYear, viewMonth, 15, 12, 0, 0), hijriOffset)

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-3">
        <div>
          <h1 className="text-base sm:text-lg font-black text-white">হিজরি ও বাংলা ক্যালেন্ডার</h1>
          <p className="text-xs text-emerald-300">
            আজ: {todayHijri.formatted} • {todayBengali.formatted} বঙ্গাব্দ
          </p>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-950/60 px-3 py-2">
          <button
            type="button"
            onClick={() => {
              if (viewMonth === 0) {
                setViewMonth(11)
                setViewYear((y) => y - 1)
              } else setViewMonth((m) => m - 1)
            }}
            className="flex size-8 items-center justify-center rounded-full bg-emerald-900 text-white cursor-pointer"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="text-center">
            <p className="text-sm font-black text-white">
              {BN_MONTHS_GREGORIAN[viewMonth]} {toBnDigits(viewYear)}
            </p>
            <p className="text-[11px] text-emerald-300">
              {midMonthHijri.monthName} {toBnDigits(midMonthHijri.year)} হিজরি
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (viewMonth === 11) {
                setViewMonth(0)
                setViewYear((y) => y + 1)
              } else setViewMonth((m) => m + 1)
            }}
            className="flex size-8 items-center justify-center rounded-full bg-emerald-900 text-white cursor-pointer"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-emerald-300 font-bold">
          {BN_WEEKDAYS_SHORT.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell) => {
            if (!cell.gDay) return <div key={cell.iso} className="h-12 rounded-xl bg-emerald-950/20" />
            const isToday = cell.iso === todayIso
            return (
              <div
                key={cell.iso}
                className={`flex h-12 flex-col items-center justify-center rounded-xl border ${
                  isToday
                    ? 'border-amber-400 bg-emerald-700/80 text-white'
                    : 'border-emerald-500/20 bg-emerald-950/50 text-emerald-100'
                }`}
              >
                <span className="text-xs font-black">{toBnDigits(cell.gDay)}</span>
                <span className="text-[9px] text-amber-300/90">
                  হি {toBnDigits(cell.hDay || '')} • বা {toBnDigits(cell.bDay || '')}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-2.5">
        <h2 className="text-sm sm:text-base font-bold text-white">আসন্ন গুরুত্বপূর্ণ দিন</h2>
        {milestones.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/55 px-3.5 py-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Star className="size-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{m.titleBn}</p>
                <p className="text-[11px] text-emerald-300">
                  {toBnDigits(m.date.getDate())} {BN_MONTHS_GREGORIAN[m.date.getMonth()]}{' '}
                  {toBnDigits(m.date.getFullYear())} • {m.hijriLabel}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-800/60 px-2.5 py-1 text-xs font-bold text-amber-300">
              {m.daysRemaining === 0 ? 'আজ' : `${toBnDigits(m.daysRemaining)} দিন`}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ==================== ৪. জাতীয়, ধর্মীয় ও বিশ্ববিদ্যালয় দিবস ==================== */

export function DaysView({
  viewYear,
  onChangeYear,
  events,
}: {
  viewYear: number
  onChangeYear: (y: number) => void
  events: CalendarEventItem[]
}) {
  const [filter, setFilter] = useState<'all' | CalendarEventType>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      if (filter !== 'all' && ev.event_type !== filter) return false
      if (query.trim()) {
        const q = query.trim().toLowerCase()
        return (
          ev.title_bn.toLowerCase().includes(q) ||
          (ev.title_en || '').toLowerCase().includes(q) ||
          (ev.note_bn || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [events, filter, query])

  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-black text-white">
            জাতীয়, ধর্মীয় ও বিশ্ববিদ্যালয় দিবস ({toBnDigits(viewYear)})
          </h1>
          <p className="text-xs text-emerald-300">মাভাবিপ্রবির ছুটির তালিকা, কর্মসূচি ও বিশেষ দিবস</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeYear(viewYear - 1)}
            className="rounded-lg border border-emerald-500/30 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
          >
            {toBnDigits(viewYear - 1)}
          </button>
          <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-black text-[#052016]">
            {toBnDigits(viewYear)}
          </span>
          <button
            type="button"
            onClick={() => onChangeYear(viewYear + 1)}
            className="rounded-lg border border-emerald-500/30 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
          >
            {toBnDigits(viewYear + 1)}
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-2.5 size-4 text-emerald-300" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="দিবস বা ছুটি খুঁজুন..."
          className="w-full rounded-xl border border-emerald-500/30 bg-emerald-950/70 pl-9 pr-3 py-2 text-xs text-white placeholder:text-emerald-300/60"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'all', label: 'সবগুলো' },
          { key: 'university_holiday', label: 'ক্লাস ও অফিস ছুটি' },
          { key: 'class_holiday', label: 'শুধু ক্লাস ছুটি' },
          { key: 'university_special', label: 'বিশ্ববিদ্যালয় দিবস' },
          { key: 'national_day', label: 'জাতীয় দিবস' },
          { key: 'islamic_day', label: 'ধর্মীয় দিবস' },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key as 'all' | CalendarEventType)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
              filter === f.key
                ? 'border-amber-400 bg-amber-400 text-[#052016]'
                : 'border-emerald-500/25 bg-emerald-950/60 text-emerald-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {filtered.map((ev) => (
          <div key={ev.id} className="rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-white">{ev.title_bn}</h3>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  EVENT_TYPE_META[ev.event_type].badgeCls
                }`}
              >
                {EVENT_TYPE_META[ev.event_type].labelBn}
              </span>
            </div>
            <p className="mt-1 text-xs text-amber-300 font-bold">
              {ev.start_date === ev.end_date
                ? toBnDigits(ev.start_date)
                : `${toBnDigits(ev.start_date)} থেকে ${toBnDigits(ev.end_date)}`}
              {ev.class_days ? ` • ক্লাস ছুটি: ${toBnDigits(ev.class_days)} দিন` : ''}
              {ev.office_days ? ` • অফিস ছুটি: ${toBnDigits(ev.office_days)} দিন` : ''}
            </p>
            {ev.note_bn && <p className="mt-1 text-xs text-emerald-200/85">{ev.note_bn}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ==================== ৫. কিবলা কম্পাস ==================== */

export function QiblaView({
  bearing,
  distanceKm,
  locationLabel,
}: {
  bearing: number
  distanceKm: number
  locationLabel: string
}) {
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null)
  const [status, setStatus] = useState<'idle' | 'active' | 'unsupported'>('idle')

  const startCompass = async () => {
    if (typeof window === 'undefined') return
    try {
      const devOri = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>
      }
      if (devOri && typeof devOri.requestPermission === 'function') {
        const perm = await devOri.requestPermission()
        if (perm !== 'granted') {
          setStatus('unsupported')
          return
        }
      }
      let received = false
      const handler = (e: DeviceOrientationEvent) => {
        const wk = (e as unknown as { webkitCompassHeading?: number }).webkitCompassHeading
        if (typeof wk === 'number') {
          received = true
          setDeviceHeading(Math.round(wk))
          setStatus('active')
        } else if (typeof e.alpha === 'number') {
          received = true
          setDeviceHeading(Math.round((360 - e.alpha) % 360))
          setStatus('active')
        }
      }
      window.addEventListener('deviceorientation', handler, true)
      setTimeout(() => {
        if (!received) setStatus('unsupported')
      }, 1500)
    } catch {
      setStatus('unsupported')
    }
  }

  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-5 text-center space-y-4">
      <div>
        <h1 className="text-lg font-black text-white">কিবলা কম্পাস</h1>
        <p className="text-xs text-emerald-300">কাবা শরীফের দিক — উত্তর দিক থেকে ঘড়ির কাঁটার দিকে</p>
      </div>

      <p className="text-4xl font-black text-amber-300">{toBnDigits(bearing)}°</p>

      <div className="relative mx-auto size-64 flex items-center justify-center">
        <div
          className="relative size-60 rounded-full border-4 border-emerald-500/35 bg-emerald-950/80 shadow-inner transition-transform duration-200"
          style={{ transform: `rotate(${deviceHeading !== null ? -deviceHeading : 0}deg)` }}
        >
          <span className="absolute top-2 left-1/2 -translate-x-1/2 text-xs font-black text-rose-400">উ</span>
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs font-bold text-emerald-200">দ</span>
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-200">পূ</span>
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-200">প</span>

          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ transform: `rotate(${bearing}deg)` }}
          >
            <div className="relative h-44 w-1.5 flex flex-col items-center">
              <div className="rounded-md border border-amber-300 bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-[#041c14] shadow">
                কাবা
              </div>
              <div className="w-1 flex-1 bg-gradient-to-b from-amber-300 to-emerald-500/30 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={startCompass}
        className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-700/70 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 cursor-pointer"
      >
        <Compass className="size-4" />
        {status === 'active' ? 'লাইভ সেন্সর চালু আছে' : 'ফোনের কম্পাস সেন্সর চালু করুন'}
      </button>

      {status === 'unsupported' && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          এই ব্রাউজারে কম্পাস সেন্সর পাওয়া যায়নি। পশ্চিম দিক থেকে {toBnDigits(Math.abs(bearing - 270))}° উত্তরে — সূর্যাস্তের দিক দেখে মিলিয়ে নিন।
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-3 text-xs">
        <div>
          <p className="text-emerald-300">মক্কার দূরত্ব</p>
          <p className="font-black text-white">{toBnDigits(distanceKm)} কিমি</p>
        </div>
        <div>
          <p className="text-emerald-300">ফোনের দিক</p>
          <p className="font-black text-white">{deviceHeading !== null ? `${toBnDigits(deviceHeading)}°` : '—'}</p>
        </div>
        <div>
          <p className="text-emerald-300">অবস্থান</p>
          <p className="font-black text-amber-300 truncate">{locationLabel}</p>
        </div>
      </div>
    </div>
  )
}

/* ==================== ৬. ডিজিটাল তাসবিহ ==================== */

export function TasbihView({
  tasbihType,
  tasbihTarget,
  tasbihCounts,
  tasbihRounds,
  tasbihTotal,
  onSelectType,
  onTap,
  onReset,
  onChangeTarget,
}: {
  tasbihType: 'subhanallah' | 'alhamdulillah' | 'allahuakbar'
  tasbihTarget: number
  tasbihCounts: Record<string, number>
  tasbihRounds: number
  tasbihTotal: number
  onSelectType: (t: 'subhanallah' | 'alhamdulillah' | 'allahuakbar') => void
  onTap: () => void
  onReset: () => void
  onChangeTarget: (t: number) => void
}) {
  const cur = tasbihCounts[tasbihType] || 0
  const pct = Math.min(100, Math.round((cur / Math.max(1, tasbihTarget)) * 100))

  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 sm:p-6 space-y-5 text-center">
      <div className="flex items-center justify-between">
        <h1 className="text-base sm:text-lg font-black text-white">ডিজিটাল তাসবিহ</h1>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-950/70 px-3 py-1 text-xs font-bold text-emerald-200 hover:text-white cursor-pointer"
        >
          <RotateCcw className="size-3.5" /> রিসেট
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { key: 'subhanallah', label: 'সুবহানাল্লাহ' },
          { key: 'alhamdulillah', label: 'আলহামদুলিল্লাহ' },
          { key: 'allahuakbar', label: 'আল্লাহু আকবার' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => onSelectType(t.key as 'subhanallah' | 'alhamdulillah' | 'allahuakbar')}
            className={`rounded-xl border py-2 px-1 text-xs font-bold transition cursor-pointer ${
              tasbihType === t.key
                ? 'border-emerald-400 bg-emerald-700/70 text-white'
                : 'border-emerald-500/25 bg-emerald-950/60 text-emerald-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        <p className="text-3xl font-bold text-white">
          {tasbihType === 'subhanallah'
            ? 'سُبْحَانَ اللَّهِ'
            : tasbihType === 'alhamdulillah'
              ? 'الْحَمْدُ لِلَّهِ'
              : 'اللَّهُ أَكْبَرُ'}
        </p>
        <p className="mt-1 text-xs text-emerald-200">
          {tasbihType === 'subhanallah'
            ? 'আল্লাহ পবিত্র ও মহান'
            : tasbihType === 'alhamdulillah'
              ? 'সকল প্রশংসা আল্লাহর'
              : 'আল্লাহ সর্বশ্রেষ্ঠ'}
        </p>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onTap}
          className="relative flex size-52 flex-col items-center justify-center rounded-full border-8 border-emerald-500/25 bg-gradient-to-b from-emerald-800/70 to-emerald-950 shadow-2xl active:scale-95 transition cursor-pointer select-none"
          style={{
            boxShadow: `inset 0 0 0 4px rgba(251,191,36,${(pct / 100) * 0.45})`,
          }}
        >
          <span className="text-5xl font-black text-white">{toBnDigits(cur)}</span>
          <span className="mt-1 text-xs text-emerald-300">লক্ষ্য {toBnDigits(tasbihTarget)}</span>
          <span className="mt-1 text-xs font-bold text-amber-300">ট্যাপ করুন</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-2.5">
          <p className="text-[11px] text-emerald-300">রাউন্ড</p>
          <p className="text-base font-black text-white">{toBnDigits(tasbihRounds)}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-2.5">
          <p className="text-[11px] text-emerald-300">এই জিকির</p>
          <p className="text-base font-black text-white">{toBnDigits(cur)}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-2.5">
          <p className="text-[11px] text-emerald-300">সর্বমোট</p>
          <p className="text-base font-black text-amber-300">{toBnDigits(tasbihTotal)}</p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        {[33, 99, 100, 1000].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onChangeTarget(t)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
              tasbihTarget === t
                ? 'border-amber-400 bg-amber-400 text-[#052016]'
                : 'border-emerald-500/25 bg-emerald-950/60 text-emerald-100'
            }`}
          >
            {toBnDigits(t)}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ==================== ৭. নামাজ ট্র্যাকার ও কাজা হিসাব ==================== */

export function TrackerQazaView({
  todayLog,
  todayCompletedCount,
  last7Days,
  qazaCounts,
  onTogglePrayer,
  onUpdateQaza,
}: {
  todayLog: PrayerLogDay
  todayCompletedCount: number
  last7Days: Array<{ iso: string; dayShort: string; count: number; isToday: boolean }>
  qazaCounts: QazaCounts
  onTogglePrayer: (k: keyof PrayerLogDay) => void
  onUpdateQaza: (k: keyof QazaCounts, delta: number) => void
}) {
  const totalQaza = Object.values(qazaCounts).reduce((a, b) => a + b, 0)

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base sm:text-lg font-black text-white">আজকের নামাজ ট্র্যাকার</h1>
            <p className="text-xs text-emerald-300">আজ যা আদায় করেছেন তাতে চাপ দিন</p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-900/60 px-3 py-1.5 text-xs font-bold text-amber-300">
            <Flame className="size-4" />
            {toBnDigits(todayCompletedCount)}/৫ ওয়াক্ত
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {(
            [
              { key: 'fajr', label: 'ফজর' },
              { key: 'dhuhr', label: 'যোহর' },
              { key: 'asr', label: 'আসর' },
              { key: 'maghrib', label: 'মাগরিব' },
              { key: 'isha', label: 'এশা' },
            ] as Array<{ key: keyof PrayerLogDay; label: string }>
          ).map((w) => {
            const done = Boolean(todayLog[w.key])
            return (
              <button
                key={w.key}
                type="button"
                onClick={() => onTogglePrayer(w.key)}
                className={`flex flex-col items-center justify-center rounded-xl border py-3 transition cursor-pointer ${
                  done
                    ? 'border-emerald-400 bg-emerald-500 text-[#041d14] font-bold'
                    : 'border-emerald-500/25 bg-emerald-950/60 text-emerald-200'
                }`}
              >
                <span className="flex size-6 items-center justify-center rounded-full border border-current mb-1">
                  {done ? <Check className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current opacity-50" />}
                </span>
                <span className="text-xs font-bold">{w.label}</span>
              </button>
            )
          })}
        </div>

        {/* গত ৭ দিন */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/50 p-3">
          <p className="text-xs font-bold text-emerald-200 mb-3">গত ৭ দিন</p>
          <div className="grid grid-cols-7 gap-2 items-end h-24">
            {last7Days.map((d) => (
              <div key={d.iso} className="flex flex-col items-center gap-1 h-full justify-end">
                <span className="text-[10px] text-emerald-300">{toBnDigits(d.count)}</span>
                <div className="w-full max-w-[22px] rounded-t-md bg-emerald-900/70 h-14 flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      d.isToday ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ height: `${Math.max(12, (d.count / 5) * 100)}%` }}
                  />
                </div>
                <span className={`text-[10px] ${d.isToday ? 'font-bold text-amber-300' : 'text-emerald-200'}`}>
                  {d.dayShort}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* কাজা নামাজের হিসাব */}
      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a2c20] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white">কাজা নামাজের হিসাব</h2>
            <p className="text-[11px] text-emerald-300">ছুটে যাওয়া নামাজের সংখ্যা যোগ করুন, আদায় করলে কমিয়ে দিন</p>
          </div>
          <span className="rounded-full bg-rose-500/20 border border-rose-400/30 px-3 py-1 text-xs font-bold text-rose-200">
            মোট বাকি: {toBnDigits(totalQaza)} ওয়াক্ত
          </span>
        </div>

        <div className="space-y-2">
          {(
            [
              { key: 'fajr', label: 'ফজর' },
              { key: 'dhuhr', label: 'যোহর' },
              { key: 'asr', label: 'আসর' },
              { key: 'maghrib', label: 'মাগরিব' },
              { key: 'isha', label: 'এশা' },
              { key: 'witr', label: 'বিতর' },
            ] as Array<{ key: keyof QazaCounts; label: string }>
          ).map((q) => (
            <div
              key={q.key}
              className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-950/55 px-3.5 py-2.5"
            >
              <span className="text-sm font-bold text-white">{q.label}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onUpdateQaza(q.key, -1)}
                  className="flex size-8 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-900/60 text-white cursor-pointer"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-black text-amber-300">
                  {toBnDigits(qazaCounts[q.key] || 0)}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQaza(q.key, 1)}
                  className="flex size-8 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-700/70 text-white cursor-pointer"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
