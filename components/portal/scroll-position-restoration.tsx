'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

const STORAGE_KEY = 'mbstu_scroll_map_v2'

function getSavedMap(): Record<string, number> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function setSavedPosition(key: string, y: number) {
  if (typeof window === 'undefined') return
  try {
    const map = getSavedMap()
    map[key] = y
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {}
}

export function ScrollPositionRestoration() {
  const pathname = usePathname()
  const isPopStateRef = useRef(false)
  const currentKeyRef = useRef('')

  useEffect(() => {
    // ব্রাউজারের ডিফল্ট অটো স্ক্রল জাম্প বন্ধ করে ম্যানুয়াল মোড চালু করা
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }

    const onScroll = () => {
      if (!isPopStateRef.current && currentKeyRef.current) {
        setSavedPosition(currentKeyRef.current, window.scrollY)
      }
    }

    const onPopState = () => {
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
    const key = `${window.location.pathname}${window.location.search}`
    currentKeyRef.current = key

    if (isPopStateRef.current) {
      const map = getSavedMap()
      const targetY = map[key] ?? 0

      let attempts = 0
      const maxAttempts = 25

      const tryRestore = () => {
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
          isPopStateRef.current = false
          return
        }

        attempts += 1
        requestAnimationFrame(() => setTimeout(tryRestore, 50))
      }

      requestAnimationFrame(() => setTimeout(tryRestore, 40))
    } else {
      isPopStateRef.current = false
    }
  }, [pathname])

  return null
}
