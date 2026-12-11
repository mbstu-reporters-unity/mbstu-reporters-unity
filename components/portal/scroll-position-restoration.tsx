'use client'

import { Suspense, useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

const STORAGE_KEY = 'mbstu_scroll_map_v2'
const HISTORY_STACK_KEY = 'mbstu_internal_history_v1'
const MAX_SAVED_KEYS = 40
const MAX_HISTORY_ITEMS = 50

type MenuWindowFlag = Window & {
  __mbstuIgnoreMenuPop?: boolean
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
      map[key] = y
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
  const restoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }

    const onScroll = () => {
      if (!isPopStateRef.current && !isRestoringRef.current && currentKeyRef.current) {
        setSavedPosition(currentKeyRef.current, window.scrollY)
      }
    }

    const onPopState = () => {
      const w = window as MenuWindowFlag
      if (w.__mbstuIgnoreMenuPop) {
        w.__mbstuIgnoreMenuPop = false
        return
      }
      isPopStateRef.current = true
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('popstate', onPopState)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  useEffect(() => {
    currentKeyRef.current = routeKey

    if (restoreTimerRef.current) {
      clearTimeout(restoreTimerRef.current)
      restoreTimerRef.current = null
    }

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
      let attempts = 0
      const maxAttempts = 50 // ~3 সেকেন্ড পর্যন্ত Async নিউজ ফিড লোড হওয়ার জন্য অপেক্ষা করবে

      const cancelRestore = () => {
        cancelled = true
        isPopStateRef.current = false
        isRestoringRef.current = false
        if (restoreTimerRef.current) {
          clearTimeout(restoreTimerRef.current)
          restoreTimerRef.current = null
        }
        window.removeEventListener('wheel', cancelRestore)
        window.removeEventListener('touchstart', cancelRestore)
      }

      window.addEventListener('wheel', cancelRestore, { passive: true, once: true })
      window.addEventListener('touchstart', cancelRestore, { passive: true, once: true })

      const tryRestore = () => {
        if (cancelled) return

        const docHeight = Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight
        )
        const maxScroll = Math.max(0, docHeight - window.innerHeight)

        if (maxScroll >= targetY || attempts >= maxAttempts) {
          window.scrollTo({
            top: Math.min(targetY, maxScroll),
            behavior: 'instant' as ScrollBehavior,
          })
          cancelRestore()
          return
        }

        attempts += 1
        restoreTimerRef.current = setTimeout(() => {
          requestAnimationFrame(tryRestore)
        }, 60)
      }

      restoreTimerRef.current = setTimeout(() => {
        requestAnimationFrame(tryRestore)
      }, 40)

      return () => {
        cancelRestore()
      }
    } else {
      isPopStateRef.current = false
      isRestoringRef.current = false
      pushInternalHistory(routeKey)
    }
  }, [routeKey])

  return null
}

export function ScrollPositionRestoration() {
  return (
    <Suspense fallback={null}>
      <ScrollPositionRestorationInner />
    </Suspense>
  )
}
