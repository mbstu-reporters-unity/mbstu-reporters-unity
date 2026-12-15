'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Lock } from 'lucide-react'
import { NewspapersManager } from '@/app/admin/newspapers-manager'
import { getMe, isTokenExpired, refreshSession } from '@/lib/sb'

export default function AdminNewspapersPage() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'denied'>('loading')
  const [token, setToken] = useState('')

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        let tok = localStorage.getItem('mbstu_admin_token') || ''
        if (tok && isTokenExpired(tok)) {
          tok = (await refreshSession()) || ''
        }
        if (!tok) {
          if (alive) setStatus('denied')
          return
        }
        const me = await getMe(tok).catch(() => null)
        if (!alive) return
        if (me && me.approved && (me.role === 'admin' || me.role === 'moderator')) {
          setToken(tok)
          setStatus('ok')
        } else {
          setStatus('denied')
        }
      } catch {
        if (alive) setStatus('denied')
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  return (
    <main className="admin-shell min-h-screen bg-slate-100 dark:bg-slate-950 p-3 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold"
          >
            <ArrowLeft className="size-4" />
            অ্যাডমিন ড্যাশবোর্ড
          </Link>
          <Link
            href="/newspapers"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white"
          >
            সকল নিউজপেপার দেখুন
          </Link>
        </div>

        {status === 'loading' && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-8 text-center text-sm font-bold">
            অনুমতি যাচাই করা হচ্ছে...
          </div>
        )}

        {status === 'denied' && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-8 text-center space-y-3">
            <Lock className="mx-auto size-8 text-amber-500" />
            <p className="text-sm font-bold">
              পত্রিকার লিংক ও লোগো পরিবর্তন করতে অ্যাডমিন/মডারেটর হিসেবে লগইন করুন।
            </p>
            <Link
              href="/admin"
              className="inline-block rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
            >
              লগইন পেজে যান
            </Link>
          </div>
        )}

        {status === 'ok' && <NewspapersManager token={token} defaultScope="all" />}
      </div>
    </main>
  )
}
