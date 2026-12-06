'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Download, WifiOff, X } from 'lucide-react'

const OFFLINE_SYNC_ROUTES = [
  '/',
  '/offline',
  '/notices',
  '/administration',
  '/associations',
  '/social-sites',
  '/student-corner',
  '/council',
]

const SYNC_COOLDOWN_MS = 24 * 60 * 60 * 1000 // ২৪ ঘণ্টা
const SYNC_KEY = 'mbsturu_auto_sync_v3'

function collectStaticAssetsFromHtml(html: string): string[] {
  const urls = new Set<string>()
  const regex = /(?:src|href)=["'](\/_next\/static\/[^"']+)["']/g
  let m: RegExpExecArray | null
  while ((m = regex.exec(html)) !== null) {
    urls.add(m[1])
  }
  return Array.from(urls)
}

function collectLoadedResources(): string[] {
  const fromPerf = performance
    .getEntriesByType('resource')
    .map((e) => e.name)
    .filter(
      (n) =>
        n.includes('/_next/static/') ||
        n.includes('/logo.png') ||
        n.includes('/icon.png')
    )
  return Array.from(new Set([...fromPerf, '/logo.png', '/icon.png']))
}

export function OfflinePwaManager() {
  const pathname = usePathname() || ''
  const [isOnline, setIsOnline] = useState(true)
  const [installPrompt, setInstallPrompt] = useState<any>(null)
  const [dismissed, setDismissed] = useState(false)

  const hideInstallPill =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/reset')

  async function autoSyncOfflineData() {
    if (!navigator.onLine || !('serviceWorker' in navigator)) return
    const path = window.location.pathname
    if (path.startsWith('/admin')) return

    try {
      const reg = await navigator.serviceWorker.ready
      reg.active?.postMessage({ type: 'CACHE_URLS', urls: collectLoadedResources() })

      const saveData = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData
      if (saveData) return

      const last = Number(localStorage.getItem(SYNC_KEY) || '0')
      if (Date.now() - last < SYNC_COOLDOWN_MS) return
      localStorage.setItem(SYNC_KEY, String(Date.now()))

      const ping = await fetch('/manifest.webmanifest', { cache: 'no-store' })
      if (!ping.ok) throw new Error('offline')

      const assetUrls = new Set<string>(collectLoadedResources())

      await Promise.allSettled(
        OFFLINE_SYNC_ROUTES.map(async (route) => {
          const res = await fetch(route, {
            credentials: 'same-origin',
            headers: { 'X-Offline-Prefetch': '1' },
          })
          if (res.ok) {
            const html = await res.text()
            collectStaticAssetsFromHtml(html).forEach((u) => assetUrls.add(u))
          }
        })
      )

      const allToCache = Array.from(assetUrls).slice(0, 30)
      reg.active?.postMessage({ type: 'CACHE_URLS', urls: allToCache })
      setIsOnline(true)
    } catch {
      setIsOnline(false)
    }
  }

  useEffect(() => {
    setIsOnline(navigator.onLine)
    try {
      if (sessionStorage.getItem('mbsturu_install_dismissed') === '1') {
        setDismissed(true)
      }
    } catch {}

    let timer: ReturnType<typeof setTimeout> | null = null

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          reg.update().catch(() => {})
          timer = setTimeout(() => {
            autoSyncOfflineData()
          }, 5000)
        })
        .catch(() => {})

      const onSwMsg = (event: MessageEvent) => {
        if (event.data?.type === 'OFFLINE_DETECTED') setIsOnline(false)
        if (event.data?.type === 'ONLINE_DETECTED') setIsOnline(true)
      }
      navigator.serviceWorker.addEventListener('message', onSwMsg)

      return () => {
        if (timer) clearTimeout(timer)
        navigator.serviceWorker.removeEventListener('message', onSwMsg)
      }
    }
  }, [])

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true)
      autoSyncOfflineData()
    }
    const onOffline = () => setIsOnline(false)
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e)
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beforeinstallprompt', onBeforeInstall)

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
    }
  }, [])

  async function handleInstallApp() {
    if (!installPrompt) return
    installPrompt.prompt()
    await installPrompt.userChoice.catch(() => {})
    setInstallPrompt(null)
  }

  function handleDismiss() {
    setDismissed(true)
    try {
      sessionStorage.setItem('mbsturu_install_dismissed', '1')
    } catch {}
  }

  return (
    <>
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 left-3 z-50 flex items-center gap-2 rounded-full bg-amber-600/95 text-white px-3.5 py-2 text-xs font-bold shadow-2xl border border-amber-300/50 backdrop-blur-md">
          <WifiOff className="size-3.5 shrink-0" />
          <span>অফলাইন মোড — সংরক্ষিত তথ্য দেখাচ্ছে</span>
        </div>
      )}

      {isOnline && installPrompt && !hideInstallPill && !dismissed && (
        <div className="fixed bottom-20 md:bottom-4 left-3 z-30 flex items-center rounded-full bg-slate-900/95 text-cyan-300 border border-cyan-400/40 shadow-xl backdrop-blur">
          <button
            type="button"
            onClick={handleInstallApp}
            className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 text-[11px] font-bold hover:text-white cursor-pointer"
          >
            <Download className="size-3.5" />
            <span>অ্যাপ ইনস্টল</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="বন্ধ করুন"
            className="pr-2.5 pl-1 py-1.5 text-white/60 hover:text-white border-l border-white/15 cursor-pointer"
          >
            <X className="size-3" />
          </button>
        </div>
      )}
    </>
  )
}
