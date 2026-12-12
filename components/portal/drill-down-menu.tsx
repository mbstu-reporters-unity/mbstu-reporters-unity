'use client'

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Home,
  LayoutGrid,
  Palette,
  X,
  type LucideIcon,
} from 'lucide-react'
import { THEMES, type ThemeId } from './theme-switcher'
import { LangSwitcher } from './lang-switcher'
import { FontSizeSwitcher } from './font-size-switcher'
import { useLang } from '@/lib/i18n'

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

export interface MenuItem {
  id: string
  label: string
  sublabel?: string
  icon: LucideIcon
  iconClass?: string
  emoji?: string | null
  imageUrl?: string | null
  href?: string
  external?: boolean
  badge?: string
  verified?: boolean
  onSelect?: () => void
  children?: MenuItem[]
}

interface DrillDownMenuProps {
  open: boolean
  onClose: () => void
  items: MenuItem[]
  rootTitle?: string
  userBanner?: {
    name: string
    subtitle?: string
    avatarUrl?: string | null
    href?: string
  } | null
}

const SWIPE_THRESHOLD_PX = 60
const TRANSITION_MS = 280
const THEME_KEY = 'mbstu_theme'
const MENU_RESTORE_KEY = 'mbstu_menu_restore_v1'
const MENU_RESTORE_MAX_AGE_MS = 15 * 60 * 1000

type MenuWindowFlag = Window & {
  __mbstuIgnoreMenuPop?: boolean
}

type SavedMenuSnapshot = {
  fromRoute: string
  toRoute: string
  trail: string[]
  activeDepth: number
  scrolls: Record<number, number>
  ts: number
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function normalizeHref(href: string): string {
  const noHash = href.split('#')[0] || '/'
  const qIdx = noHash.indexOf('?')
  if (qIdx >= 0) {
    return `${safeDecode(noHash.slice(0, qIdx) || '/')}${noHash.slice(qIdx)}`
  }
  return safeDecode(noHash)
}

function getCurrentRouteKey(): string {
  if (typeof window === 'undefined') return '/'
  return `${safeDecode(window.location.pathname || '/')}${window.location.search || ''}`
}

function saveMenuSnapshot(snapshot: SavedMenuSnapshot) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(MENU_RESTORE_KEY, JSON.stringify(snapshot))
  } catch {}
}

function readMenuSnapshot(): SavedMenuSnapshot | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(MENU_RESTORE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SavedMenuSnapshot
    if (!parsed || typeof parsed.ts !== 'number') return null
    if (Date.now() - parsed.ts > MENU_RESTORE_MAX_AGE_MS) {
      sessionStorage.removeItem(MENU_RESTORE_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function clearMenuSnapshot() {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.removeItem(MENU_RESTORE_KEY)
  } catch {}
}

function isOnMenuHistoryState(): boolean {
  if (typeof window === 'undefined') return false
  const s = window.history.state as { mbstuMenuOpen?: boolean } | null
  return Boolean(s?.mbstuMenuOpen)
}

function pushMenuHistoryState(depth: number) {
  if (typeof window === 'undefined') return
  try {
    const prev =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {}
    window.history.pushState(
      { ...prev, mbstuMenuOpen: true, mbstuMenuDepth: depth },
      ''
    )
  } catch {}
}

let moduleMenuRoute = ''
let pendingMenuRestore = false
let pendingMenuRestoreAt = 0
let menuPopTrackerAttached = false

function ensureMenuPopTracker() {
  if (typeof window === 'undefined' || menuPopTrackerAttached) return
  menuPopTrackerAttached = true
  moduleMenuRoute = getCurrentRouteKey()

  window.addEventListener(
    'popstate',
    () => {
      const nextRoute = getCurrentRouteKey()
      const snap = readMenuSnapshot()
      if (
        snap &&
        nextRoute === snap.fromRoute &&
        moduleMenuRoute &&
        moduleMenuRoute !== nextRoute &&
        (moduleMenuRoute === snap.toRoute ||
          moduleMenuRoute.split('?')[0] === snap.toRoute.split('?')[0])
      ) {
        pendingMenuRestore = true
        pendingMenuRestoreAt = Date.now()
      }
    },
    true
  )
}

if (typeof window !== 'undefined') {
  ensureMenuPopTracker()
}

export function DrillDownMenu({
  open,
  onClose,
  items,
  rootTitle = 'প্রধান মেনু',
  userBanner = null,
}: DrillDownMenuProps) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const { pick } = useLang()
  const prevPathRef = useRef(pathname)

  const [restoredOpen, setRestoredOpen] = useState(false)
  const effectiveOpen = open || restoredOpen

  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [activeTheme, setActiveTheme] = useState<ThemeId>('daylight-light')

  const [trail, setTrail] = useState<string[]>([])
  const [activeDepth, setActiveDepth] = useState(0)
  const [dragX, setDragX] = useState(0)

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const breadcrumbScrollRef = useRef<HTMLDivElement>(null)
  const panelScrollRefs = useRef<Record<number, HTMLDivElement | null>>({})
  const savedPanelScrollsRef = useRef<Record<number, number>>({})
  const pendingRestoreScrollsRef = useRef<Record<number, number>>({})

  const openRef = useRef(effectiveOpen)
  openRef.current = effectiveOpen

  const activeDepthRef = useRef(activeDepth)
  activeDepthRef.current = activeDepth

  const trailRef = useRef(trail)
  trailRef.current = trail

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const ignoreSelfPopRef = useRef(false)
  const unwindingToDepthRef = useRef<number | null>(null)
  const unwindHopsRef = useRef(0)
  const unwindCallbackRef = useRef<(() => void) | null>(null)
  const navigatingOutRef = useRef(false)

  useEffect(() => {
    ensureMenuPopTracker()
    moduleMenuRoute = getCurrentRouteKey()
  }, [pathname])

  useEffect(() => {
    if (!effectiveOpen) return
    const cur = document.documentElement.getAttribute('data-theme') as ThemeId | null
    if (cur && THEMES.some((t) => t.id === cur)) {
      setActiveTheme(cur)
    }
  }, [effectiveOpen])

  const selectTheme = (id: ThemeId) => {
    setActiveTheme(id)
    document.documentElement.setAttribute('data-theme', id)
    const found = THEMES.find((t) => t.id === id)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta && found) meta.setAttribute('content', found.bg)
    try {
      localStorage.setItem(THEME_KEY, id)
    } catch {}
  }

  const panels = useMemo(() => {
    const out: Array<{ depth: number; id: string; title: string; items: MenuItem[] }> = [
      { depth: 0, id: 'root', title: rootTitle, items },
    ]
    let currentList = items
    for (let i = 0; i < trail.length; i++) {
      const found = currentList.find((m) => m.id === trail[i])
      if (!found || !found.children || found.children.length === 0) break
      out.push({
        depth: i + 1,
        id: found.id,
        title: found.label,
        items: found.children,
      })
      currentList = found.children
    }
    return out
  }, [items, trail, rootTitle])

  const safeActiveDepth = Math.min(activeDepth, panels.length - 1)
  const activePanel = panels[safeActiveDepth] || panels[0]
  const breadcrumbs = panels.slice(0, safeActiveDepth + 1)

  const capturePanelScrolls = useCallback(() => {
    const out: Record<number, number> = { ...savedPanelScrollsRef.current }
    Object.entries(panelScrollRefs.current).forEach(([k, el]) => {
      if (el) {
        out[Number(k)] = Math.round(el.scrollTop)
      }
    })
    savedPanelScrollsRef.current = out
    return out
  }, [])

  const applyPendingScrollForDepth = useCallback((depth: number) => {
    const targetScroll = pendingRestoreScrollsRef.current[depth]
    if (typeof targetScroll !== 'number' || targetScroll <= 0) return
    const el = panelScrollRefs.current[depth]
    if (!el) return
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
    if (maxScroll <= 0) return
    el.scrollTop = Math.min(targetScroll, maxScroll)
    savedPanelScrollsRef.current[depth] = el.scrollTop
    if (maxScroll >= targetScroll - 4) {
      delete pendingRestoreScrollsRef.current[depth]
    }
  }, [])

  useEffect(() => {
    if (!mounted) return
    let raf1 = 0
    let raf2 = 0
    raf1 = requestAnimationFrame(() => {
      Object.keys(pendingRestoreScrollsRef.current).forEach((k) => {
        applyPendingScrollForDepth(Number(k))
      })
      raf2 = requestAnimationFrame(() => {
        Object.keys(pendingRestoreScrollsRef.current).forEach((k) => {
          applyPendingScrollForDepth(Number(k))
        })
      })
    })
    return () => {
      if (raf1) cancelAnimationFrame(raf1)
      if (raf2) cancelAnimationFrame(raf2)
    }
  }, [mounted, safeActiveDepth, panels.length, items, applyPendingScrollForDepth])

  // শুধু mbstuMenuOpen থাকা অবস্থায় ১ স্টেপ করে নিরাপদে হিস্ট্রি পরিষ্কার করা (যাতে কখনো Google-এ বের না হয়)
  const startSafeMenuUnwind = useCallback((targetDepth: number, afterDone?: () => void) => {
    if (typeof window === 'undefined') {
      afterDone?.()
      return
    }

    const state = window.history.state as {
      mbstuMenuOpen?: boolean
      mbstuMenuDepth?: number
    } | null

    const currentStateDepth =
      typeof state?.mbstuMenuDepth === 'number' ? state.mbstuMenuDepth : -1

    if (!state?.mbstuMenuOpen || currentStateDepth <= targetDepth || window.history.length <= 1) {
      unwindingToDepthRef.current = null
      unwindHopsRef.current = 0
      unwindCallbackRef.current = null
      afterDone?.()
      return
    }

    unwindingToDepthRef.current = targetDepth
    unwindHopsRef.current = 1
    unwindCallbackRef.current = afterDone || null
    const w = window as MenuWindowFlag
    w.__mbstuIgnoreMenuPop = true
    ignoreSelfPopRef.current = true
    try {
      window.history.back()
    } catch {
      w.__mbstuIgnoreMenuPop = false
      ignoreSelfPopRef.current = false
      unwindingToDepthRef.current = null
      unwindCallbackRef.current = null
      afterDone?.()
    }
  }, [])

  const goToDepth = useCallback(
    (targetDepth: number) => {
      if (targetDepth < 0 || targetDepth >= activeDepthRef.current) return
      const saved = savedPanelScrollsRef.current[targetDepth] ?? 0
      if (saved > 0) {
        pendingRestoreScrollsRef.current[targetDepth] = saved
      }
      setActiveDepth(targetDepth)
      setTrail((prev) => prev.slice(0, targetDepth))
      startSafeMenuUnwind(targetDepth)
    },
    [startSafeMenuUnwind]
  )

  const handleClose = useCallback(() => {
    clearMenuSnapshot()
    pendingRestoreScrollsRef.current = {}
    savedPanelScrollsRef.current = {}
    setRestoredOpen(false)
    onCloseRef.current()
    startSafeMenuUnwind(-1)
  }, [startSafeMenuUnwind])

  const tryRestoreMenuFromBack = useCallback(() => {
    if (typeof window === 'undefined') return
    const state = window.history.state as { mbstuMenuOpen?: boolean } | null
    const hasPendingFlag =
      pendingMenuRestore && Date.now() - pendingMenuRestoreAt < 5000

    if (!hasPendingFlag && !state?.mbstuMenuOpen) return

    const snap = readMenuSnapshot()
    if (!snap) return
    if (snap.fromRoute !== getCurrentRouteKey()) return

    pendingMenuRestore = false
    pendingMenuRestoreAt = 0

    const depth = typeof snap.activeDepth === 'number' ? snap.activeDepth : 0
    pendingRestoreScrollsRef.current = { ...(snap.scrolls || {}) }
    savedPanelScrollsRef.current = { ...(snap.scrolls || {}) }
    setTrail(Array.isArray(snap.trail) ? snap.trail : [])
    setActiveDepth(depth)
    setMounted(true)
    setVisible(true)
    setRestoredOpen(true)
  }, [])

  // পেজ পেইন্ট হওয়ার আগেই মেনু রিস্টোর করা (যাতে হোমপেজ ফ্ল্যাশ না করে)
  useIsomorphicLayoutEffect(() => {
    tryRestoreMenuFromBack()
  }, [tryRestoreMenuFromBack])

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === 'undefined') return

      if (ignoreSelfPopRef.current) {
        ignoreSelfPopRef.current = false
        const targetDepth = unwindingToDepthRef.current
        if (targetDepth !== null) {
          const state = window.history.state as {
            mbstuMenuOpen?: boolean
            mbstuMenuDepth?: number
          } | null
          const curDepth =
            typeof state?.mbstuMenuDepth === 'number' ? state.mbstuMenuDepth : -1

          if (
            state?.mbstuMenuOpen &&
            curDepth > targetDepth &&
            unwindHopsRef.current < 4 &&
            window.history.length > 1
          ) {
            unwindHopsRef.current += 1
            const w = window as MenuWindowFlag
            w.__mbstuIgnoreMenuPop = true
            ignoreSelfPopRef.current = true
            try {
              window.history.back()
              return
            } catch {
              w.__mbstuIgnoreMenuPop = false
              ignoreSelfPopRef.current = false
            }
          }

          const cb = unwindCallbackRef.current
          unwindingToDepthRef.current = null
          unwindHopsRef.current = 0
          unwindCallbackRef.current = null
          cb?.()
        }
        return
      }

      if (openRef.current) {
        if (activeDepthRef.current > 0) {
          const targetDepth = Math.max(0, activeDepthRef.current - 1)
          const saved = savedPanelScrollsRef.current[targetDepth] ?? 0
          if (saved > 0) {
            pendingRestoreScrollsRef.current[targetDepth] = saved
          }
          setActiveDepth(targetDepth)
          setTrail((t) => t.slice(0, -1))
        } else {
          clearMenuSnapshot()
          pendingRestoreScrollsRef.current = {}
          savedPanelScrollsRef.current = {}
          setRestoredOpen(false)
          onCloseRef.current()
        }
      } else {
        tryRestoreMenuFromBack()
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [tryRestoreMenuFromBack])

  useEffect(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)

    if (effectiveOpen) {
      navigatingOutRef.current = false
      setMounted(true)
      if (!isOnMenuHistoryState()) {
        pushMenuHistoryState(activeDepthRef.current)
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      })
    } else {
      setVisible(false)
      setDragX(0)
      if (isOnMenuHistoryState() && !navigatingOutRef.current) {
        startSafeMenuUnwind(-1)
      }
      closeTimerRef.current = setTimeout(() => {
        setMounted(false)
        if (!navigatingOutRef.current) {
          setTrail([])
          setActiveDepth(0)
          savedPanelScrollsRef.current = {}
          pendingRestoreScrollsRef.current = {}
        }
      }, TRANSITION_MS)
    }

    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [effectiveOpen, startSafeMenuUnwind])

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname
      if (!navigatingOutRef.current && openRef.current) {
        setRestoredOpen(false)
        onCloseRef.current()
      }
      navigatingOutRef.current = false
    }
  }, [pathname])

  useEffect(() => {
    if (!mounted) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeDepthRef.current > 0) {
          goToDepth(activeDepthRef.current - 1)
        } else {
          handleClose()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [mounted, goToDepth, handleClose])

  useEffect(() => {
    const el = breadcrumbScrollRef.current
    if (el) {
      el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' })
    }
  }, [safeActiveDepth])

  function drillDown(itemId: string, fromDepth: number) {
    capturePanelScrolls()
    const nextDepth = fromDepth + 1
    pushMenuHistoryState(nextDepth)
    const nextTrail = [...trail.slice(0, fromDepth), itemId]
    setTrail(nextTrail)
    setActiveDepth(nextDepth)
  }

  const touchRef = useRef<{
    startX: number
    startY: number
    startTime: number
    lastDx: number
    lock: 'none' | 'horizontal' | 'vertical'
  } | null>(null)

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1) return
    if ((e.target as HTMLElement).closest('[data-no-swipe="true"]')) return

    touchRef.current = {
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startTime: Date.now(),
      lastDx: 0,
      lock: 'none',
    }
  }

  function handleTouchMove(e: React.TouchEvent) {
    const t = touchRef.current
    if (!t || e.touches.length !== 1) return

    const dx = e.touches[0].clientX - t.startX
    const dy = e.touches[0].clientY - t.startY

    if (t.lock === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        t.lock = 'vertical'
        return
      }
      if (dx > 10 && dx > Math.abs(dy) * 1.1) {
        t.lock = 'horizontal'
      }
    }

    if (t.lock === 'horizontal') {
      const clamped = Math.max(0, dx)
      t.lastDx = clamped
      setDragX(clamped)
    }
  }

  function handleTouchEnd() {
    const t = touchRef.current
    touchRef.current = null
    if (!t || t.lock !== 'horizontal') {
      if (dragX !== 0) setDragX(0)
      return
    }

    const finalDx = t.lastDx
    const elapsed = Math.max(1, Date.now() - t.startTime)
    const velocity = finalDx / elapsed
    const shouldTriggerBack =
      finalDx > SWIPE_THRESHOLD_PX || (finalDx > 28 && velocity > 0.35)

    setDragX(0)
    if (shouldTriggerBack) {
      if (safeActiveDepth > 0) {
        goToDepth(safeActiveDepth - 1)
      } else {
        handleClose()
      }
    }
  }

  function isHrefActive(href?: string) {
    if (!href || href.startsWith('http') || href.includes('#')) return false
    const cleanPath = safeDecode(pathname)
    const cleanHref = safeDecode(href)
    if (cleanHref === '/') return cleanPath === '/'
    return cleanPath === cleanHref || cleanPath.startsWith(cleanHref + '/')
  }

  function handleInternalLinkClick(e: React.MouseEvent<HTMLAnchorElement>, targetHref: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }
    e.preventDefault()

    const currentKey = getCurrentRouteKey()
    const targetKey = normalizeHref(targetHref)

    if (targetKey === currentKey) {
      handleClose()
      return
    }

    const scrolls = capturePanelScrolls()
    saveMenuSnapshot({
      fromRoute: currentKey,
      toRoute: targetKey,
      trail: trailRef.current,
      activeDepth: safeActiveDepth,
      scrolls,
      ts: Date.now(),
    })

    navigatingOutRef.current = true
    setRestoredOpen(false)
    onCloseRef.current()
    router.push(targetHref)
  }

  function handleExternalLinkClick() {
    const scrolls = capturePanelScrolls()
    saveMenuSnapshot({
      fromRoute: getCurrentRouteKey(),
      toRoute: getCurrentRouteKey(),
      trail: trailRef.current,
      activeDepth: safeActiveDepth,
      scrolls,
      ts: Date.now(),
    })
  }

  if (!mounted) return null

  const isRootDragging = safeActiveDepth === 0 && dragX > 0

  return (
    <div
      className="fixed inset-0 z-[120] select-none overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="সাইড নেভিগেশন মেনু"
    >
      <div
        onClick={handleClose}
        className={`fixed inset-0 bg-slate-950/60 backdrop-blur-md transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={
          isRootDragging
            ? { transform: `translateX(${dragX}px)`, transition: 'none' }
            : undefined
        }
        className={`fixed top-0 right-0 z-10 flex h-[100dvh] w-[88vw] max-w-sm flex-col border-l border-[var(--theme-card-border)] bg-[var(--theme-drawer-bg)] text-[var(--theme-text-body)] shadow-[-20px_0_50px_rgba(0,0,0,0.35)] backdrop-blur-2xl touch-pan-y overscroll-contain ${
          isRootDragging
            ? ''
            : 'transition-transform duration-300 ease-out ' +
              (visible ? 'translate-x-0' : 'translate-x-full')
        }`}
      >
        {/* হেডার */}
        <div className="shrink-0 border-b border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {safeActiveDepth > 0 ? (
                <button
                  type="button"
                  onClick={() => goToDepth(safeActiveDepth - 1)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--theme-card-border)] bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] hover:bg-[var(--theme-brand)] hover:text-[var(--theme-brand-contrast,white)] active:scale-95 transition cursor-pointer"
                  aria-label="এক ধাপ পেছনে"
                >
                  <ArrowLeft className="size-4.5" />
                </button>
              ) : (
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] shadow-sm">
                  <LayoutGrid className="size-4.5" />
                </div>
              )}

              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-[var(--theme-text-title)] leading-tight">
                  {activePanel.title}
                </h2>
                <p className="text-[10px] text-[var(--theme-text-body)] opacity-75 truncate mt-0.5">
                  {safeActiveDepth > 0
                    ? pick('ডানে সোয়াইপ বা ← চেপে পেছনে যান', 'Swipe right or tap ← to go back')
                    : pick('সকল মেনু, থিম ও সেটিংস', 'All menus, themes & settings')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="flex size-8.5 shrink-0 items-center justify-center rounded-full border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-title)] hover:bg-[var(--theme-brand-soft)] hover:text-[var(--theme-brand)] active:scale-95 transition cursor-pointer"
              aria-label="মেনু বন্ধ করুন"
            >
              <X className="size-4.5" />
            </button>
          </div>

          {safeActiveDepth > 0 && (
            <div
              ref={breadcrumbScrollRef}
              data-no-swipe="true"
              className="mt-2.5 flex items-center gap-1 overflow-x-auto pb-0.5 text-[11px] scrollbar-none"
              aria-label="Breadcrumb"
            >
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1
                return (
                  <React.Fragment key={crumb.id + idx}>
                    {idx > 0 && (
                      <ChevronRight className="size-3 shrink-0 opacity-40" />
                    )}
                    {isLast ? (
                      <span className="shrink-0 rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-brand)]/40 px-2.5 py-0.5 font-bold text-[var(--theme-brand)]">
                        {crumb.title}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToDepth(crumb.depth)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] hover:border-[var(--theme-brand)] px-2 py-0.5 text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] transition cursor-pointer"
                      >
                        {idx === 0 && <Home className="size-3 text-[var(--theme-brand)]" />}
                        <span>{crumb.title}</span>
                      </button>
                    )}
                  </React.Fragment>
                )
              })}
            </div>
          )}
        </div>

        {/* মেনু আইটেম তালিকা */}
        <div className="relative flex-1 overflow-hidden touch-pan-y overscroll-contain">
          {panels.map((panel) => {
            const isActive = panel.depth === safeActiveDepth
            const isPast = panel.depth < safeActiveDepth
            const isImmediateParent = panel.depth === safeActiveDepth - 1

            let inlineStyle: React.CSSProperties | undefined
            if (safeActiveDepth > 0 && dragX > 0) {
              if (isActive) {
                inlineStyle = {
                  transform: `translateX(${dragX}px)`,
                  transition: 'none',
                }
              } else if (isImmediateParent) {
                const progress = Math.min(1, dragX / 300)
                const offsetPct = -35 + progress * 35
                inlineStyle = {
                  transform: `translateX(${offsetPct}%)`,
                  transition: 'none',
                }
              }
            }

            const transformClass = isActive
              ? 'translate-x-0 pointer-events-auto'
              : isPast
                ? '-translate-x-full pointer-events-none'
                : 'translate-x-full pointer-events-none'

            return (
              <div
                key={`${panel.depth}-${panel.id}`}
                ref={(el) => {
                  panelScrollRefs.current[panel.depth] = el
                  if (el) applyPendingScrollForDepth(panel.depth)
                }}
                onScroll={(e) => {
                  savedPanelScrollsRef.current[panel.depth] = e.currentTarget.scrollTop
                }}
                style={inlineStyle}
                aria-hidden={!isActive}
                className={`absolute inset-0 overflow-y-auto px-2.5 py-2.5 scrollbar-none touch-pan-y overscroll-y-contain ${
                  dragX > 0 && (isActive || isImmediateParent)
                    ? ''
                    : 'transition-transform duration-300 ease-out '
                } ${transformClass}`}
              >
                {panel.depth === 0 && (
                  <div className="mb-2.5 space-y-2">
                    {/* সেটিংস ও থিম কন্ট্রোল */}
                    <div
                      data-no-swipe="true"
                      className="rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] px-3 py-2.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--theme-text-title)]">
                          <Palette className="size-3.5 text-[var(--theme-brand)]" />
                          <span>{pick('থিম', 'Theme')}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <LangSwitcher />
                          <FontSizeSwitcher />
                        </div>
                      </div>

                      <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                        {THEMES.map((t) => {
                          const selected = activeTheme === t.id
                          const shortLabel =
                            t.id === 'daylight-light'
                              ? pick('দিবালোক', 'Daylight')
                              : t.id === 'pure-frost'
                                ? pick('শুভ্র', 'Frost')
                                : t.id === 'ocean-glass'
                                  ? pick('নীল', 'Ocean')
                                  : t.id === 'sunset-peach'
                                    ? pick('গোধূলি', 'Sunset')
                                    : pick('রাত', 'Dark')

                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => selectTheme(t.id)}
                              aria-pressed={selected}
                              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                                selected
                                  ? 'border-[var(--theme-brand)] bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] shadow-2xs'
                                  : 'border-[var(--theme-card-border)] bg-[var(--theme-surface-2)] text-[var(--theme-text-title)] hover:border-[var(--theme-brand)]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="size-3 rounded-full border border-black/15 shrink-0"
                                style={{ background: `linear-gradient(135deg, ${t.bg} 45%, ${t.dot} 100%)` }}
                              />
                              <span>{shortLabel}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* ইউজার প্রোফাইল ব্যানার */}
                    {userBanner && (
                      <Link
                        href={userBanner.href || '/admin'}
                        onClick={(e) => handleInternalLinkClick(e, userBanner.href || '/admin')}
                        className="flex items-center gap-2.5 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-2 hover:border-[var(--theme-brand)] transition shadow-2xs"
                      >
                        {userBanner.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={userBanner.avatarUrl}
                            alt=""
                            className="size-9 rounded-full object-cover object-top ring-2 ring-[var(--theme-brand)] shrink-0"
                          />
                        ) : (
                          <div className="size-9 rounded-full bg-[var(--theme-brand)] text-[var(--theme-brand-contrast,white)] font-bold text-sm flex items-center justify-center shrink-0">
                            {userBanner.name.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[var(--theme-text-title)] truncate">{userBanner.name}</p>
                          {userBanner.subtitle && (
                            <p className="text-[10px] text-[var(--theme-brand)] font-semibold truncate">{userBanner.subtitle}</p>
                          )}
                        </div>
                        <ChevronRight className="size-4 opacity-50 shrink-0" />
                      </Link>
                    )}
                  </div>
                )}

                <ul className="space-y-1">
                  {panel.items.map((item) => {
                    const Icon = item.icon
                    const hasChildren = Boolean(item.children && item.children.length > 0)
                    const targetHref = item.href
                    const active = !hasChildren && isHrefActive(item.href)

                    const isTranslucent = !item.iconClass || item.iconClass.includes('bg-white/10')
                    const resolvedIconCls = isTranslucent
                      ? 'bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)]'
                      : item.iconClass

                    const rowClass = `group flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-[0.98] cursor-pointer ${
                      active
                        ? 'border-[var(--theme-brand)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] shadow-2xs'
                        : 'border-transparent hover:border-[var(--theme-card-border)] hover:bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)]'
                    }`

                    const content = (
                      <>
                        <span
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl shadow-2xs overflow-hidden ${resolvedIconCls}`}
                        >
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="size-full rounded-xl object-cover bg-white"
                            />
                          ) : item.emoji ? (
                            <span className="text-lg leading-none" aria-hidden="true">
                              {item.emoji}
                            </span>
                          ) : (
                            <Icon className="size-4.5" aria-hidden="true" />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] font-semibold leading-snug text-[var(--theme-text-title)]">
                              {item.label}
                            </span>
                            {item.verified && (
                              <CheckCircle2 className="size-3.5 fill-blue-500 text-white shrink-0" />
                            )}
                          </span>
                          {item.sublabel && (
                            <span className="block truncate text-[10px] text-[var(--theme-text-body)] opacity-75">
                              {item.sublabel}
                            </span>
                          )}
                        </span>

                        {item.badge && (
                          <span className="shrink-0 rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-brand)]">
                            {item.badge}
                          </span>
                        )}

                        {hasChildren ? (
                          <ChevronRight className="size-4 shrink-0 text-[var(--theme-text-body)] opacity-50 group-hover:text-[var(--theme-brand)] group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                        ) : item.external ? (
                          <ExternalLink className="size-3.5 shrink-0 text-[var(--theme-text-body)] opacity-50 group-hover:text-[var(--theme-brand)]" />
                        ) : active ? (
                          <span className="size-2 shrink-0 rounded-full bg-[var(--theme-brand)]" />
                        ) : null}
                      </>
                    )

                    if (hasChildren) {
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => drillDown(item.id, panel.depth)}
                            className={rowClass}
                          >
                            {content}
                          </button>
                        </li>
                      )
                    }

                    if (item.onSelect) {
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              clearMenuSnapshot()
                              setRestoredOpen(false)
                              onCloseRef.current()
                              startSafeMenuUnwind(-1, () => {
                                item.onSelect?.()
                              })
                            }}
                            className={rowClass}
                          >
                            {content}
                          </button>
                        </li>
                      )
                    }

                    if (item.href && item.external) {
                      return (
                        <li key={item.id}>
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={handleExternalLinkClick}
                            className={rowClass}
                          >
                            {content}
                          </a>
                        </li>
                      )
                    }

                    if (targetHref) {
                      return (
                        <li key={item.id}>
                          <Link
                            href={targetHref}
                            onClick={(e) => handleInternalLinkClick(e, targetHref)}
                            className={rowClass}
                          >
                            {content}
                          </Link>
                        </li>
                      )
                    }

                    return (
                      <li key={item.id}>
                        <div
                          aria-disabled="true"
                          className={`${rowClass} cursor-not-allowed opacity-60`}
                        >
                          {content}
                          <span className="shrink-0 text-[10px] font-semibold text-amber-600">
                            গন্তব্য নির্ধারিত নয়
                          </span>
                        </div>
                      </li>
                    )
                  })}

                  {panel.items.length === 0 && (
                    <li className="py-10 text-center text-xs text-[var(--theme-text-body)] opacity-70">
                      এই তালিকায় এখনো কোনো তথ্য যুক্ত করা হয়নি।
                    </li>
                  )}
                </ul>
              </div>
            )
          })}
        </div>
      </aside>
    </div>
  )
}
