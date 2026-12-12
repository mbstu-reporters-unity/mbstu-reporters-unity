'use client'

import { Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

const STORAGE_KEY = 'mbstu_scroll_map_v2'
const HISTORY_STACK_KEY = 'mbstu_internal_history_v1'
const MAX_SAVED_KEYS = 40
const MAX_HISTORY_ITEMS = 50

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

type MenuWindowFlag = Window & {
  __mbstuIgnoreMenuPop?: boolean
  __mbstuIgnoreModalPop?: boolean
  __mbstuModalStack?: string[]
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

function ScrollPositionRestorationInner() {
  const pathname = usePathname() || '/'
  const searchParams = useSearchParams()
  const searchStr = searchParams ? searchParams.toString() : ''
  const routeKey = searchStr ? `${pathname}?${searchStr}` : pathname

  const isPopStateRef = useRef(false)
  const isRestoringRef = useRef(false)
  const currentKeyRef = useRef(routeKey)
  const prevPathnameRef = useRef(pathname)
  const hasMountedOnceRef = useRef(false)

  // লিংকে ক্লিক করার সময় Next.js স্ক্রল=0 করে দিলে যেন আগের সেভ করা পজিশন মুছে না যায়
  const lastUserScrollGestureRef = useRef(0)
  const navigatingAtRef = useRef(0)
  const lastKnownYRef = useRef(0)

  const restoreCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }

    // হার্ড-রিলোড বা পূর্ণ পেজ নেভিগেশন থেকে ব্যাক করলেও যেন স্ক্রল রিস্টোর হয়
    try {
      const navEntry = performance.getEntriesByType?.('navigation')?.[0] as
        | PerformanceNavigationTiming
        | undefined
      if (navEntry?.type === 'back_forward') {
        isPopStateRef.current = true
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

    // যেকোনো লিংক বা কার্ডে চাপ দেওয়ার সাথে সাথে (নেভিগেশন শুরুর আগেই) বর্তমান স্ক্রল সেভ করে রাখা
    const onCapturePress = (e: Event) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      if (target.closest('a[href], [role="link"], button, article')) {
        if (!isRestoringRef.current && currentKeyRef.current && window.scrollY > 0) {
          lastKnownYRef.current = window.scrollY
          setSavedPosition(currentKeyRef.current, window.scrollY)
        }
        if (target.closest('a[href], [role="link"]')) {
          navigatingAtRef.current = Date.now()
        }
      }
    }

    const onScroll = () => {
      if (isPopStateRef.current || isRestoringRef.current || !currentKeyRef.current) {
        return
      }

      const y = window.scrollY
      const now = Date.now()

      // নেভিগেশনের ঠিক পরেই Next.js যদি scrollY=0 করে দেয়, সেটি সেভ/ডিলিট হতে দেবে না
      if (y <= 5 && lastKnownYRef.current > 80) {
        const recentNavClick = now - navigatingAtRef.current < 1500
        const recentUserScroll = now - lastUserScrollGestureRef.current < 500
        if (recentNavClick || !recentUserScroll) {
          return
        }
      }

      lastKnownYRef.current = y
      setSavedPosition(currentKeyRef.current, y)
    }

    const onPopState = () => {
      const w = window as MenuWindowFlag
      if (w.__mbstuIgnoreMenuPop) {
        w.__mbstuIgnoreMenuPop = false
        return
      }
      if (w.__mbstuIgnoreModalPop || (w.__mbstuModalStack?.length ?? 0) > 0) {
        return
      }
      const nextKey = `${window.location.pathname}${window.location.search}`
      if (nextKey === currentKeyRef.current) {
        return
      }
      isPopStateRef.current = true
    }

    const onPageHide = () => {
      if (!isRestoringRef.current && currentKeyRef.current && window.scrollY > 0) {
        setSavedPosition(currentKeyRef.current, window.scrollY)
      }
    }

    window.addEventListener('wheel', markUserGesture, { passive: true })
    window.addEventListener('touchmove', markUserGesture, { passive: true })
    window.addEventListener('keydown', markKeyDownGesture)
    document.addEventListener('pointerdown', onCapturePress, true)
    document.addEventListener('click', onCapturePress, true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('popstate', onPopState)
    window.addEventListener('pagehide', onPageHide)

    return () => {
      window.removeEventListener('wheel', markUserGesture)
      window.removeEventListener('touchmove', markUserGesture)
      window.removeEventListener('keydown', markKeyDownGesture)
      document.removeEventListener('pointerdown', onCapturePress, true)
      document.removeEventListener('click', onCapturePress, true)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (restoreCleanupRef.current) {
      restoreCleanupRef.current()
      restoreCleanupRef.current = null
    }

    const prevPath = prevPathnameRef.current
    currentKeyRef.current = routeKey
    prevPathnameRef.current = pathname
    navigatingAtRef.current = 0
    lastKnownYRef.current = typeof window !== 'undefined' ? window.scrollY : 0

    if (isPopStateRef.current) {
      syncInternalHistoryOnPop(routeKey)
      const map = getSavedMap()
      const targetY = map[routeKey] ?? 0

      if (targetY <= 0) {
        isPopStateRef.current = false
        isRestoringRef.current = false
        return
      }

      isRestoringRef.current = true
      let cancelled = false
      let settleTimer: ReturnType<typeof setTimeout> | null = null
      let hardStopTimer: ReturnType<typeof setTimeout> | null = null
      let pollInterval: ReturnType<typeof setInterval> | null = null
      let resizeObserver: ResizeObserver | null = null
      let mutationObserver: MutationObserver | null = null

      const finishRestore = () => {
        if (cancelled) return
        cancelled = true
        isPopStateRef.current = false
        isRestoringRef.current = false
        lastKnownYRef.current = typeof window !== 'undefined' ? window.scrollY : 0
        if (settleTimer) clearTimeout(settleTimer)
        if (hardStopTimer) clearTimeout(hardStopTimer)
        if (pollInterval) clearInterval(pollInterval)
        if (resizeObserver) resizeObserver.disconnect()
        if (mutationObserver) mutationObserver.disconnect()
        window.removeEventListener('wheel', finishRestore)
        window.removeEventListener('touchmove', finishRestore)
        window.removeEventListener('keydown', onUserKeyCancel)
      }

      const onUserKeyCancel = (e: KeyboardEvent) => {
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

        const docHeight = Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight
        )
        const maxScroll = Math.max(0, docHeight - window.innerHeight)
        const desiredY = Math.min(targetY, maxScroll)

        if (Math.abs(window.scrollY - desiredY) > 6) {
          window.scrollTo({
            top: desiredY,
            behavior: 'instant' as ScrollBehavior,
          })
        }

        // কাঙ্ক্ষিত উচ্চতায় পৌঁছানোর পর লেআউট স্থির থাকলে ৪৫০ms পর রিস্টোর শেষ হবে
        if (maxScroll >= targetY && Math.abs(window.scrollY - targetY) <= 8) {
          if (settleTimer) clearTimeout(settleTimer)
          settleTimer = setTimeout(finishRestore, 450)
        } else if (settleTimer) {
          clearTimeout(settleTimer)
          settleTimer = null
        }
      }

      window.addEventListener('wheel', finishRestore, { passive: true, once: true })
      window.addEventListener('touchmove', finishRestore, { passive: true, once: true })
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

      // তাৎক্ষণিক ও রেন্ডার-পরবর্তী চেক (loading.tsx -> page.tsx ও async ফিডের জন্য)
      applyScroll()
      requestAnimationFrame(applyScroll)
      pollInterval = setInterval(applyScroll, 80)
      hardStopTimer = setTimeout(finishRestore, 4000)

      restoreCleanupRef.current = finishRestore
      return () => {
        finishRestore()
      }
    } else {
      isPopStateRef.current = false
      isRestoringRef.current = false
      pushInternalHistory(routeKey)

      // নতুন পেজে যাওয়ার সময় (পাথ বদলালে ও হ্যাশ না থাকলে) পরিষ্কারভাবে শুরুতে নেবে
      if (hasMountedOnceRef.current && prevPath !== pathname && !window.location.hash) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        lastKnownYRef.current = 0
      }
    }

    hasMountedOnceRef.current = true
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
