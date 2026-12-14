'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  CalendarDays,
  Check,
  Edit3,
  Plus,
  Save,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { BD_DISTRICTS, toBnDigits } from '@/lib/calendar-engine'
import {
  DEFAULT_CALENDAR_CONFIG,
  DEFAULT_MBSTU_2026_EVENTS,
  EVENT_TYPE_META,
  deleteCalendarEventFromSupabase,
  fetchCalendarConfigFromSupabase,
  fetchCalendarEventsFromSupabase,
  saveCalendarConfigBatchToSupabase,
  saveCalendarEventToSupabase,
  updateCalendarEventInSupabase,
  type CalendarConfig,
  type CalendarEventItem,
  type CalendarEventType,
} from '@/lib/mbstu-calendar-data'
import { uploadImage } from '@/lib/sb'

export function CalendarManager({ token: propToken }: { token?: string }) {
  const [token, setToken] = useState(propToken || '')
  const [config, setConfig] = useState<CalendarConfig>(DEFAULT_CALENDAR_CONFIG)
  const [events, setEvents] = useState<CalendarEventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [savingConfig, setSavingConfig] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  // Event form (Add / Edit)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [titleBn, setTitleBn] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [eventType, setEventType] = useState<CalendarEventType>('university_holiday')
  const [startDate, setStartDate] = useState('2026-12-16')
  const [endDate, setEndDate] = useState('2026-12-16')
  const [classDays, setClassDays] = useState('1')
  const [officeDays, setOfficeDays] = useState('1')
  const [isMoon, setIsMoon] = useState(false)
  const [noteBn, setNoteBn] = useState('')
  const [savingEvent, setSavingEvent] = useState(false)
  const [seeding2026, setSeeding2026] = useState(false)

  useEffect(() => {
    if (propToken) {
      setToken(propToken)
    } else if (typeof window !== 'undefined') {
      setToken(localStorage.getItem('mbstu_admin_token') || '')
    }
  }, [propToken])

  const loadAll = useCallback(async () => {
    setLoading(true)
    const [cfg, evs] = await Promise.all([
      fetchCalendarConfigFromSupabase(),
      fetchCalendarEventsFromSupabase(),
    ])
    setConfig(cfg)
    setEvents(evs)
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 5000)
  }

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !token) return
    setUploadingLogo(true)
    try {
      const url = await uploadImage(token, file)
      setConfig((prev) => ({ ...prev, calendarLogoUrl: url }))
      showNotice('ok', 'লোগো আপলোড হয়েছে! এখন "সেটিংস সেভ করুন" বাটনে চাপুন।')
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'লোগো আপলোড ব্যর্থ হয়েছে')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return showNotice('err', 'অ্যাডমিন টোকেন পাওয়া যায়নি')
    setSavingConfig(true)
    try {
      await saveCalendarConfigBatchToSupabase(token, config)
      showNotice('ok', 'ক্যালেন্ডার লোগো ও সকল সেটিংস সুপাবেজে সংরক্ষিত হয়েছে!')
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'সেটিংস সেভ করা যায়নি')
    } finally {
      setSavingConfig(false)
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setTitleBn('')
    setTitleEn('')
    setEventType('university_holiday')
    setStartDate('2026-12-16')
    setEndDate('2026-12-16')
    setClassDays('1')
    setOfficeDays('1')
    setIsMoon(false)
    setNoteBn('')
  }

  const startEdit = (ev: CalendarEventItem) => {
    setEditingId(ev.id)
    setTitleBn(ev.title_bn)
    setTitleEn(ev.title_en || '')
    setEventType(ev.event_type)
    setStartDate(ev.start_date)
    setEndDate(ev.end_date)
    setClassDays(String(ev.class_days ?? 0))
    setOfficeDays(String(ev.office_days ?? 0))
    setIsMoon(Boolean(ev.is_moon_dependent))
    setNoteBn(ev.note_bn || '')
  }

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !titleBn.trim()) return
    setSavingEvent(true)
    try {
      const year = Number(startDate.split('-')[0]) || 2026
      const payload = {
        title_bn: titleBn.trim(),
        title_en: titleEn.trim() || undefined,
        event_type: eventType,
        start_date: startDate,
        end_date: endDate >= startDate ? endDate : startDate,
        class_days: parseInt(classDays, 10) || 0,
        office_days: parseInt(officeDays, 10) || 0,
        is_moon_dependent: isMoon,
        note_bn: noteBn.trim() || undefined,
        year,
        is_active: true,
      }
      if (editingId) {
        await updateCalendarEventInSupabase(token, editingId, payload)
        showNotice('ok', 'ইভেন্ট সফলভাবে আপডেট করা হয়েছে!')
      } else {
        await saveCalendarEventToSupabase(token, payload)
        showNotice('ok', 'নতুন ইভেন্ট/ছুটি সফলভাবে যুক্ত হয়েছে!')
      }
      resetForm()
      await loadAll()
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'ইভেন্ট সংরক্ষণ ব্যর্থ হয়েছে')
    } finally {
      setSavingEvent(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!token) return
    try {
      await deleteCalendarEventFromSupabase(token, id)
      setEvents((prev) => prev.filter((x) => x.id !== id))
      showNotice('ok', 'ইভেন্ট মুছে ফেলা হয়েছে।')
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'মুছে ফেলা যায়নি')
    }
  }

  const handleSeed2026 = async () => {
    if (!token) return
    setSeeding2026(true)
    try {
      for (const item of DEFAULT_MBSTU_2026_EVENTS) {
        const exists = events.some(
          (e) => e.title_bn === item.title_bn && e.start_date === item.start_date
        )
        if (!exists) {
          await saveCalendarEventToSupabase(token, {
            title_bn: item.title_bn,
            title_en: item.title_en,
            event_type: item.event_type,
            start_date: item.start_date,
            end_date: item.end_date,
            class_days: item.class_days || 0,
            office_days: item.office_days || 0,
            is_moon_dependent: Boolean(item.is_moon_dependent),
            note_bn: item.note_bn,
            year: item.year,
            is_active: true,
          })
        }
      }
      await loadAll()
      showNotice('ok', '২০২৬ সালের সকল MBSTU ছুটি ও দিবস সুপাবেজে যুক্ত হয়েছে! এখন এডিট বা ডিলিট করতে পারবেন।')
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'সিড করা যায়নি')
    } finally {
      setSeeding2026(false)
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-4 sm:p-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white">
            <CalendarDays className="size-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold">ডিজিটাল ক্যালেন্ডার ও সময়সূচি ম্যানেজার</h2>
            <p className="text-xs opacity-75">লোগো, হিজরি সমন্বয়, ফিচার টগল ও বিশ্ববিদ্যালয়ের ছুটি/দিবস নিয়ন্ত্রণ</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSeed2026}
          disabled={seeding2026}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <Sparkles className="size-4" />
          {seeding2026 ? 'যুক্ত হচ্ছে...' : '২০২৬ MBSTU ক্যালেন্ডার ডাটাবেজে নিন'}
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${
            msg.type === 'ok'
              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-400 bg-rose-500/15 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* ১. লোগো ও সাধারণ সেটিংস */}
      <form onSubmit={handleSaveConfig} className="space-y-4 rounded-xl border border-slate-200 dark:border-white/10 p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-teal-600 dark:text-teal-400">
          <Settings className="size-4" />
          ১. ক্যালেন্ডার লোগো, লোকেশন ও ট্যাব সেটিংস
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-xs font-bold">ক্যালেন্ডার লোগো (URL বা আপলোড)</label>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={config.calendarLogoUrl || '/logo.png'}
                alt="Calendar Logo"
                className="size-12 rounded-xl border border-slate-300 bg-white object-contain p-1"
              />
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  value={config.calendarLogoUrl}
                  onChange={(e) => setConfig({ ...config, calendarLogoUrl: e.target.value })}
                  placeholder="/logo.png অথবা https://..."
                  className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-1.5 text-xs"
                />
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1 text-[11px] font-bold text-white cursor-pointer">
                  <Upload className="size-3.5" />
                  {uploadingLogo ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড করুন'}
                  <input type="file" accept="image/*" onChange={handleLogoFileChange} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold">শিরোনাম ও উপশিরোনাম</label>
            <input
              type="text"
              value={config.calendarTitleBn}
              onChange={(e) => setConfig({ ...config, calendarTitleBn: e.target.value })}
              placeholder="MBSTU ডিজিটাল ক্যালেন্ডার"
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={config.calendarSubtitleBn}
              onChange={(e) => setConfig({ ...config, calendarSubtitleBn: e.target.value })}
              placeholder="উপশিরোনাম"
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-1.5 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">ডিফল্ট জেলা</label>
            <select
              value={config.defaultDistrictId}
              onChange={(e) => setConfig({ ...config, defaultDistrictId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            >
              {BD_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameBn}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">হিজরি চাঁদ সমন্বয় (দিন)</label>
              <select
                value={config.hijriOffset}
                onChange={(e) => setConfig({ ...config, hijriOffset: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value={-2}>-২ দিন</option>
                <option value={-1}>-১ দিন</option>
                <option value={0}>০ (স্বাভাবিক)</option>
                <option value={1}>+১ দিন</option>
                <option value={2}>+২ দিন</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">সাহরি সতর্কতা (মিনিট)</label>
              <input
                type="number"
                min={0}
                max={10}
                value={config.sehriBufferMin}
                onChange={(e) => setConfig({ ...config, sehriBufferMin: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        {/* ট্যাব দৃশ্যমানতা */}
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { key: 'showNamazTab', label: 'নামাজের সময়সূচি' },
            { key: 'showRamadanTab', label: 'রমজান ক্যালেন্ডার' },
            { key: 'showHijriTab', label: 'হিজরি ও বাংলা' },
            { key: 'showQiblaTab', label: 'কিবলা কম্পাস' },
            { key: 'showTasbihTab', label: 'ডিজিটাল তাসবিহ' },
            { key: 'showTrackerTab', label: 'নামাজ ট্র্যাকার ও কাজা' },
          ].map((item) => {
            const k = item.key as keyof CalendarConfig
            const checked = Boolean(config[k])
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setConfig({ ...config, [k]: !checked })}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
                  checked
                    ? 'border-teal-500 bg-teal-600 text-white'
                    : 'border-slate-300 dark:border-white/20 opacity-60'
                }`}
              >
                {checked && <Check className="size-3" />}
                {item.label}
              </button>
            )
          })}
        </div>

        <button
          type="submit"
          disabled={savingConfig}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
        >
          <Save className="size-4" />
          {savingConfig ? 'সেভ হচ্ছে...' : 'লোগো ও সেটিংস সেভ করুন'}
        </button>
      </form>

      {/* ২. নতুন ইভেন্ট/ছুটি যোগ বা এডিট */}
      <form onSubmit={handleSaveEvent} className="space-y-3 rounded-xl border border-slate-200 dark:border-white/10 p-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-teal-600 dark:text-teal-400">
            <Plus className="size-4" />
            {editingId ? 'ইভেন্ট সংশোধন করুন' : '২. নতুন ছুটি, দিবস বা অনুষ্ঠান যোগ করুন'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-500 cursor-pointer"
            >
              <X className="size-3.5" /> বাতিল
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
            placeholder="শিরোনাম (বাংলায়) যেমন: বিশ্ববিদ্যালয় দিবস"
            className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="Title in English (ঐচ্ছিক)"
            className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
          />
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value as CalendarEventType)}
            className="rounded-lg border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
          >
            {Object.entries(EVENT_TYPE_META).map(([k, m]) => (
              <option key={k} value={k}>
                {m.labelBn}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-2.5 py-2 text-xs"
            />
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-2.5 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              value={classDays}
              onChange={(e) => setClassDays(e.target.value)}
              placeholder="ক্লাস ছুটি (দিন)"
              className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              value={officeDays}
              onChange={(e) => setOfficeDays(e.target.value)}
              placeholder="অফিস ছুটি (দিন)"
              className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            value={noteBn}
            onChange={(e) => setNoteBn(e.target.value)}
            placeholder="বিস্তারিত নোট (যেমন: চাঁদ দেখার ওপর নির্ভরশীল)"
            className="rounded-lg border border-slate-300 dark:border-white/20 bg-transparent px-3 py-2 text-xs"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={isMoon}
            onChange={(e) => setIsMoon(e.target.checked)}
          />
          চাঁদ দেখার ওপর নির্ভরশীল
        </label>

        <div>
          <button
            type="submit"
            disabled={savingEvent}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            <Save className="size-4" />
            {savingEvent ? 'সংরক্ষণ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'ইভেন্ট যোগ করুন'}
          </button>
        </div>
      </form>

      {/* ৩. সুপাবেজে থাকা ইভেন্টের তালিকা */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold">
          সুপাবেজ ডাটাবেজে সংরক্ষিত ইভেন্ট ({toBnDigits(events.length)}টি)
        </h3>
        {loading ? (
          <p className="text-xs opacity-70">লোড হচ্ছে...</p>
        ) : events.length === 0 ? (
          <p className="text-xs opacity-75">
            ডাটাবেজে এখনো কোনো কাস্টম ইভেন্ট নেই (সাইট বিল্ট-ইন ২০২৬ ও ২০২৭ ক্যালেন্ডার দেখাচ্ছে)। ওপরে “২০২৬ MBSTU ক্যালেন্ডার ডাটাবেজে নিন” চাপলে সব ইভেন্ট এখানে চলে আসবে।
          </p>
        ) : (
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-white/10 p-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{ev.title_bn}</p>
                  <p className="opacity-75">
                    {ev.start_date} → {ev.end_date} ({EVENT_TYPE_META[ev.event_type]?.labelBn})
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(ev)}
                    className="rounded-lg bg-amber-500/20 p-1.5 text-amber-600 dark:text-amber-300 cursor-pointer"
                    title="এডিট"
                  >
                    <Edit3 className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ev.id)}
                    className="rounded-lg bg-rose-500/20 p-1.5 text-rose-600 dark:text-rose-300 cursor-pointer"
                    title="মুছুন"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
