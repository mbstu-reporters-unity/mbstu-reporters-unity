'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useSiteSettings } from './site-settings-context'
import { useLang } from '@/lib/i18n'

const SPLASH_DURATION_MS = 1850

export function WaveCurtainSplash() {
  const pathname = usePathname() || '/'
  const settings = useSiteSettings()
  const { pick } = useLang()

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
      reducedMotion ? 450 : SPLASH_DURATION_MS
    )

    return () => window.clearTimeout(timer)
  }, [skipRoute])

  if (skipRoute || dismissed) return null

  const b = settings.branding
  const logoSrc = b.orgLogoUrl || '/logo.png'
  const orgTitle = pick(
    b.orgNameBn || 'মাভাবিপ্রবি রিপোর্টার্স ইউনিটি',
    b.orgNameEn || "MBSTU Reporters' Unity"
  )
  const orgTagline = pick(
    'সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল ক্যাম্পাস সাংবাদিকতা',
    'Truthful, Objective & Responsible Campus Journalism'
  )

  return (
    <div
      onClick={() => setDismissed(true)}
      aria-hidden="true"
      className="fixed inset-0 z-[99999] overflow-hidden select-none cursor-pointer"
    >
      {/* একক মুভিং কার্টেন র‍্যাপার: সাদা ব্যাকড্রপ + লাল ঢেউ সবসময় সিঙ্ক থাকবে */}
      <div className="wave-curtain-lift relative w-full h-dvh">
        {/* ১. ওপরের সাদা স্প্ল্যাশ স্ক্রিন + লোগো ও শিরোনাম */}
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white px-6 pb-24 text-center">
          <div className="wave-splash-brand flex flex-col items-center space-y-4">
            <div className="relative flex items-center justify-center">
              <span className="absolute inset-0 scale-125 rounded-full bg-rose-500/15 blur-xl animate-pulse" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoSrc}
                alt=""
                className="relative size-24 sm:size-28 rounded-full object-cover bg-white p-1 shadow-[0_10px_30px_rgba(200,16,46,0.18)] ring-2 ring-[#c8102e]/30"
              />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                {orgTitle}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                {orgTagline}
              </p>
            </div>
          </div>
        </div>

        {/* ২. ঢেউ খেলানো ডাবল-এজ লাল পর্দা (ওপর ও নিচ উভয় দিকেই ঢেউ থাকবে) */}
        <div className="pointer-events-none absolute inset-x-0 top-[80dvh] h-[56dvh]">
          {/* পেছনের হালকা লাল ঢেউ (গভীরতা আনার জন্য) */}
          <div className="wave-flow-reverse absolute -top-11 left-0 h-16 w-[200%] opacity-45">
            <svg
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
              className="h-full w-full"
            >
              <path
                fill="#ef4444"
                d="M0,55 C180,105 180,105 360,55 C540,5 540,5 720,55 C900,105 900,105 1080,55 C1260,5 1260,5 1440,55 L1440,120 L0,120 Z"
              />
            </svg>
          </div>

          {/* সামনের মূল লাল ঢেউ (উপরের অংশ) */}
          <div className="wave-flow-slow absolute -top-8 left-0 h-14 w-[200%]">
            <svg
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
              className="h-full w-full"
            >
              <path
                fill="#dc2626"
                d="M0,60 C180,10 180,10 360,60 C540,110 540,110 720,60 C900,10 900,10 1080,60 C1260,110 1260,110 1440,60 L1440,120 L0,120 Z"
              />
            </svg>
          </div>

          {/* লাল পর্দার মাঝের সলিড অংশ */}
          <div
            className="h-[36dvh] w-full"
            style={{
              background:
                'linear-gradient(180deg, #dc2626 0%, #c8102e 55%, #991b1b 100%)',
            }}
          />

          {/* লাল পর্দার নিচের ঢেউ — এটি ওপরের দিকে উঠে যাওয়ার সাথে সাথেই ওয়েবসাইট ভেসে উঠবে */}
          <div className="wave-flow-slow relative -top-px h-16 w-[200%]">
            <svg
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
              className="h-full w-full"
            >
              <path
                fill="#991b1b"
                d="M0,60 C180,110 180,110 360,60 C540,10 540,10 720,60 C900,110 900,110 1080,60 C1260,10 1260,10 1440,60 L1440,0 L0,0 Z"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
