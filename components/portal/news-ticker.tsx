'use client'

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Volume2,
  VolumeX,
  Radio,
  Siren,
  Flame,
  Zap,
  BellRing,
  Megaphone,
  Newspaper,
  AlertTriangle,
  Sparkles,
  Star,
  Award,
  Clock,
  Compass,
  CheckCircle2,
  ShieldAlert,
  Activity,
  Info,
  Globe,
  FlameKindling,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
} from 'lucide-react'
import {
  getLiveTicker,
  DEFAULT_SPEED,
  getTickerBadgeConfig,
  DEFAULT_TICKER_BADGE_CONFIG,
  bn,
  isTickerExpired,
  tickerAnimClass,
  tickerBgAnimClass,
  type TickerItem,
  type TickerBadgeConfig,
} from '@/lib/ticker'

const POLL = 120000
const MASK = 'linear-gradient(to right, transparent 0, #000 6px, #000 calc(100% - 6px), transparent 100%)'

export function renderTickerBadgeIcon(key?: string, className = 'size-3.5 shrink-0') {
  switch (key) {
    case 'radio': return <Radio className={className} />
    case 'siren': return <Siren className={className} />
    case 'flame': return <Flame className={className} />
    case 'zap': return <Zap className={className} />
    case 'bell': return <BellRing className={className} />
    case 'megaphone': return <Megaphone className={className} />
    case 'newspaper': return <Newspaper className={className} />
    case 'alert-triangle': return <AlertTriangle className={className} />
    case 'sparkles': return <Sparkles className={className} />
    case 'star': return <Star className={className} />
    case 'award': return <Award className={className} />
    case 'clock': return <Clock className={className} />
    case 'compass': return <Compass className={className} />
    case 'check-circle': return <CheckCircle2 className={className} />
    case 'shield-alert': return <ShieldAlert className={className} />
    case 'activity': return <Activity className={className} />
    case 'volume-2': return <Volume2 className={className} />
    case 'info': return <Info className={className} />
    case 'globe': return <Globe className={className} />
    case 'flame-kindling': return <FlameKindling className={className} />
    default: return <Radio className={className} />
  }
}

function safeTickerHref(raw?: string | null): { href: string; external: boolean } | null {
  const u = (raw || '').trim()
  if (!u) return null
  if (/^https?:\/\//i.test(u)) return { href: u, external: true }
  if (u.startsWith('/') && !u.startsWith('//')) return { href: u, external: false }
  return null
}

function Slide({
  item,
  paused,
  reducedMotion,
  badgeConfig,
  cycle,
  onExpand,
  onEnd,
}: {
  item: TickerItem
  paused: boolean
  reducedMotion: boolean
  badgeConfig: TickerBadgeConfig
  cycle: number
  onExpand: (item: TickerItem) => void
  onEnd: () => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const [dim, setDim] = useState<{ cw: number; tw: number } | null>(null)

  const finishedRef = useRef(false)
  const remainingRef = useRef(5000)
  const startedAtRef = useRef(0)

  useLayoutEffect(() => {
    const measure = () => {
      const cw = boxRef.current?.clientWidth || 340
      const tw = textRef.current?.scrollWidth || textRef.current?.offsetWidth || 220
      setDim({ cw, tw })
    }
    measure()

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined' && boxRef.current) {
      ro = new ResizeObserver(measure)
      ro.observe(boxRef.current)
    }

    let cancelled = false
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) measure()
        })
        .catch(() => {})
    }

    return () => {
      cancelled = true
      ro?.disconnect()
    }
  }, [item.title, item.id, badgeConfig.show_brief, badgeConfig.brief_text])

  const cw = dim?.cw || 340
  const tw = dim?.tw || 220
  const speed = Math.max(20, item.speed || DEFAULT_SPEED)
  const dur = Math.max(4, (cw + tw + 24) / speed)

  useEffect(() => {
    finishedRef.current = false
    remainingRef.current = reducedMotion ? 6000 : (dur + 0.25) * 1000
  }, [item.id, cycle, dur, reducedMotion])

  const handleFinish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    onEnd()
  }, [onEnd])

  useEffect(() => {
    if (paused || finishedRef.current) return

    startedAtRef.current = Date.now()
    const waitMs = Math.max(200, remainingRef.current)
    const timer = setTimeout(() => {
      handleFinish()
    }, waitMs)

    return () => {
      clearTimeout(timer)
      const elapsed = Date.now() - startedAtRef.current
      remainingRef.current = Math.max(200, remainingRef.current - elapsed)
    }
  }, [paused, handleFinish, item.id, cycle, dur, reducedMotion])

  const linkInfo = safeTickerHref(item.url)
  const isUrgent = item.level === 'urgent'
  const textColor = item.text_color || (isUrgent ? '#dc2626' : 'var(--theme-text-title)')
  const dotColor = item.text_color || (isUrgent ? '#fbbf24' : 'var(--theme-brand)')

  const briefBadge =
    badgeConfig.show_brief && badgeConfig.brief_text?.trim() && !linkInfo ? (
      <span
        className={`px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-extrabold shrink-0 shadow-2xs ${tickerAnimClass(
          badgeConfig.brief_animation
        )}`}
        style={{
          color: badgeConfig.brief_color || '#c8102e',
          backgroundColor: badgeConfig.brief_bg_color || '#fee2e2',
        }}
      >
        {badgeConfig.brief_text}
      </span>
    ) : null

  const urgentPill = isUrgent ? (
    <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black shrink-0 bg-amber-400 text-slate-950 shadow-2xs">
      জরুরি
    </span>
  ) : null

  if (reducedMotion) {
    return (
      <div
        ref={boxRef}
        className="flex h-10 sm:h-11 w-full items-center overflow-hidden px-3"
      >
        <div
          ref={textRef}
          className="flex min-w-0 items-center gap-2 text-sm sm:text-base font-extrabold"
          style={{ color: textColor }}
        >
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} aria-hidden="true" />
          {urgentPill}
          {briefBadge}
          {linkInfo ? (
            linkInfo.external ? (
              <a href={linkInfo.href} target="_blank" rel="noopener noreferrer" className="truncate hover:underline">
                {item.title}
              </a>
            ) : (
              <Link href={linkInfo.href} className="truncate hover:underline">
                {item.title}
              </Link>
            )
          ) : (
            <button
              type="button"
              onClick={() => onExpand(item)}
              className="truncate text-left hover:underline cursor-pointer"
            >
              {item.title}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      ref={boxRef}
      className="relative h-10 sm:h-11 w-full overflow-hidden"
      style={{ WebkitMaskImage: MASK, maskImage: MASK }}
    >
      <div
        key={`${item.id}-${cycle}`}
        ref={textRef}
        onAnimationEnd={handleFinish}
        className="tk-marquee-line absolute left-0 top-0 flex h-full items-center whitespace-nowrap text-sm sm:text-base font-extrabold"
        style={
          {
            color: textColor,
            '--tk-from': `${cw}px`,
            '--tk-to': `-${tw + 24}px`,
            '--tk-dur': `${dur}s`,
            animationPlayState: paused ? 'paused' : 'running',
          } as React.CSSProperties
        }
      >
        <span
          className="mr-2 size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />

        {linkInfo ? (
          <div className="flex items-center gap-2">
            {urgentPill}
            {linkInfo.external ? (
              <a
                href={linkInfo.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline transition-colors"
              >
                {item.title}
              </a>
            ) : (
              <Link href={linkInfo.href} className="hover:underline transition-colors">
                {item.title}
              </Link>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onExpand(item)}
            className="flex items-center gap-2 text-left hover:underline cursor-pointer"
            title="পুরো ব্রেকিং সংবাদ পড়তে ক্লিক করুন"
          >
            {urgentPill}
            {briefBadge}
            <span>{item.title}</span>
          </button>
        )}
      </div>
    </div>
  )
}

export function NewsTicker() {
  const [items, setItems] = useState<TickerItem[]>([])
  const [badgeConfig, setBadgeConfig] = useState<TickerBadgeConfig>(DEFAULT_TICKER_BADGE_CONFIG)
  const [loaded, setLoaded] = useState(false)
  const [index, setIndex] = useState(0)
  const [cycle, setCycle] = useState(0)
  const [hoverPaused, setHoverPaused] = useState(false)
  const [manualPaused, setManualPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [expandedItem, setExpandedItem] = useState<TickerItem | null>(null)

  const audio = useRef<AudioContext | null>(null)
  const lastSoundIdRef = useRef<string>('')

  const nowMs = Date.now()
  const list = items.filter((t) => t.is_active !== false && !isTickerExpired(t, nowMs))
  const total = list.length
  const idx = total ? index % total : 0
  const cur = total ? list[idx] : null
  const isPaused = hoverPaused || manualPaused || Boolean(expandedItem)

  const ping = useCallback(() => {
    const ctx = audio.current
    if (!ctx) return
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume()
      }
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      const t = ctx.currentTime
      o.type = 'sine'
      o.frequency.setValueAtTime(880, t)
      o.frequency.exponentialRampToValueAtTime(660, t + 0.35)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.45)
    } catch {}
  }, [])

  const loadData = useCallback(async () => {
    try {
      const [rows, cfg] = await Promise.all([
        getLiveTicker(),
        getTickerBadgeConfig(),
      ])
      if (cfg) setBadgeConfig(cfg)
      if (rows) setItems(rows)
      setLoaded(true)
    } catch {}
  }, [])

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (mq) {
      setReducedMotion(mq.matches)
      const onChange = () => setReducedMotion(mq.matches)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
  }, [])

  useEffect(() => {
    loadData()
    const id = setInterval(loadData, POLL)
    return () => {
      clearInterval(id)
      try {
        void audio.current?.close()
      } catch {}
    }
  }, [loadData])

  useEffect(() => {
    if (!soundOn || !cur) {
      lastSoundIdRef.current = ''
      return
    }
    const sig = `${cur.id}-${cycle}`
    if (cur.sound_alert && lastSoundIdRef.current !== sig) {
      lastSoundIdRef.current = sig
      ping()
    }
  }, [soundOn, cur, cycle, ping])

  const nextSlide = useCallback(() => {
    if (total <= 0) return
    setIndex((prev) => (prev + 1) % total)
    setCycle((c) => c + 1)
  }, [total])

  const prevSlide = useCallback(() => {
    if (total <= 0) return
    setIndex((prev) => (prev - 1 + total) % total)
    setCycle((c) => c + 1)
  }, [total])

  function toggleSound() {
    if (!soundOn) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (!audio.current) audio.current = new AC()
        void audio.current.resume()
      } catch {}
      setSoundOn(true)
      ping()
    } else {
      setSoundOn(false)
    }
  }

  if (!loaded || badgeConfig.ticker_enabled === false || total === 0 || !cur) return null

  const badgeBgStyle = badgeConfig.bg_color2?.trim()
    ? `linear-gradient(135deg, ${badgeConfig.bg_color || '#c8102e'}, ${badgeConfig.bg_color2.trim()})`
    : badgeConfig.bg_color || '#c8102e'

  const trackBgStyle =
    cur.bg_color?.trim() || (cur.level === 'urgent' ? 'rgba(220, 38, 38, 0.10)' : undefined)

  return (
    <div className="relative z-20 mx-auto max-w-7xl px-2 sm:px-4 py-1.5" role="region" aria-label="সর্বশেষ সংবাদ">
      <div className="overflow-hidden rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] backdrop-blur-2xl shadow-sm">
        {/* ১. উপরের ছোট ও স্লিম বার: বামে ছোট বেজ + ডানে ছোট কন্ট্রোল বাটন */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-2.5 py-1">
          <div
            className={`flex shrink-0 items-center gap-1 px-2.5 py-0.5 text-[11px] font-black select-none rounded-full border border-[var(--theme-card-border)] shadow-2xs overflow-hidden relative ${tickerBgAnimClass(
              badgeConfig.bg_animation
            )}`}
            style={{
              background: badgeBgStyle,
              color: badgeConfig.text_color || '#ffffff',
            }}
          >
            <span className={`inline-flex shrink-0 ${tickerAnimClass(badgeConfig.icon_animation)}`}>
              {renderTickerBadgeIcon(badgeConfig.icon, 'size-3 shrink-0')}
            </span>
            <span className={`leading-tight ${tickerAnimClass(badgeConfig.text_animation)}`}>
              {badgeConfig.badge_text || 'সর্বশেষ'}
            </span>
            {badgeConfig.show_subtext && badgeConfig.badge_subtext?.trim() && (
              <span className="text-[9px] font-bold opacity-85 ml-0.5">
                · {badgeConfig.badge_subtext}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[11px] select-none shrink-0 font-bold text-[var(--theme-text-title)]">
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  className="flex size-6 items-center justify-center rounded-full bg-[var(--theme-card-bg)] hover:bg-[var(--theme-brand)] hover:text-[var(--theme-brand-contrast,var(--theme-bg-solid))] border border-[var(--theme-card-border)] text-[var(--theme-text-title)] cursor-pointer active:scale-95 transition"
                  title="আগের ব্রেকিং"
                  aria-label="Previous"
                >
                  <ChevronLeft className="size-3.5" />
                </button>

                <span className="tabular-nums text-[11px] px-1 font-black text-[var(--theme-brand)]">
                  {bn(idx + 1)}/{bn(total)}
                </span>

                <button
                  type="button"
                  onClick={nextSlide}
                  className="flex size-6 items-center justify-center rounded-full bg-[var(--theme-card-bg)] hover:bg-[var(--theme-brand)] hover:text-[var(--theme-brand-contrast,var(--theme-bg-solid))] border border-[var(--theme-card-border)] text-[var(--theme-text-title)] cursor-pointer active:scale-95 transition"
                  title="পরের ব্রেকিং"
                  aria-label="Next"
                >
                  <ChevronRight className="size-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setManualPaused((p) => !p)}
              aria-pressed={manualPaused}
              aria-label={manualPaused ? 'চালান' : 'থামান'}
              title={manualPaused ? 'স্ক্রল চালু করুন' : 'পড়ার জন্য থামান'}
              className="flex size-6 items-center justify-center rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer transition active:scale-95"
            >
              {manualPaused ? (
                <Play className="size-3 text-[var(--theme-brand)]" />
              ) : (
                <Pause className="size-3" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'অ্যালার্ট শব্দ বন্ধ' : 'অ্যালার্ট শব্দ চালু'}
              title={soundOn ? 'অ্যালার্ট শব্দ বন্ধ করুন' : 'জরুরি শব্দ চালু করুন'}
              className="flex size-6 items-center justify-center rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)] cursor-pointer transition active:scale-95"
            >
              {soundOn ? (
                <Volume2 className="size-3 text-[var(--theme-brand)]" />
              ) : (
                <VolumeX className="size-3 opacity-60" />
              )}
            </button>
          </div>
        </div>

        {/* ২. নিচে ১০০% ফুল-উইডথ স্ক্রলিং লাইন (পুরো স্ক্রিন জুড়ে ডান থেকে বাম) */}
        <div
          className="w-full overflow-hidden transition-colors"
          style={trackBgStyle ? { backgroundColor: trackBgStyle } : undefined}
          onMouseEnter={() => setHoverPaused(true)}
          onMouseLeave={() => setHoverPaused(false)}
          onTouchStart={() => setHoverPaused(true)}
          onTouchEnd={() => setHoverPaused(false)}
        >
          <Slide
            key={`${cur.id}-${cycle}`}
            item={cur}
            paused={isPaused}
            reducedMotion={reducedMotion}
            badgeConfig={badgeConfig}
            cycle={cycle}
            onExpand={(it) => setExpandedItem((prev) => (prev?.id === it.id ? null : it))}
            onEnd={nextSlide}
          />
        </div>
      </div>

      {/* লিংকবিহীন দীর্ঘ ব্রেকিং ট্যাপ করলে পুরো লেখা দেখার কার্ড */}
      {expandedItem && (
        <div className="mt-2 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3.5 shadow-xl text-[var(--theme-text-body)] animate-in fade-in">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span
                  className="px-2.5 py-0.5 rounded-full border border-[var(--theme-card-border)]"
                  style={{
                    background: badgeBgStyle,
                    color: badgeConfig.text_color || '#ffffff',
                  }}
                >
                  {badgeConfig.badge_text || 'সর্বশেষ'}
                </span>
                {expandedItem.level === 'urgent' && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black">
                    🚨 রেড অ্যালার্ট
                  </span>
                )}
                <span className="text-[var(--theme-text-muted)]">
                  {new Date(expandedItem.created_at).toLocaleString('bn-BD', {
                    timeZone: 'Asia/Dhaka',
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </span>
              </div>
              <p className="text-sm sm:text-base font-bold text-[var(--theme-text-title)] leading-relaxed break-words pt-1">
                {expandedItem.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setExpandedItem(null)}
              aria-label="বন্ধ করুন"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] hover:bg-[var(--theme-brand)] hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
