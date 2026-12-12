'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bookmark, Trash2, X, BookOpen } from 'lucide-react'
import { useBookmarks } from '@/lib/bookmarks'
import { useLang } from '@/lib/i18n'

const MODAL_ID = 'bookmarks-dialog'

type ModalWindowFlag = Window & {
  __mbstuIgnoreModalPop?: boolean
  __mbstuModalStack?: string[]
}

function addModalStack(id: string) {
  if (typeof window === 'undefined') return
  const w = window as ModalWindowFlag
  const stack = Array.isArray(w.__mbstuModalStack) ? w.__mbstuModalStack : []
  if (!stack.includes(id)) {
    w.__mbstuModalStack = [...stack, id]
  }
}

function removeModalStack(id: string) {
  if (typeof window === 'undefined') return
  const w = window as ModalWindowFlag
  if (Array.isArray(w.__mbstuModalStack)) {
    w.__mbstuModalStack = w.__mbstuModalStack.filter((item) => item !== id)
  }
}

export function BookmarksDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const { bookmarks, remove, clear, count } = useBookmarks()
  const { pick } = useLang()
  const boxRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  const openRef = useRef(open)
  openRef.current = open

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const hasModalHistoryRef = useRef(false)
  const ignoreSelfPopRef = useRef(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const popModalHistoryAndRun = useCallback((afterPop?: () => void) => {
    removeModalStack(MODAL_ID)
    if (typeof window === 'undefined' || !hasModalHistoryRef.current) {
      hasModalHistoryRef.current = false
      afterPop?.()
      return
    }

    const state = window.history.state as { mbstuModalId?: string } | null
    if (state?.mbstuModalId !== MODAL_ID || window.history.length <= 1) {
      hasModalHistoryRef.current = false
      afterPop?.()
      return
    }

    hasModalHistoryRef.current = false
    const w = window as ModalWindowFlag
    w.__mbstuIgnoreModalPop = true
    ignoreSelfPopRef.current = true

    let done = false
    const finish = () => {
      if (done) return
      done = true
      window.removeEventListener('popstate', onPopDone)
      w.__mbstuIgnoreModalPop = false
      ignoreSelfPopRef.current = false
      afterPop?.()
    }
    const onPopDone = () => {
      finish()
    }

    window.addEventListener('popstate', onPopDone)
    try {
      window.history.back()
      setTimeout(finish, 120)
    } catch {
      finish()
    }
  }, [])

  const handleClose = useCallback(() => {
    onCloseRef.current()
    popModalHistoryAndRun()
  }, [popModalHistoryAndRun])

  useEffect(() => {
    if (typeof window === 'undefined') return

    if (open) {
      addModalStack(MODAL_ID)
      const state = window.history.state as { mbstuModalId?: string } | null
      if (state?.mbstuModalId !== MODAL_ID) {
        try {
          const prev =
            state && typeof state === 'object' ? (state as Record<string, unknown>) : {}
          window.history.pushState({ ...prev, mbstuModalId: MODAL_ID }, '')
          hasModalHistoryRef.current = true
        } catch {
          hasModalHistoryRef.current = false
        }
      } else {
        hasModalHistoryRef.current = true
      }
    } else {
      removeModalStack(MODAL_ID)
      if (hasModalHistoryRef.current) {
        popModalHistoryAndRun()
      }
    }

    return () => {
      removeModalStack(MODAL_ID)
    }
  }, [open, popModalHistoryAndRun])

  useEffect(() => {
    if (!open) return

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }

    const onPopState = () => {
      if (ignoreSelfPopRef.current) return
      if (!openRef.current) return
      const state = window.history.state as { mbstuModalId?: string } | null
      if (state?.mbstuModalId !== MODAL_ID) {
        hasModalHistoryRef.current = false
        removeModalStack(MODAL_ID)
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', onKey)
    window.addEventListener('popstate', onPopState)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('popstate', onPopState)
    }
  }, [open, handleClose])

  if (!open || !mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in">
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bookmarks-modal-title"
        className="relative z-10 w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[var(--theme-text-body)] shadow-2xl backdrop-blur-2xl overflow-hidden glass-card"
      >
        {/* হেডার */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--theme-card-border)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] border border-[var(--theme-card-border)]">
              <Bookmark className="size-4.5 fill-[var(--theme-brand)]" />
            </div>
            <div>
              <h2 id="bookmarks-modal-title" className="font-serif text-base sm:text-lg font-bold leading-tight text-[var(--theme-text-title)]">
                {pick('সংরক্ষিত সংবাদ', 'Saved Articles')}
              </h2>
              <p className="text-[11px] text-[var(--theme-text-body)] opacity-75">
                {count > 0
                  ? pick(`সংরক্ষিত সংবাদ: ${count}টি`, `${count} articles saved`)
                  : pick('কোনো সংবাদ সংরক্ষিত নেই', 'No articles saved')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {count > 0 && (
              <button
                type="button"
                onClick={clear}
                title={pick('সংরক্ষিত সব সংবাদ সরান', 'Remove all saved articles')}
                className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
              >
                {pick('সব সংবাদ সরান', 'Remove all')}
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label={pick('বন্ধ করুন', 'Close')}
              className="flex size-8 items-center justify-center rounded-full bg-[var(--theme-brand-soft)] text-[var(--theme-text-title)] hover:bg-[var(--theme-brand)] hover:text-white transition cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* বডি / তালিকা */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
          {count === 0 ? (
            <div className="text-center py-12 px-4 space-y-3">
              <div className="flex size-14 items-center justify-center rounded-full bg-[var(--theme-brand-soft)] text-[var(--theme-brand)] mx-auto">
                <BookOpen className="size-7" />
              </div>
              <h3 className="font-bold text-sm text-[var(--theme-text-title)]">
                {pick('এখনো কোনো সংবাদ সংরক্ষিত হয়নি', 'No articles have been saved yet')}
              </h3>
              <p className="text-xs text-[var(--theme-text-body)] max-w-xs mx-auto leading-relaxed">
                {pick(
                  'পরে পড়ার জন্য যেকোনো সংবাদের পাশে থাকা সংরক্ষণ আইকনটি নির্বাচন করুন।',
                  'Select the save icon beside an article to keep it for later reading.'
                )}
              </p>
            </div>
          ) : (
            bookmarks.map((b) => (
              <div
                key={b.id}
                className="group relative flex items-start gap-3 rounded-2xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] p-3 hover:border-[var(--theme-brand)] transition-all shadow-xs"
              >
                {b.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={b.image_url}
                    alt=""
                    className="size-16 sm:size-18 rounded-xl object-cover shrink-0 bg-slate-900 border border-[var(--theme-card-border)]"
                  />
                ) : (
                  <div className="flex size-16 sm:size-18 items-center justify-center rounded-xl bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)] shrink-0 text-[var(--theme-brand)]">
                    <Bookmark className="size-6 opacity-60" />
                  </div>
                )}

                <div className="flex-1 min-w-0 pr-6">
                  {b.category && (
                    <span className="inline-block text-[10px] font-bold text-[var(--theme-brand)] uppercase tracking-wider mb-1">
                      {b.category}
                    </span>
                  )}
                  <Link
                    href={`/post/${b.id}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return
                      }
                      e.preventDefault()
                      onCloseRef.current()
                      popModalHistoryAndRun(() => {
                        router.push(`/post/${b.id}`)
                      })
                    }}
                    className="block text-xs sm:text-sm font-bold text-[var(--theme-text-title)] hover:text-[var(--theme-brand)] transition-colors line-clamp-2 leading-snug"
                  >
                    {b.title}
                  </Link>
                  {b.author && (
                    <p className="text-[11px] text-[var(--theme-text-body)] opacity-75 mt-1 truncate">
                      {b.author}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => remove(b.id)}
                  title={pick('মুছুন', 'Remove')}
                  className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-lg text-rose-500 hover:text-white hover:bg-rose-500 transition cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* ফুটার */}
        <div className="px-5 py-3 border-t border-[var(--theme-card-border)] bg-[var(--theme-card-bg)]/80 flex items-center justify-between text-[11px] text-[var(--theme-text-body)] shrink-0">
          <span>{pick('তথ্য আপনার ব্রাউজারেই সংরক্ষিত থাকে', 'Saved in your browser')}</span>
          <button
            type="button"
            onClick={handleClose}
            className="font-bold text-[var(--theme-brand)] hover:underline cursor-pointer"
          >
            {pick('বন্ধ করুন', 'Close')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
