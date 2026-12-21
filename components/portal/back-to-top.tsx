'use client'

import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={cn(
        'fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] right-3 md:bottom-6 md:right-6 z-40 flex size-9 sm:size-10 items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg border border-white/30 backdrop-blur-md transition-all opacity-90 hover:opacity-100 hover:-translate-y-0.5 active:scale-95 cursor-pointer ring-2 ring-cyan-400/25',
        visible ? 'opacity-90' : 'pointer-events-none translate-y-4 opacity-0',
      )}
      tabIndex={visible ? 0 : -1}
      aria-label="Back to top"
    >
      <ArrowUp className="size-4 sm:size-4.5" aria-hidden="true" />
      <span className="sr-only">Back to top</span>
    </button>
  )
}
