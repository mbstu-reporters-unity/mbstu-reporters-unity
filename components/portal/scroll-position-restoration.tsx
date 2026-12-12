'use client'

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

const STORAGE_KEY = 'mbstu_scroll_map_v2'
const HISTORY_STACK_KEY = 'mbstu_internal_history_v1'
const DEBUG_FLAG_KEY = 'mbstu_debug_scroll'
const MAX_SAVED_KEYS = 40
const MAX_HISTORY_ITEMS = 50

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

type MenuWindowFlag = Window & {
  __mbstuIgnoreMenuPop?: boolean
  __mbstuIgnoreModalPop?: boolean
  __mbstuModalStack?: string[]
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function getWindowRouteKey(): string {
  if (typeof window === 'undefined') return '/'
  const p = safeDecode(window.location.pathname || '/')
  const s = window.location.search || ''
  return `${p}${s}`
}

function getScrollY(): number {
  if (typeof window === 'undefined') return 0
  return Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0
  )
}

function getBusyElement(): Element | null {
  if (typeof document === 'undefined') return null
  return document.querySelector('div[aria-busy="true"]')
}

function isLoadingScreenActive(): boolean {
  return Boolean(getBusyElement())
}

function getSavedMap(): Record<string, number> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function setSavedPosition(key: string, y: number) {
  if (typeof window === 'undefined') return
  try {
    const map = getSavedMap()
    if (y <= 0) {
      delete map[key]
    } else {
      map[key] = Math.round(y)
      const keys = Object.keys(map)
      if (keys.length > MAX_SAVED_KEYS) {
        delete map[keys[0]]
      }
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {}
}

// মডিউল লেভেলে গ্লোবাল ক্যাপচার-ফেজ popstate ট্র্যাকার (যাতে Next.js-এর আগেই ব্যাক বাটন ধরা পড়ে)
let moduleActiveKey = ''
let moduleIsRestoring = false
let pendingPopKey = ''
let pendingPopAt = 0
let modulePopLogs: string[] = []
let popListenerAttached = false

function pushModuleLog(msg: string) {
  modulePopLogs.push(msg)
  if (modulePopLogs.length > 8) modulePopLogs.shift()
}

function ensureCapturePopListener() {
  if (typeof window === 'undefined' || popListenerAttached) return
  popListenerAttached = true
  moduleActiveKey = getWindowRouteKey()

  window.addEventListener(
    'popstate',
    () => {
      const w = window as MenuWindowFlag
      if (w.__mbstuIgnoreMenuPop) {
        w.__mbstuIgnoreMenuPop = false
        pushModuleLog('pop:ignoredMenu')
        return
      }
      if (w.__mbstuIgnoreModalPop || (w.__mbstuModalStack?.length ?? 0) > 0) {
        pushModuleLog(`pop:ignoredModal(${w.__mbstuModalStack?.length ?? 0})`)
        return
      }

      const nextKey = getWindowRouteKey()
      if (nextKey === moduleActiveKey) {
        pushModuleLog(`pop:same(${nextKey})`)
        return
      }

      const currentY = getScrollY()
      if (!moduleIsRestoring && !isLoadingScreenActive() && moduleActiveKey && currentY > 0) {
        setSavedPosition(moduleActiveKey, currentY)
      }

      pendingPopKey = nextKey
      pendingPopAt = Date.now()
      pushModuleLog(`popCap:OK->${nextKey}`)
    },
    true
  )
}

if (typeof window !== 'undefined') {
  ensureCapturePopListener()
}

export function getInternalHistoryDepth(): number {
  if (typeof window === 'undefined') return 0
  try {
    const raw = sessionStorage.getItem(HISTORY_STACK_KEY)
    const arr = raw ? (JSON.parse(raw) as string[]) : []
    return Array.isArray(arr) ? arr.length : 0
  } catch {
    return 0
  }
}

function pushInternalHistory(key: string) {
  if (typeof window === 'undefined') return
  try {
    const raw = sessionStorage.getItem(HISTORY_STACK_KEY)
    const arr = raw ? (JSON.parse(raw) as string[]) : []
    const list = Array.isArray(arr) ? arr : []
    if (list[list.length - 1] !== key) {
      list.push(key)
      if (list.length > MAX_HISTORY_ITEMS) {
        list.splice(0, list.length - MAX_HISTORY_ITEMS)
      }
      sessionStorage.setItem(HISTORY_STACK_KEY, JSON.stringify(list))
    }
  } catch {}
}

function syncInternalHistoryOnPop(key: string) {
  if (typeof window === 'undefined') return
  try {
    const raw = sessionStorage.getItem(HISTORY_STACK_KEY)
    const arr = raw ? (JSON.parse(raw) as string[]) : []
    const list = Array.isArray(arr) ? arr : []
    const idx = list.lastIndexOf(key)
    if (idx >= 0) {
      sessionStorage.setItem(HISTORY_STACK_KEY, JSON.stringify(list.slice(0, idx + 1)))
    } else if (list.length > 1) {
      list.pop()
      sessionStorage.setItem(HISTORY_STACK_KEY, JSON.stringify(list))
    } else {
      sessionStorage.setItem(HISTORY_STACK_KEY, JSON.stringify([key]))
    }
  } catch {}
}

type DebugInfo = {
  route: string
  winY: number
  docTop: number
  bodyTop: number
  docH: number
  saved: string
  logs: string[]
}

function ScrollPositionRestorationInner() {
  const pathname = safeDecode(usePathname() || '/')
  const searchParams = useSearchParams()
  const searchStr = searchParams ? searchParams.toString() : ''
  const routeKey = searchStr ? `${pathname}?${searchStr}` : pathname

  const initialBackRef = useRef(false)
  const isRestoringRef = useRef(false)
  const currentKeyRef = useRef(routeKey)
  const prevPathnameRef = useRef(pathname)
  const hasMountedOnceRef = useRef(false)

  const lastUserScrollGestureRef = useRef(0)
  const navigatingAtRef = useRef(0)
  const routeChangedAtRef = useRef(0)
  const lastKnownYRef = useRef(0)

  const restoreCleanupRef = useRef<(() => void) | null>(null)
  const [debugEnabled, setDebugEnabled] = useState(false)
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null)

  useEffect(() => {
    ensureCapturePopListener()
    try {
      if (window.location.search.includes('debug_scroll=1')) {
        sessionStorage.setItem(DEBUG_FLAG_KEY, '1')
      }
      if (sessionStorage.getItem(DEBUG_FLAG_KEY) === '1') {
        setDebugEnabled(true)
      }
    } catch {}
  }, [routeKey])

  useEffect(() => {
    if (!debugEnabled) return
    const timer = setInterval(() => {
      setDebugInfo({
        route: currentKeyRef.current,
        winY: Math.round(window.scrollY || 0),
        docTop: Math.round(document.documentElement?.scrollTop || 0),
        bodyTop: Math.round(document.body?.scrollTop || 0),
        docH: Math.round(document.documentElement?.scrollHeight || 0),
        saved: JSON.stringify(getSavedMap()),
        logs: [...modulePopLogs],
      })
    }, 250)
    return () => clearInterval(timer)
  }, [debugEnabled])

  useEffect(() => {
    ensureCapturePopListener()

    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }

    try {
      const navEntry = performance.getEntriesByType?.('navigation')?.[0] as
        | PerformanceNavigationTiming
        | undefined
      if (navEntry?.type === 'back_forward') {
        initialBackRef.current = true
        pushModuleLog('nav:back_forward')
      }
    } catch {}

    const markUserGesture = () => {
      lastUserScrollGestureRef.current = Date.now()
    }

    const markKeyDownGesture = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown' ||
        e.key === 'Home' ||
        e.key === 'End' ||
        e.key === ' '
      ) {
        lastUserScrollGestureRef.current = Date.now()
      }
    }

    const onCapturePress = (e: Event) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      if (target.closest('a[href], [role="link"], button, article')) {
        const y = getScrollY()
        if (!isRestoringRef.current && !isLoadingScreenActive() && currentKeyRef.current && y > 0) {
          lastKnownYRef.current = y
          setSavedPosition(currentKeyRef.current, y)
        }
        if (target.closest('a[href], [role="link"]')) {
          navigatingAtRef.current = Date.now()
        }
      }
    }

    const onScroll = () => {
      if (
        isRestoringRef.current ||
        moduleIsRestoring ||
        isLoadingScreenActive() ||
        !currentKeyRef.current
      ) {
        return
      }

      const y = getScrollY()
      const now = Date.now()

      // রাউট পরিবর্তন বা নেভিগেশনের পর পরই অটোমেটিক y=0 হলে আগের সেভ করা পজিশন মুছবে না
      if (y <= 5) {
        if (now - routeChangedAtRef.current < 1200) {
          return
        }
        if (lastKnownYRef.current > 80) {
          const recentNavClick = now - navigatingAtRef.current < 3000
          const recentUserScroll = now - lastUserScrollGestureRef.current < 500
          if (recentNavClick || !recentUserScroll) {
            return
          }
        }
      }

      lastKnownYRef.current = y
      setSavedPosition(currentKeyRef.current, y)
    }

    const saveCurrentOnLeave = () => {
      const y = getScrollY()
      if (!isRestoringRef.current && !isLoadingScreenActive() && currentKeyRef.current && y > 0) {
        setSavedPosition(currentKeyRef.current, y)
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        saveCurrentOnLeave()
      }
    }

    window.addEventListener('wheel', markUserGesture, { passive: true })
    window.addEventListener('touchmove', markUserGesture, { passive: true })
    window.addEventListener('keydown', markKeyDownGesture)
    document.addEventListener('pointerdown', onCapturePress, true)
    document.addEventListener('click', onCapturePress, true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', saveCurrentOnLeave)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.removeEventListener('wheel', markUserGesture)
      window.removeEventListener('touchmove', markUserGesture)
      window.removeEventListener('keydown', markKeyDownGesture)
      document.removeEventListener('pointerdown', onCapturePress, true)
      document.removeEventListener('click', onCapturePress, true)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', saveCurrentOnLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (restoreCleanupRef.current) {
      restoreCleanupRef.current()
      restoreCleanupRef.current = null
    }

    const prevPath = prevPathnameRef.current
    currentKeyRef.current = routeKey
    moduleActiveKey = routeKey
    prevPathnameRef.current = pathname
    navigatingAtRef.current = 0
    routeChangedAtRef.current = Date.now()
    lastKnownYRef.current = typeof window !== 'undefined' ? getScrollY() : 0

    const hasPendingPop =
      Boolean(pendingPopKey) &&
      Date.now() - pendingPopAt < 5000 &&
      (pendingPopKey === routeKey ||
        safeDecode(pendingPopKey.split('?')[0]) === pathname)

    const isPopNavigation = hasPendingPop || initialBackRef.current
    if (hasPendingPop) {
      pendingPopKey = ''
      pendingPopAt = 0
    }
    initialBackRef.current = false

    if (isPopNavigation) {
      syncInternalHistoryOnPop(routeKey)
      const map = getSavedMap()
      const targetY = map[routeKey] ?? 0
      hasMountedOnceRef.current = true
      pushModuleLog(`effPop:${routeKey},t=${targetY}`)

      if (targetY <= 0) {
        isRestoringRef.current = false
        moduleIsRestoring = false
        return
      }

      isRestoringRef.current = true
      moduleIsRestoring = true
      const restoreStartTime = Date.now()
      let cancelled = false
      let settleTimer: ReturnType<typeof setTimeout> | null = null
      let hardStopTimer: ReturnType<typeof setTimeout> | null = null
      let pollInterval: ReturnType<typeof setInterval> | null = null
      let resizeObserver: ResizeObserver | null = null
      let mutationObserver: MutationObserver | null = null
      let touchStartY: number | null = null

      const finishRestore = (reason = 'unknown') => {
        if (cancelled) return
        cancelled = true
        pushModuleLog(`done:${reason}@y=${Math.round(getScrollY())}`)
        isRestoringRef.current = false
        moduleIsRestoring = false
        lastKnownYRef.current = typeof window !== 'undefined' ? getScrollY() : 0
        if (settleTimer) clearTimeout(settleTimer)
        if (hardStopTimer) clearTimeout(hardStopTimer)
        if (pollInterval) clearInterval(pollInterval)
        if (resizeObserver) resizeObserver.disconnect()
        if (mutationObserver) mutationObserver.disconnect()
        window.removeEventListener('wheel', onWheelCancel)
        window.removeEventListener('touchstart', onTouchStart)
        window.removeEventListener('touchmove', onTouchMoveCancel)
        window.removeEventListener('keydown', onUserKeyCancel)
      }

      const onWheelCancel = () => {
        if (Date.now() - restoreStartTime < 400 || isLoadingScreenActive()) return
        finishRestore('wheel')
      }

      const onTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 1) {
          touchStartY = e.touches[0].clientY
        }
      }

      const onTouchMoveCancel = (e: TouchEvent) => {
        if (Date.now() - restoreStartTime < 500 || isLoadingScreenActive()) return
        if (touchStartY !== null && e.touches.length === 1) {
          const dy = Math.abs(e.touches[0].clientY - touchStartY)
          if (dy > 24) {
            finishRestore(`touch(${Math.round(dy)})`)
          }
        }
      }

      const onUserKeyCancel = (e: KeyboardEvent) => {
        if (Date.now() - restoreStartTime < 400 || isLoadingScreenActive()) return
        if (
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'PageUp' ||
          e.key === 'PageDown' ||
          e.key === 'Home' ||
          e.key === 'End' ||
          e.key === ' '
        ) {
          finishRestore('key')
        }
      }

      const applyScroll = () => {
        if (cancelled) return

        const loadingActive = isLoadingScreenActive()
        const docHeight = Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight
        )
        const maxScroll = Math.max(0, docHeight - window.innerHeight)
        const desiredY = Math.min(targetY, maxScroll)

        if (!loadingActive && Math.abs(getScrollY() - desiredY) > 6) {
          window.scrollTo({
            top: desiredY,
            behavior: 'instant' as ScrollBehavior,
          })
          if (Math.abs(getScrollY() - desiredY) > 6) {
            window.scrollTo(0, desiredY)
          }
        }

        if (!loadingActive && maxScroll >= targetY && Math.abs(getScrollY() - targetY) <= 8) {
          if (!settleTimer) {
            settleTimer = setTimeout(() => finishRestore('settled'), 500)
          }
        } else if (settleTimer) {
          clearTimeout(settleTimer)
          settleTimer = null
        }
      }

      window.addEventListener('wheel', onWheelCancel, { passive: true })
      window.addEventListener('touchstart', onTouchStart, { passive: true })
      window.addEventListener('touchmove', onTouchMoveCancel, { passive: true })
      window.addEventListener('keydown', onUserKeyCancel)

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          requestAnimationFrame(applyScroll)
        })
        resizeObserver.observe(document.documentElement)
      }

      if (typeof MutationObserver !== 'undefined') {
        mutationObserver = new MutationObserver(() => {
          requestAnimationFrame(applyScroll)
        })
        mutationObserver.observe(document.body, { childList: true, subtree: true })
      }

      applyScroll()
      requestAnimationFrame(applyScroll)
      pollInterval = setInterval(applyScroll, 80)
      hardStopTimer = setTimeout(() => finishRestore('timeout'), 6500)

      restoreCleanupRef.current = () => finishRestore('cleanup')
      return () => {
        finishRestore('unmount')
      }
    } else {
      isRestoringRef.current = false
      moduleIsRestoring = false
      pushInternalHistory(routeKey)
      pushModuleLog(`effPush:${routeKey}`)

      if (hasMountedOnceRef.current && prevPath !== pathname && !window.location.hash) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        lastKnownYRef.current = 0
      }
      hasMountedOnceRef.current = true
    }
  }, [routeKey, pathname])

  if (!debugEnabled || !debugInfo) return null

  return (
    <div
      style={{
        position: 'fixed',
        top: 6,
        left: 6,
        zIndex: 999999,
        maxWidth: '92vw',
        background: 'rgba(0,0,0,0.88)',
        color: '#4ade80',
        fontSize: 10,
        lineHeight: 1.3,
        padding: '6px 8px',
        borderRadius: 6,
        fontFamily: 'monospace',
        pointerEvents: 'auto',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 3 }}>
        <strong style={{ color: '#facc15' }}>SCROLL DEBUG</strong>
        <button
          type="button"
          onClick={() => {
            try {
              sessionStorage.removeItem(DEBUG_FLAG_KEY)
            } catch {}
            setDebugEnabled(false)
          }}
          style={{ color: '#f87171', fontWeight: 'bold' }}
        >
          [×]
        </button>
      </div>
      <div>route: {debugInfo.route}</div>
      <div>
        winY:{debugInfo.winY} | docTop:{debugInfo.docTop} | bodyTop:{debugInfo.bodyTop} | docH:{debugInfo.docH}
      </div>
      <div style={{ wordBreak: 'break-all', color: '#38bdf8' }}>map: {debugInfo.saved}</div>
      <div style={{ color: '#e2e8f0', marginTop: 2 }}>
        {debugInfo.logs.join(' -> ')}
      </div>
    </div>
  )
}

export function ScrollPositionRestoration() {
  return (
    <Suspense fallback={null}>
      <ScrollPositionRestorationInner />
    </Suspense>
  )
}
