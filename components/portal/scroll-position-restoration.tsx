'use client'

import { Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

const STORAGE_KEY = 'mbstu_scroll_map_v2'
const HISTORY_STACK_KEY = 'mbstu_internal_history_v1'
const HISTORY_CURSOR_KEY = 'mbstu_internal_history_cursor_v1'
const HISTORY_CHANGE_EVENT = 'mbstu-history-change'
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

function stripMenuParam(searchStr: string): string {
  if (!searchStr) return ''
  try {
    const params = new URLSearchParams(
      searchStr.startsWith('?') ? searchStr.slice(1) : searchStr
    )
    params.delete('mbstu_menu')
    const out = params.toString()
    return out ? `?${out}` : ''
  } catch {
    return ''
  }
}

function getWindowRouteKey(): string {
  if (typeof window === 'undefined') return '/'
  const p = safeDecode(window.location.pathname || '/')
  const s = stripMenuParam(window.location.search || '')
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

function isLoadingScreenActive(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(document.querySelector('div[aria-busy="true"]'))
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

let moduleActiveKey = ''
let moduleIsRestoring = false
let pendingPopKey = ''
let pendingPopAt = 0
let popListenerAttached = false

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
        return
      }
      if (w.__mbstuIgnoreModalPop || (w.__mbstuModalStack?.length ?? 0) > 0) {
        return
      }

      const nextKey = getWindowRouteKey()
      if (nextKey === moduleActiveKey) {
        return
      }

      const currentY = getScrollY()
      if (!moduleIsRestoring && !isLoadingScreenActive() && moduleActiveKey && currentY > 0) {
        setSavedPosition(moduleActiveKey, currentY)
      }

      pendingPopKey = nextKey
      pendingPopAt = Date.now()
    },
    true
  )
}

if (typeof window !== 'undefined') {
  ensureCapturePopListener()
}

function readHistoryState(): { list: string[]; cursor: number } {
  if (typeof window === 'undefined') return { list: [], cursor: -1 }
  try {
    const raw = sessionStorage.getItem(HISTORY_STACK_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    const list = Array.isArray(parsed) ? parsed : []
    const rawCursor = sessionStorage.getItem(HISTORY_CURSOR_KEY)
    let cursor = rawCursor !== null ? Number(rawCursor) : list.length - 1
    if (!Number.isInteger(cursor) || cursor < 0 || cursor >= list.length) {
      cursor = list.length - 1
    }
    return { list, cursor }
  } catch {
    return { list: [], cursor: -1 }
  }
}

function writeHistoryState(list: string[], cursor: number) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(HISTORY_STACK_KEY, JSON.stringify(list))
    sessionStorage.setItem(HISTORY_CURSOR_KEY, String(cursor))
    window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT))
  } catch {}
}

export function getInternalHistoryDepth(): number {
  const { list, cursor } = readHistoryState()
  if (list.length === 0) return 0
  return Math.max(1, cursor + 1)
}

export function canInternalGoForward(): boolean {
  const { list, cursor } = readHistoryState()
  return list.length > 0 && cursor >= 0 && cursor < list.length - 1
}

function pushInternalHistory(key: string) {
  if (typeof window === 'undefined') return
  const { list, cursor } = readHistoryState()
  const activeBranch = cursor >= 0 ? list.slice(0, cursor + 1) : []
  if (activeBranch[activeBranch.length - 1] === key) {
    writeHistoryState(activeBranch, activeBranch.length - 1)
    return
  }

  activeBranch.push(key)
  if (activeBranch.length > MAX_HISTORY_ITEMS) {
    activeBranch.splice(0, activeBranch.length - MAX_HISTORY_ITEMS)
  }
  writeHistoryState(activeBranch, activeBranch.length - 1)
}

function syncInternalHistoryOnPop(key: string) {
  if (typeof window === 'undefined') return
  const { list, cursor } = readHistoryState()
  if (list.length === 0) {
    writeHistoryState([key], 0)
    return
  }

  if (cursor + 1 < list.length && list[cursor + 1] === key) {
    writeHistoryState(list, cursor + 1)
    return
  }

  for (let i = cursor - 1; i >= 0; i--) {
    if (list[i] === key) {
      writeHistoryState(list, i)
      return
    }
  }

  for (let i = cursor + 1; i < list.length; i++) {
    if (list[i] === key) {
      writeHistoryState(list, i)
      return
    }
  }

  const nextCursor = Math.max(0, cursor - 1)
  writeHistoryState(list, nextCursor)
}

function ScrollPositionRestorationInner() {
  const pathname = safeDecode(usePathname() || '/')
  const searchParams = useSearchParams()
  const searchStr = stripMenuParam(searchParams ? searchParams.toString() : '')
  const routeKey = searchStr ? `${pathname}${searchStr}` : pathname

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

      if (targetY <= 0) {
        isRestoringRef.current = false
        moduleIsRestoring = false
        if (!window.location.hash && getScrollY() > 0) {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
          lastKnownYRef.current = 0
        }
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

      const finishRestore = () => {
        if (cancelled) return
        cancelled = true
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
        finishRestore()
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
            finishRestore()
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
          finishRestore()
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
            settleTimer = setTimeout(finishRestore, 500)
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
      hardStopTimer = setTimeout(finishRestore, 6500)

      restoreCleanupRef.current = finishRestore
      return () => {
        finishRestore()
      }
    } else {
      isRestoringRef.current = false
      moduleIsRestoring = false
      pushInternalHistory(routeKey)

      if (hasMountedOnceRef.current && prevPath !== pathname && !window.location.hash) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        lastKnownYRef.current = 0
      }
      hasMountedOnceRef.current = true
    }
  }, [routeKey, pathname])

  return null
}

export function ScrollPositionRestoration() {
  return (
    <Suspense fallback={null}>
      <ScrollPositionRestorationInner />
    </Suspense>
  )
}
