'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

const SPLASH_DURATION_MS = 1200

export function WaveCurtainSplash() {
  const pathname = usePathname() || '/'

  const skipRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/reset') ||
    pathname.startsWith('/preview')

  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (skipRoute) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const timer = window.setTimeout(
      () => setDismissed(true),
      reducedMotion ? 320 : SPLASH_DURATION_MS
    )

    return () => window.clearTimeout(timer)
  }, [skipRoute])

  if (skipRoute || dismissed) return null

  return (
    <div
      onClick={() => setDismissed(true)}
      aria-hidden="true"
      className="fixed inset-0 z-[99999] overflow-hidden select-none cursor-pointer pointer-events-auto"
    >
      {/* কোনো স্থির ছবি বা সাদা পেজ ছাড়াই সরাসরি লাল ঢেউয়ের পর্দা ওপরের দিকে উঠে যাবে */}
      <div className="wave-curtain-lift relative w-full h-dvh">
        {/* মূল লাল পর্দা */}
        <div
          className="absolute inset-x-0 -top-[20dvh] h-[106dvh]"
          style={{
            background:
              'linear-gradient(180deg, #991b1b 0%, #c8102e 55%, #dc2626 100%)',
          }}
        />

        {/* নিচের ডাবল লাল ঢেউ — এটি ওপরের দিকে উঠে ওয়েবসাইট খুলে দেবে */}
        <div className="pointer-events-none absolute inset-x-0 top-[85dvh] h-[20dvh]">
          {/* পেছনের হালকা লাল ঢেউ */}
          <div className="wave-flow-reverse absolute inset-x-0 top-1 h-[18dvh] w-[200%] opacity-55">
            <svg
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
              className="h-full w-full"
            >
              <path
                fill="#ef4444"
                d="M0,65 C180,115 180,115 360,65 C540,15 540,15 720,65 C900,115 900,115 1080,65 C1260,15 1260,15 1440,65 L1440,0 L0,0 Z"
              />
            </svg>
          </div>

          {/* সামনের মূল লাল ঢেউ */}
          <div className="wave-flow-slow absolute inset-x-0 top-0 h-[15dvh] w-[200%]">
            <svg
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
              className="h-full w-full"
            >
              <path
                fill="#dc2626"
                d="M0,60 C180,110 180,110 360,60 C540,10 540,10 720,60 C900,110 900,110 1080,60 C1260,10 1260,10 1440,60 L1440,0 L0,0 Z"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
