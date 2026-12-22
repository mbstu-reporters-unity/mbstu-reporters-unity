'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  Send,
  Lock,
  EyeOff,
  CheckCircle2,
  X,
  AlertCircle,
} from 'lucide-react'
import { HumanVerification, useHumanVerification } from '@/components/portal/human-verification'
import { useLang } from '@/lib/i18n'

const MODAL_ID = 'tip-submission-dialog'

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

const TIP_BEATS = [
  'ক্যাম্পাস ও সুশাসন',
  'হল ও ছাত্রজীবন',
  'একাডেমিক ও পরীক্ষা',
  'গবেষণা ও উদ্ভাবন',
  'খেলাধুলা ও সংস্কৃতি',
  'ক্যাম্পাস সমস্যা বা অনিয়ম',
  'অন্যান্য',
]

const TIP_BEATS_EN: Record<string, string> = {
  'ক্যাম্পাস ও সুশাসন': 'Campus and governance',
  'হল ও ছাত্রজীবন': 'Halls and student life',
  'একাডেমিক ও পরীক্ষা': 'Academics and examinations',
  'গবেষণা ও উদ্ভাবন': 'Research and innovation',
  'খেলাধুলা ও সংস্কৃতি': 'Sports and culture',
  'ক্যাম্পাস সমস্যা বা অনিয়ম': 'Campus issues or irregularities',
  অন্যান্য: 'Other',
}

export function TipSubmissionDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { pick } = useLang()
  const humanCheck = useHumanVerification()
  const [isAnonymous, setIsAnonymous] = useState(true)
  const [beat, setBeat] = useState(TIP_BEATS[0])
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [dept, setDept] = useState('')
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errMsg, setErrMsg] = useState('')
  const [mounted, setMounted] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  const openRef = useRef(open)
  openRef.current = open

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const hasModalHistoryRef = useRef(false)
  const ignoreSelfPopRef = useRef(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const popModalHistory = useCallback(() => {
    removeModalStack(MODAL_ID)
    if (typeof window === 'undefined' || !hasModalHistoryRef.current) {
      hasModalHistoryRef.current = false
      return
    }

    const state = window.history.state as { mbstuModalId?: string } | null
    if (state?.mbstuModalId !== MODAL_ID || window.history.length <= 1) {
      hasModalHistoryRef.current = false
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
    popModalHistory()
  }, [popModalHistory])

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
        popModalHistory()
      }
    }

    return () => {
      removeModalStack(MODAL_ID)
    }
  }, [open, popModalHistory])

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (title.trim().length < 3) {
      setErrMsg(pick('❌ বিষয় বা শিরোনামে অন্তত ৩টি অক্ষর থাকতে হবে।', '❌ The subject or headline must contain at least 3 characters.'))
      return
    }
    if (details.trim().length < 10) {
      setErrMsg(pick('❌ বিস্তারিত বিবরণে অন্তত ১০টি অক্ষর থাকতে হবে।', '❌ The description must contain at least 10 characters.'))
      return
    }
    if (!isAnonymous && name.trim().length < 2) {
      setErrMsg(pick('❌ আপনার নাম লিখুন অথবা পরিচয় গোপন রাখার বিকল্পটি নির্বাচন করুন।', '❌ Enter your name or select the option to remain anonymous.'))
      return
    }
    if (!humanCheck.answer.trim()) {
      setErrMsg(pick('❌ অনুগ্রহ করে যাচাইয়ের প্রশ্নটির উত্তর দিন।', '❌ Please answer the verification question.'))
      return
    }

    setBusy(true)
    setErrMsg('')

    const cleanContact = contact.trim()
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact)

    try {
      const res = await fetch('/api/contact-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'student_feedback',
          is_anonymous: isAnonymous,
          name: isAnonymous ? 'গোপন (Anonymous Tip)' : name.trim(),
          email: !isAnonymous && isEmail ? cleanContact : '',
          phone: !isAnonymous && !isEmail ? cleanContact : '',
          department_or_office: !isAnonymous ? dept.trim() : '',
          subject: `[টিপস: ${beat}] ${title.trim()}`,
          message: `${details.trim()}\n\n[ক্যাটাগরি: ${beat}]\n[টিপস ডায়ালগ থেকে সরাসরি প্রেরিত]`,
          ...humanCheck.payload,
        }),
      })

      const j = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(j.error || pick('তথ্য জমা দেওয়া সম্ভব হয়নি।', 'The information could not be submitted.'))
      }

      setSubmitted(true)
      humanCheck.reset()
    } catch (err: any) {
      setErrMsg('❌ ' + (err?.message || pick('তথ্য জমা দিতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।', 'An error occurred while submitting the information. Please try again later.')))
    }
    setBusy(false)
  }

  function handleReset() {
    setTitle('')
    setDetails('')
    setName('')
    setContact('')
    setDept('')
    setSubmitted(false)
    setErrMsg('')
    handleClose()
  }

  if (!open || !mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in overflow-y-auto">
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tip-modal-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl border border-[var(--theme-card-border)] bg-[var(--theme-card-bg)] text-[color:var(--theme-text-body)] shadow-2xl backdrop-blur-2xl overflow-hidden glass-card my-auto"
      >
        {/* হেডার */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--theme-card-border)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 border border-amber-300">
              <Send className="size-4.5" />
            </div>
            <div>
              <h2 id="tip-modal-title" className="font-serif text-base sm:text-lg font-bold leading-tight flex items-center gap-1.5 text-[color:var(--theme-text-title)]">
                <span>{pick('সংবাদ-তথ্য পাঠান', 'Submit a News Tip')}</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--theme-brand-soft)] text-[color:var(--theme-brand)] border border-[var(--theme-card-border)]">
                  <Lock className="size-2.5" />
                  <span>{pick('গোপনীয়', 'Confidential')}</span>
                </span>
              </h2>
              <p className="text-[11px] text-[color:var(--theme-text-body)] opacity-85">
                {pick('ক্যাম্পাস-সম্পর্কিত সংবাদ বা তথ্য সম্পাদকীয় ডেস্কে পাঠান।', 'Send campus-related news or information to the editorial desk.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={pick('বন্ধ করুন', 'Close')}
            className="flex size-8 items-center justify-center rounded-full bg-[var(--theme-brand-soft)] text-[color:var(--theme-text-title)] hover:bg-[var(--theme-brand)] hover:text-white transition cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* কন্টেন্ট বা ফর্ম */}
        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">
          {submitted ? (
            <div className="text-center py-8 space-y-4 animate-in fade-in">
              <div className="size-16 rounded-full bg-emerald-500/20 text-emerald-600 border border-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="size-9" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-emerald-600">
                  {pick('আপনার পাঠানো তথ্য গ্রহণ করা হয়েছে।', 'Your information has been received.')}
                </h3>
                <p className="text-xs text-[color:var(--theme-text-body)] max-w-sm mx-auto leading-relaxed">
                  {pick(
                    'মাভাবিপ্রবি রিপোর্টার্স ইউনিটির সম্পাদকীয় ডেস্ক তথ্যটি যাচাই করে প্রয়োজনীয় অনুসন্ধান ও প্রতিবেদন তৈরির উদ্যোগ নেবে। দায়িত্বশীল সাংবাদিকতায় সহযোগিতার জন্য ধন্যবাদ।',
                    'The editorial desk of MBSTU Reporters’ Unity will assess the information and undertake any necessary verification and reporting. Thank you for supporting responsible journalism.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                style={{ color: 'var(--theme-brand-contrast, #ffffff)' }}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] text-xs font-bold shadow-sm transition active:scale-95 cursor-pointer mt-2"
              >
                <span>{pick('বন্ধ করুন', 'Close')}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* অ্যানোনিমাস টগল */}
              <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition ${isAnonymous ? 'bg-rose-500/20 text-rose-600 border border-rose-300' : 'bg-[var(--theme-card-bg)] text-[color:var(--theme-text-title)] border border-[var(--theme-card-border)]'}`}>
                    <EyeOff className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight text-[color:var(--theme-text-title)]">
                      {pick('পরিচয় গোপন রাখুন', 'Remain anonymous')}
                    </p>
                    <p className="text-[11px] font-medium text-[color:var(--theme-text-body)] opacity-85">
                      {isAnonymous
                        ? pick('আপনার পরিচয় প্রকাশ করা হবে না।', 'Your identity will not be disclosed.')
                        : pick('প্রয়োজনে প্রতিবেদক আপনার সঙ্গে যোগাযোগ করতে পারবেন।', 'A reporter may contact you if necessary.')}
                    </p>
                  </div>
                </div>

                <label className="relative inline-flex shrink-0 items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-400 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--theme-brand)]"></div>
                </label>
              </div>

              {/* নাম ও যোগাযোগ */}
              {!isAnonymous && (
                <div className="space-y-3 p-3.5 rounded-2xl bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)] animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[color:var(--theme-text-title)] mb-1">
                        {pick('আপনার নাম *', 'Your Name *')}
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={pick('উদাহরণ: আরিফুল ইসলাম', 'For example: Ariful Islam')}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--theme-input-bg,var(--theme-card-bg))] border border-[var(--theme-input-border,var(--theme-card-border))] text-xs text-[color:var(--theme-input-text,var(--theme-text-title))] placeholder:text-[color:var(--theme-input-placeholder)] focus:outline-hidden focus:border-[var(--theme-brand)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[color:var(--theme-text-title)] mb-1">
                        {pick('বিভাগ / ব্যাচ', 'Department / Batch')}
                      </label>
                      <input
                        type="text"
                        value={dept}
                        onChange={(e) => setDept(e.target.value)}
                        placeholder={pick('উদাহরণ: সিএসই, ১৮তম ব্যাচ', 'For example: CSE, 18th batch')}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--theme-input-bg,var(--theme-card-bg))] border border-[var(--theme-input-border,var(--theme-card-border))] text-xs text-[color:var(--theme-input-text,var(--theme-text-title))] placeholder:text-[color:var(--theme-input-placeholder)] focus:outline-hidden focus:border-[var(--theme-brand)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[color:var(--theme-text-title)] mb-1">
                      {pick('ফোন বা ইমেইল (যাচাইয়ের জন্য)', 'Phone or Email (for verification)')}
                    </label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder={pick('উদাহরণ: 017XXXXXXXX অথবা user@example.com', 'For example: 017XXXXXXXX or user@example.com')}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--theme-input-bg,var(--theme-card-bg))] border border-[var(--theme-input-border,var(--theme-card-border))] text-xs text-[color:var(--theme-input-text,var(--theme-text-title))] placeholder:text-[color:var(--theme-input-placeholder)] focus:outline-hidden focus:border-[var(--theme-brand)]"
                    />
                  </div>
                </div>
              )}

              {/* তথ্যের ধরন */}
              <div>
                <label className="block text-[11px] font-bold text-[color:var(--theme-text-title)] mb-1.5">
                  {pick('তথ্যের ধরন *', 'Information category *')}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TIP_BEATS.map((b) => {
                    const selected = beat === b
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBeat(b)}
                        style={
                          selected
                            ? { color: 'var(--theme-brand-contrast, #ffffff)' }
                            : undefined
                        }
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                          selected
                            ? 'bg-[var(--theme-brand)] border-[var(--theme-brand)] shadow-xs'
                            : 'bg-[var(--theme-card-bg)] border-[var(--theme-card-border)] text-[color:var(--theme-text-body)] hover:border-[var(--theme-brand)]'
                        }`}
                      >
                        {pick(b, TIP_BEATS_EN[b] || b)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* শিরোনাম */}
              <div>
                <label className="block text-[11px] font-bold text-[color:var(--theme-text-title)] mb-1">
                  {pick('বিষয় বা শিরোনাম *', 'Subject or headline *')}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={pick('উদাহরণ: বঙ্গবন্ধু হলের পানির ফিল্টার-সংক্রান্ত সমস্যা', 'For example: A water-filter issue at Bangabandhu Hall')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-input-bg,var(--theme-card-bg))] border border-[var(--theme-input-border,var(--theme-card-border))] text-xs text-[color:var(--theme-input-text,var(--theme-text-title))] placeholder:text-[color:var(--theme-input-placeholder)] focus:outline-hidden focus:border-[var(--theme-brand)]"
                />
              </div>

              {/* বিবরণ */}
              <div>
                <label className="block text-[11px] font-bold text-[color:var(--theme-text-title)] mb-1">
                  {pick('বিস্তারিত তথ্য *', 'Detailed information *')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={pick(
                    'কী ঘটেছে, কখন ও কোথায় ঘটেছে এবং এ বিষয়ে কী প্রমাণ বা সূত্র রয়েছে—বিস্তারিত লিখুন।',
                    'Describe what happened, when and where it occurred, and any available evidence or sources.'
                  )}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--theme-input-bg,var(--theme-card-bg))] border border-[var(--theme-input-border,var(--theme-card-border))] text-xs text-[color:var(--theme-input-text,var(--theme-text-title))] placeholder:text-[color:var(--theme-input-placeholder)] focus:outline-hidden focus:border-[var(--theme-brand)] leading-relaxed resize-none"
                />
              </div>

              {/* মানব যাচাই */}
              <div className="p-3 rounded-2xl bg-[var(--theme-brand-soft)] border border-[var(--theme-card-border)] space-y-1.5">
                <label className="block text-[11px] font-bold text-[color:var(--theme-text-title)]">
                  {pick('স্বয়ংক্রিয় জমা প্রতিরোধে যাচাই *', 'Verification to prevent automated submissions *')}
                </label>
                <HumanVerification
                  idPrefix="tip-dialog"
                  challenge={humanCheck.challenge}
                  answer={humanCheck.answer}
                  onAnswerChange={humanCheck.setAnswer}
                  website={humanCheck.website}
                  onWebsiteChange={humanCheck.setWebsite}
                  onRefresh={humanCheck.refresh}
                  compact
                />
              </div>

              {errMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-600 text-xs flex items-center gap-2">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{errMsg}</span>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  style={{ color: 'var(--theme-brand-contrast, #ffffff)' }}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] font-bold text-xs sm:text-sm shadow-md transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
                >
                  <Send className="size-4" />
                  <span>{busy ? pick('জমা দেওয়া হচ্ছে…', 'Submitting…') : pick('তথ্য জমা দিন', 'Submit information')}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
