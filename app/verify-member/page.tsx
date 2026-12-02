'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShieldCheck, Search, QrCode, Users, ArrowRight } from 'lucide-react'
import { TopBar } from '@/components/portal/top-bar'
import { SiteHeader } from '@/components/portal/site-header'
import { SiteFooter } from '@/components/portal/site-footer'
import { BackToTop } from '@/components/portal/back-to-top'
import { BackNavigation } from '@/components/portal/back-navigation'
import { useLang, Tx } from '@/lib/i18n'

export default function VerifyMemberSearchPage() {
  const router = useRouter()
  const { pick } = useLang()
  const [inputCode, setInputCode] = useState('')
  const [errMsg, setErrMsg] = useState('')

  function handleVerifySubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrMsg('')
    let clean = inputCode.trim()
    if (!clean) {
      setErrMsg(
        pick(
          'অনুগ্রহ করে প্রেস আইডি কোড (যেমন: MBSTURU-C5B4B0) অথবা যাচাইকরণ লিংক লিখুন।',
          'Please enter a Press ID code (e.g., MBSTURU-C5B4B0) or verification link.'
        )
      )
      return
    }

    const urlMatch = clean.match(/\/(?:verify-member|u)\/([^/?#]+)/i)
    if (urlMatch?.[1]) {
      clean = decodeURIComponent(urlMatch[1]).trim()
    }

    router.push(`/verify-member/${encodeURIComponent(clean)}`)
  }

  return (
    <>
      <TopBar />
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-10">
        <div className="mx-auto max-w-3xl px-4 space-y-6">
          <BackNavigation
            items={[
              { label: <Tx bn="সদস্য ডিরেক্টরি" en="Member Directory" />, href: '/members' },
              { label: <Tx bn="সদস্য ও প্রেস কার্ড যাচাই" en="Verify Press ID" /> },
            ]}
          />

          <div className="hero-daylight-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900/95 via-indigo-950 to-slate-950 text-white p-6 sm:p-10 shadow-2xl border border-white/20 text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow">
              <ShieldCheck className="size-3.5" />
              <span><Tx bn="অফিশিয়াল যাচাই কেন্দ্র" en="Official Verification Desk" /></span>
            </span>

            <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight drop-shadow-md">
              <Tx bn="ডিজিটাল প্রেস কার্ড ও সদস্য যাচাই" en="Digital Press ID & Member Verification" />
            </h1>
            <p className="text-slate-200 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
              <Tx
                bn="যেকোনো সাংবাদিক বা সদস্যের কার্ডে থাকা আইডি নম্বর (যেমন: MBSTURU-C5B4B0) লিখে তার বর্তমান অনুমোদিত স্ট্যাটাস যাচাই করুন।"
                en="Enter the Press ID serial code (e.g., MBSTURU-C5B4B0) printed on any member's card to verify their official active status."
              />
            </p>
          </div>

          <section className="glass-card rounded-3xl p-5 sm:p-8 space-y-5">
            <form onSubmit={handleVerifySubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="press-id-input"
                  className="text-xs sm:text-sm font-bold text-[var(--theme-text-title)] flex items-center gap-1.5"
                >
                  <QrCode className="size-4 text-[var(--theme-brand)]" />
                  <span>
                    <Tx
                      bn="প্রেস আইডি নম্বর অথবা ভেরিফিকেশন লিংক দিন:"
                      en="Enter Press ID Number or Verification URL:"
                    />
                  </span>
                </label>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-text-muted)]" />
                    <input
                      id="press-id-input"
                      type="text"
                      value={inputCode}
                      onChange={(e) => setInputCode(e.target.value)}
                      placeholder={pick('যেমন: MBSTURU-C5B4B0', 'e.g., MBSTURU-C5B4B0')}
                      className="w-full rounded-xl border border-[var(--theme-input-border,var(--theme-card-border))] bg-[var(--theme-input-bg,var(--theme-bg-solid))] pl-10 pr-4 py-3 text-sm font-mono text-[var(--theme-input-text,var(--theme-text-title))] placeholder:text-[var(--theme-input-placeholder)] focus:border-[var(--theme-brand)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    style={{ color: 'var(--theme-brand-contrast, #ffffff)' }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--theme-brand)] hover:bg-[var(--theme-brand-dark)] px-6 py-3 text-sm font-bold shadow cursor-pointer transition shrink-0"
                  >
                    <ShieldCheck className="size-4" />
                    <span><Tx bn="যাচাই করুন" en="Verify Now" /></span>
                  </button>
                </div>
              </div>

              {errMsg && (
                <p className="text-xs font-bold text-rose-600 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5 text-center">
                  {errMsg}
                </p>
              )}

              <p className="text-[11px] text-[var(--theme-text-body)] opacity-80">
                <Tx
                  bn="টিপস: আপনি চাইলে সরাসরি স্মার্টফোনের ক্যামেরা দিয়ে কার্ডের QR কোড স্ক্যান করেও তাৎক্ষণিক যাচাই করতে পারবেন।"
                  en="Tip: You can also scan the QR code on a Press ID card directly with your phone camera for instant verification."
                />
              </p>
            </form>

            <div className="border-t border-[var(--theme-card-border)] pt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <Link
                href="/members"
                className="inline-flex items-center gap-1.5 font-bold text-[var(--theme-brand)] hover:underline"
              >
                <Users className="size-4" />
                <span><Tx bn="অনুমোদিত সদস্য ডিরেক্টরি দেখুন" en="Browse Member Directory" /></span>
                <ArrowRight className="size-3.5" />
              </Link>
              <Link
                href="/events"
                className="inline-flex items-center gap-1 font-semibold text-[var(--theme-text-body)] hover:text-[var(--theme-brand)]"
              >
                <span><Tx bn="ইভেন্ট সার্টিফিকেট যাচাই →" en="Verify Event Certificate →" /></span>
              </Link>
            </div>
          </section>

          <div className="pt-2 border-t border-[var(--theme-card-border)]">
            <BackNavigation fallbackHref="/" />
          </div>
        </div>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  )
}
