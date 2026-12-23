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
import { useSiteSettings } from './site-settings-context'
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

const SWIPE_THRESHOLD_PX = 40
const LEFT_EDGE_GUARD_PX = 8
const RIGHT_EDGE_GUARD_PX = 24
const TRANSITION_MS = 280
const THEME_KEY = 'mbstu_theme'
const MENU_MEMORY_KEY = 'mbstu_menu_query_memory_v5'
const MENU_MEMORY_MAX_AGE_MS = 20 * 60 * 1000
const BACK_WINDOW_MS = 10000
const MAX_SAVED_MENU_ROUTES = 20
const MENU_PARAM = 'mbstu_menu'

type MenuWindowFlag = Window & {
  __mbstuIgnoreMenuPop?: boolean
  __mbstuSelfMenuPop?: boolean
}

type BrowserCloseWatcher = {
  onclose: (() => void) | null
  destroy: () => void
}

type CloseWatcherCtor = new () => BrowserCloseWatcher

type SavedMenuMemory = {
  fromRoute: string
  trail: string[]
  activeDepth: number
  scrolls: Record<number, number>
  restoreOnBack?: boolean
  ts: number
}

let pendingMenuPopAt = 0
let recentRestoredRoute = ''
let recentRestoredAt = 0
let menuPopListenerAttached = false

function getCloseWatcherCtor(): CloseWatcherCtor | null {
  if (typeof window === 'undefined') return null
  const ctor = (window as unknown as { CloseWatcher?: CloseWatcherCtor }).CloseWatcher
  return typeof ctor === 'function' ? ctor : null
}

function ensureMenuPopListener() {
  if (typeof window === 'undefined' || menuPopListenerAttached) return
  menuPopListenerAttached = true
  window.addEventListener(
    'popstate',
    () => {
      const w = window as MenuWindowFlag
      if (w.__mbstuSelfMenuPop) {
        w.__mbstuSelfMenuPop = false
        return
      }
      pendingMenuPopAt = Date.now()
    },
    true
  )
}

if (typeof window !== 'undefined') {
  ensureMenuPopListener()
}

function isBackForwardNavigation(): boolean {
  if (typeof window === 'undefined') return false
  if (pendingMenuPopAt > 0 && Date.now() - pendingMenuPopAt < BACK_WINDOW_MS) {
    return true
  }
  try {
    const navEntry = performance.getEntriesByType?.('navigation')?.[0] as
      | PerformanceNavigationTiming
      | undefined
    return navEntry?.type === 'back_forward'
  } catch {
    return false
  }
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function getCurrentRouteKey(): string {
  if (typeof window === 'undefined') return '/'
  const p = safeDecode(window.location.pathname || '/')
  const params = new URLSearchParams(window.location.search || '')
  params.delete(MENU_PARAM)
  const s = params.toString()
  return s ? `${p}?${s}` : p
}

function getMenuDepthFromUrl(): number | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search || '')
  const raw = params.get(MENU_PARAM)
  if (raw === null) return null
  const num = Number(raw)
  return Number.isInteger(num) && num >= 0 ? num : 0
}

function hasMenuParamInUrl(): boolean {
  return getMenuDepthFromUrl() !== null
}

function buildMenuUrl(depth: number | null): string {
  const url = new URL(window.location.href)
  if (depth === null) {
    url.searchParams.delete(MENU_PARAM)
  } else {
    url.searchParams.set(MENU_PARAM, String(Math.max(0, depth)))
  }
  return `${url.pathname}${url.search}${url.hash}`
}

function pushMenuUrl(depth: number) {
  if (typeof window === 'undefined') return
  try {
    const normalizedDepth = Math.max(0, depth)
    if (getMenuDepthFromUrl() === normalizedDepth) return
    const prev =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {}
    window.history.pushState(
      { ...prev, mbstuMenuOpen: true, mbstuMenuDepth: normalizedDepth },
      '',
      buildMenuUrl(normalizedDepth)
    )
  } catch {}
}

function getMenuMemoryMap(): Record<string, SavedMenuMemory> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = sessionStorage.getItem(MENU_MEMORY_KEY)
    return raw ? (JSON.parse(raw) as Record<string, SavedMenuMemory>) : {}
  } catch {
    return {}
  }
}

function saveMenuMemoryForRoute(route: string, memory: SavedMenuMemory) {
  if (typeof window === 'undefined') return
  try {
    const map = getMenuMemoryMap()
    map[route] = memory
    const keys = Object.keys(map)
    if (keys.length > MAX_SAVED_MENU_ROUTES) {
      delete map[keys[0]]
    }
    sessionStorage.setItem(MENU_MEMORY_KEY, JSON.stringify(map))
  } catch {}
}

function readMenuMemoryForRoute(route: string): SavedMenuMemory | null {
  if (typeof window === 'undefined') return null
  try {
    const map = getMenuMemoryMap()
    const entry = map[route]
    if (!entry || typeof entry.ts !== 'number') return null
    if (Date.now() - entry.ts > MENU_MEMORY_MAX_AGE_MS) {
      delete map[route]
      sessionStorage.setItem(MENU_MEMORY_KEY, JSON.stringify(map))
      return null
    }
    return entry
  } catch {
    return null
  }
}

function clearMenuMemoryForRoute(route: string) {
  if (typeof window === 'undefined') return
  try {
    const map = getMenuMemoryMap()
    if (route in map) {
      delete map[route]
      sessionStorage.setItem(MENU_MEMORY_KEY, JSON.stringify(map))
    }
  } catch {}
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
  const settings = useSiteSettings()
  const customIconImages = settings.menu.iconImages || {}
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
  const consumeRestoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeHistoryFallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const recreateWatcherTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const breadcrumbScrollRef = useRef<HTMLDivElement>(null)
  const panelScrollRefs = useRef<Record<number, HTMLDivElement | null>>({})
  const savedPanelScrollsRef = useRef<Record<number, number>>({})
  const pendingRestoreScrollsRef = useRef<Record<number, number>>({})
  const watchersRef = useRef<BrowserCloseWatcher[]>([])

  const openRef = useRef(effectiveOpen)
  openRef.current = effectiveOpen

  const activeDepthRef = useRef(activeDepth)
  activeDepthRef.current = activeDepth

  const trailRef = useRef(trail)
  trailRef.current = trail

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const navigatingOutRef = useRef(false)
  const ignoreSelfPopRef = useRef(false)
  const afterPopCallbackRef = useRef<(() => void) | null>(null)
  const restoredAtRef = useRef(0)
  const lastStepActionAtRef = useRef(0)

  const destroyAllWatchers = useCallback(() => {
    if (recreateWatcherTimerRef.current) {
      clearTimeout(recreateWatcherTimerRef.current)
      recreateWatcherTimerRef.current = null
    }
    const list = watchersRef.current
    watchersRef.current = []
    for (let i = list.length - 1; i >= 0; i--) {
      try {
        list[i].onclose = null
        list[i].destroy()
      } catch {}
    }
  }, [])

  useEffect(() => {
    ensureMenuPopListener()
    return () => {
      if (consumeRestoreTimerRef.current) clearTimeout(consumeRestoreTimerRef.current)
      if (closeHistoryFallbackRef.current) clearTimeout(closeHistoryFallbackRef.current)
      destroyAllWatchers()
    }
  }, [destroyAllWatchers])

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

  const unwindMenuHistoryTo = useCallback((targetDepth: number, afterDone?: () => void) => {
    if (typeof window === 'undefined') {
      afterDone?.()
      return
    }

    const curDepth = getMenuDepthFromUrl()
    if (curDepth === null || curDepth <= targetDepth) {
      afterDone?.()
      return
    }

    const steps = curDepth - targetDepth
    const pushedByMenu = Boolean(
      window.history.state &&
        typeof window.history.state === 'object' &&
        (window.history.state as Record<string, unknown>).mbstuMenuOpen
    )

    if (!pushedByMenu || window.history.length <= steps) {
      try {
        const nextState =
          window.history.state && typeof window.history.state === 'object'
            ? { ...(window.history.state as Record<string, unknown>) }
            : {}
        if (targetDepth < 0) {
          delete nextState.mbstuMenuOpen
          delete nextState.mbstuMenuDepth
        }
        window.history.replaceState(
          nextState,
          '',
          buildMenuUrl(targetDepth < 0 ? null : targetDepth)
        )
      } catch {}
      afterDone?.()
      return
    }

    afterPopCallbackRef.current = afterDone || null
    const w = window as MenuWindowFlag
    w.__mbstuIgnoreMenuPop = true
    w.__mbstuSelfMenuPop = true
    ignoreSelfPopRef.current = true

    if (closeHistoryFallbackRef.current) {
      clearTimeout(closeHistoryFallbackRef.current)
    }
    closeHistoryFallbackRef.current = setTimeout(() => {
      if (ignoreSelfPopRef.current) {
        ignoreSelfPopRef.current = false
        w.__mbstuIgnoreMenuPop = false
        w.__mbstuSelfMenuPop = false
        try {
          window.history.replaceState(
            window.history.state,
            '',
            buildMenuUrl(targetDepth < 0 ? null : targetDepth)
          )
        } catch {}
        const cb = afterPopCallbackRef.current
        afterPopCallbackRef.current = null
        cb?.()
      }
    }, 180)

    try {
      window.history.go(-steps)
    } catch {
      if (closeHistoryFallbackRef.current) {
        clearTimeout(closeHistoryFallbackRef.current)
        closeHistoryFallbackRef.current = null
      }
      w.__mbstuIgnoreMenuPop = false
      w.__mbstuSelfMenuPop = false
      ignoreSelfPopRef.current = false
      try {
        window.history.replaceState(
          window.history.state,
          '',
          buildMenuUrl(targetDepth < 0 ? null : targetDepth)
        )
      } catch {}
      const cb = afterPopCallbackRef.current
      afterPopCallbackRef.current = null
      cb?.()
    }
  }, [])

  const applyDepthChange = useCallback(
    (targetDepth: number) => {
      const nextTrail = trailRef.current.slice(0, targetDepth)
      const saved = savedPanelScrollsRef.current[targetDepth] ?? 0
      if (saved > 0) {
        pendingRestoreScrollsRef.current[targetDepth] = saved
      }

      const currentRoute = getCurrentRouteKey()
      const scrolls = capturePanelScrolls()
      if (targetDepth === 0) {
        clearMenuMemoryForRoute(currentRoute)
      } else {
        saveMenuMemoryForRoute(currentRoute, {
          fromRoute: currentRoute,
          trail: nextTrail,
          activeDepth: targetDepth,
          scrolls,
          restoreOnBack: false,
          ts: Date.now(),
        })
      }

      setActiveDepth(targetDepth)
      setTrail(nextTrail)
    },
    [capturePanelScrolls]
  )

  const handleClose = useCallback(() => {
    const now = Date.now()
    if (now - lastStepActionAtRef.current < 140) return
    lastStepActionAtRef.current = now

    recentRestoredRoute = ''
    recentRestoredAt = 0
    pendingMenuPopAt = 0
    if (consumeRestoreTimerRef.current) {
      clearTimeout(consumeRestoreTimerRef.current)
      consumeRestoreTimerRef.current = null
    }
    destroyAllWatchers()
    clearMenuMemoryForRoute(getCurrentRouteKey())
    pendingRestoreScrollsRef.current = {}
    savedPanelScrollsRef.current = {}
    setRestoredOpen(false)
    onCloseRef.current()
    unwindMenuHistoryTo(-1)
  }, [destroyAllWatchers, unwindMenuHistoryTo])

  const pushCloseWatcher = useCallback(() => {
    const Ctor = getCloseWatcherCtor()
    if (!Ctor) return false
    try {
      const watcher = new Ctor()
      watcher.onclose = () => {
        const idx = watchersRef.current.indexOf(watcher)
        if (idx !== -1) {
          watchersRef.current.splice(idx, 1)
        }
        if (!openRef.current) return

        const curDepth = activeDepthRef.current
        if (curDepth > 0) {
          applyDepthChange(curDepth - 1)
          if (watchersRef.current.length === 0) {
            if (recreateWatcherTimerRef.current) {
              clearTimeout(recreateWatcherTimerRef.current)
            }
            recreateWatcherTimerRef.current = setTimeout(() => {
              recreateWatcherTimerRef.current = null
              if (openRef.current && watchersRef.current.length === 0) {
                pushCloseWatcher()
              }
            }, 0)
          }
        } else {
          handleClose()
        }
      }
      watchersRef.current.push(watcher)
      return true
    } catch {
      return false
    }
  }, [applyDepthChange, handleClose])

  const goToDepth = useCallback(
    (targetDepth: number) => {
      const now = Date.now()
      if (now - lastStepActionAtRef.current < 140) return
      if (targetDepth < 0 || targetDepth >= activeDepthRef.current) return
      lastStepActionAtRef.current = now

      applyDepthChange(targetDepth)

      if (getCloseWatcherCtor()) {
        while (watchersRef.current.length > targetDepth + 1) {
          const popped = watchersRef.current.pop()
          if (popped) {
            try {
              popped.onclose = null
              popped.destroy()
            } catch {}
          }
        }
        if (watchersRef.current.length === 0 && openRef.current) {
          pushCloseWatcher()
        }
      } else {
        unwindMenuHistoryTo(targetDepth)
      }
    },
    [applyDepthChange, pushCloseWatcher, unwindMenuHistoryTo]
  )

  const restoreMenuIfNeeded = useCallback(
    (allowPathMismatch = false) => {
      if (typeof window === 'undefined') return
      const routeKey = getCurrentRouteKey()
      const currentPath = safeDecode(pathname)
      const expectedPath = safeDecode((routeKey || '/').split('?')[0] || '/')

      if (!allowPathMismatch && currentPath !== expectedPath) {
        return
      }

      const mem = readMenuMemoryForRoute(routeKey)
      const urlDepth = getMenuDepthFromUrl()
      const urlHasMenu = urlDepth !== null
      const cameBack = isBackForwardNavigation()
      const isRecentSameRestore =
        recentRestoredRoute === routeKey && Date.now() - recentRestoredAt < 2500

      if (mem && (mem.restoreOnBack || isRecentSameRestore)) {
        if (!cameBack && !urlHasMenu && !isRecentSameRestore) {
          clearMenuMemoryForRoute(routeKey)
          return
        }

        const targetTrail = Array.isArray(mem.trail) ? mem.trail : []
        const targetDepth = Math.min(mem.activeDepth || 0, targetTrail.length)

        restoredAtRef.current = Date.now()
        recentRestoredRoute = routeKey
        recentRestoredAt = Date.now()

        if (currentPath === expectedPath) {
          if (consumeRestoreTimerRef.current) clearTimeout(consumeRestoreTimerRef.current)
          consumeRestoreTimerRef.current = setTimeout(() => {
            pendingMenuPopAt = 0
            recentRestoredRoute = ''
            const latest = readMenuMemoryForRoute(routeKey)
            if (latest && latest.restoreOnBack) {
              saveMenuMemoryForRoute(routeKey, { ...latest, restoreOnBack: false })
            }
          }, 500)
        }

        pendingRestoreScrollsRef.current = { ...(mem.scrolls || {}) }
        savedPanelScrollsRef.current = { ...(mem.scrolls || {}) }
        setTrail(targetTrail.slice(0, targetDepth))
        setActiveDepth(targetDepth)
        setMounted(true)
        setVisible(true)
        setRestoredOpen(true)
        return
      }

      if (urlHasMenu) {
        if (mem && Array.isArray(mem.trail)) {
          const fallbackDepth = getCloseWatcherCtor() ? mem.activeDepth || 0 : urlDepth || 0
          const targetDepth = Math.min(fallbackDepth, mem.trail.length)
          pendingRestoreScrollsRef.current = { ...(mem.scrolls || {}) }
          savedPanelScrollsRef.current = { ...(mem.scrolls || {}) }
          setTrail(mem.trail.slice(0, targetDepth))
          setActiveDepth(targetDepth)
        } else {
          setTrail([])
          setActiveDepth(0)
        }
        restoredAtRef.current = Date.now()
        setMounted(true)
        setVisible(true)
        setRestoredOpen(true)
      }
    },
    [pathname]
  )

  useIsomorphicLayoutEffect(() => {
    restoreMenuIfNeeded(false)
  }, [restoreMenuIfNeeded])

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === 'undefined') return

      if (ignoreSelfPopRef.current) {
        ignoreSelfPopRef.current = false
        if (closeHistoryFallbackRef.current) {
          clearTimeout(closeHistoryFallbackRef.current)
          closeHistoryFallbackRef.current = null
        }
        const cb = afterPopCallbackRef.current
        afterPopCallbackRef.current = null
        cb?.()
        return
      }

      const urlDepth = getMenuDepthFromUrl()
      if (urlDepth !== null) {
        if (openRef.current) {
          if (!getCloseWatcherCtor()) {
            lastStepActionAtRef.current = Date.now()
            const saved = savedPanelScrollsRef.current[urlDepth] ?? 0
            if (saved > 0) {
              pendingRestoreScrollsRef.current[urlDepth] = saved
            }
            const routeKey = getCurrentRouteKey()
            const mem = readMenuMemoryForRoute(routeKey)
            if (trailRef.current.length < urlDepth && mem && Array.isArray(mem.trail)) {
              setTrail(mem.trail.slice(0, urlDepth))
            } else {
              setTrail((prev) => prev.slice(0, urlDepth))
            }
            setActiveDepth(urlDepth)
          }
        } else {
          restoreMenuIfNeeded(true)
        }
        return
      }

      if (openRef.current) {
        destroyAllWatchers()
        clearMenuMemoryForRoute(getCurrentRouteKey())
        pendingRestoreScrollsRef.current = {}
        savedPanelScrollsRef.current = {}
        setRestoredOpen(false)
        onCloseRef.current()
        return
      }

      restoreMenuIfNeeded(false)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [destroyAllWatchers, restoreMenuIfNeeded])

  useEffect(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)

    if (effectiveOpen) {
      navigatingOutRef.current = false
      setMounted(true)
      if (!hasMenuParamInUrl() && !restoredOpen) {
        pushMenuUrl(0)
      }
      if (getCloseWatcherCtor() && watchersRef.current.length === 0) {
        pushCloseWatcher()
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setVisible(true)
        })
      })
    } else {
      setVisible(false)
      setDragX(0)
      destroyAllWatchers()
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
  }, [effectiveOpen, restoredOpen, destroyAllWatchers, pushCloseWatcher])

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname
      const justRestored = Date.now() - restoredAtRef.current < 1500
      if (
        !justRestored &&
        !navigatingOutRef.current &&
        openRef.current &&
        !hasMenuParamInUrl()
      ) {
        destroyAllWatchers()
        setRestoredOpen(false)
        onCloseRef.current()
      } else if (!openRef.current) {
        restoreMenuIfNeeded(false)
      }
      navigatingOutRef.current = false
    }
  }, [pathname, destroyAllWatchers, restoreMenuIfNeeded])

  useEffect(() => {
    if (!mounted) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !getCloseWatcherCtor()) {
        if (activeDepthRef.current > 0) {
          goToDepth(activeDepthRef.current - 1)
        } else {
          handleClose()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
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
    const scrolls = capturePanelScrolls()
    const nextDepth = fromDepth + 1
    const nextTrail = [...trailRef.current.slice(0, fromDepth), itemId]
    const currentRoute = getCurrentRouteKey()

    saveMenuMemoryForRoute(currentRoute, {
      fromRoute: currentRoute,
      trail: nextTrail,
      activeDepth: nextDepth,
      scrolls,
      restoreOnBack: false,
      ts: Date.now(),
    })

    if (getCloseWatcherCtor()) {
      pushCloseWatcher()
    } else {
      pushMenuUrl(nextDepth)
    }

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
    const touch = e.touches[0]
    if (
      touch.clientX < LEFT_EDGE_GUARD_PX ||
      (typeof window !== 'undefined' && touch.clientX > window.innerWidth - RIGHT_EDGE_GUARD_PX)
    ) {
      touchRef.current = null
      return
    }
    if ((e.target as HTMLElement).closest('[data-no-swipe="true"]')) {
      touchRef.current = null
      return
    }

    touchRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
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
      if (dx > 8 && dx > Math.abs(dy) * 1.05) {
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
      finalDx > SWIPE_THRESHOLD_PX || (finalDx > 24 && velocity > 0.28)

    setDragX(0)
    if (shouldTriggerBack) {
      const currentDepth = activeDepthRef.current
      if (currentDepth > 0) {
        goToDepth(currentDepth - 1)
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

    const cleanTarget = safeDecode(targetHref.split('#')[0] || '/')
    const cleanCurrent = safeDecode(pathname)

    if (cleanTarget === cleanCurrent && !targetHref.includes('#')) {
      handleClose()
      return
    }

    const currentRoute = getCurrentRouteKey()
    const scrolls = capturePanelScrolls()
    saveMenuMemoryForRoute(currentRoute, {
      fromRoute: currentRoute,
      trail: trailRef.current,
      activeDepth: activeDepthRef.current,
      scrolls,
      restoreOnBack: true,
      ts: Date.now(),
    })

    pendingMenuPopAt = 0
    recentRestoredRoute = ''
    recentRestoredAt = 0
    if (consumeRestoreTimerRef.current) {
      clearTimeout(consumeRestoreTimerRef.current)
      consumeRestoreTimerRef.current = null
    }

    destroyAllWatchers()
    navigatingOutRef.current = true
    setRestoredOpen(false)
    onCloseRef.current()
    router.push(targetHref)
  }

  function handleExternalLinkClick() {
    const currentRoute = getCurrentRouteKey()
    const scrolls = capturePanelScrolls()
    saveMenuMemoryForRoute(currentRoute, {
      fromRoute: currentRoute,
      trail: trailRef.current,
      activeDepth: activeDepthRef.current,
      scrolls,
      restoreOnBack: false,
      ts: Date.now(),
    })
  }

  if (!mounted) return null

  const isRootDragging = safeActiveDepth === 0 && dragX > 0

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="fixed inset-0 z-[120] select-none touch-pan-y overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="সাইড নেভিগেশন মেনু"
    >
      <div
        onClick={handleClose}
        onWheel={(e) => e.preventDefault()}
        className={`fixed inset-0 touch-pan-y bg-slate-950/60 backdrop-blur-md transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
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
              className="mt-2.5 flex flex-wrap items-center gap-1 text-[11px]"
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
                      <span className="max-w-[170px] truncate rounded-full bg-[var(--theme-brand-soft)] border border-[var(--theme-brand)]/40 px-2.5 py-0.5 font-bold text-[var(--theme-brand)]">
                        {crumb.title}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToDepth(crumb.depth)}
                        className="inline-flex max-w-[130px] items-center gap-1 rounded-full bg-[var(--theme-card-bg)] border border-[var(--theme-card-border)] hover:border-[var(--theme-brand)] px-2 py-0.5 text-[var(--theme-text-body)] hover:text-[var(--theme-brand)] transition cursor-pointer"
                      >
                        {idx === 0 && <Home className="size-3 shrink-0 text-[var(--theme-brand)]" />}
                        <span className="truncate">{crumb.title}</span>
                      </button>
                    )}
                  </React.Fragment>
                )
              })}
            </div>
          )}
        </div>

        <div className="relative flex-1 overflow-hidden touch-pan-y overscroll-contain">
          {panels.map((panel) => {
            const isActive = panel.depth === safeActiveDepth
            const isPast = panel.depth < safeActiveDepth
            const isImmediateParent = panel.depth === safeActiveDepth - 1

            let inlineStyle: React.CSSProperties | undefined
            if (safeActiveDepth > 0 && dragX > 0) {
              const progress = Math.min(1, dragX / 300)
              if (isActive) {
                inlineStyle = {
                  transform: `translateX(${dragX}px)`,
                  opacity: Math.max(0.25, 1 - progress * 0.4),
                  transition: 'none',
                }
              } else if (isImmediateParent) {
                const offsetPct = -35 + progress * 35
                inlineStyle = {
                  transform: `translateX(${offsetPct}%)`,
                  opacity: Math.min(1, 0.35 + progress * 0.65),
                  transition: 'none',
                }
              }
            }

            const transformClass = isActive
              ? 'translate-x-0 opacity-100 pointer-events-auto'
              : isPast
                ? '-translate-x-full opacity-0 pointer-events-none'
                : 'translate-x-full opacity-0 pointer-events-none'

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
                    : 'transition-[transform,opacity] duration-300 ease-out '
                } ${transformClass}`}
              >
                {panel.depth === 0 && (
                  <div className="mb-2.5 space-y-2">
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

                      <div className="flex flex-wrap gap-1.5">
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

                    const customIcon = customIconImages[item.id]
                    const resolvedImageUrl =
                      (customIcon && customIcon.url ? customIcon.url : item.imageUrl) || null
                    const hideIconBg = customIcon ? customIcon.hideBg !== false : false

                    const rowClass = `group flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-[0.98] cursor-pointer ${
                      active
                        ? 'border-[var(--theme-brand)] bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] shadow-2xs'
                        : 'border-transparent hover:border-[var(--theme-card-border)] hover:bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)]'
                    }`

                    const content = (
                      <>
                        <span
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl overflow-hidden ${
                            resolvedImageUrl && hideIconBg
                              ? 'bg-transparent border-0 shadow-none'
                              : `shadow-2xs ${resolvedIconCls}`
                          }`}
                        >
                          {resolvedImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolvedImageUrl}
                              alt=""
                              className={`size-full rounded-xl ${
                                hideIconBg ? 'object-contain bg-transparent' : 'object-cover bg-white'
                              }`}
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
                              destroyAllWatchers()
                              clearMenuMemoryForRoute(getCurrentRouteKey())
                              setRestoredOpen(false)
                              onCloseRef.current()
                              unwindMenuHistoryTo(-1, () => {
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
